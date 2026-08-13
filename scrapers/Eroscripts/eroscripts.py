#!/usr/bin/env python3

import sys
import os
import json
import re
from typing import Optional, Dict, List, Any, Tuple
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime

"""
Eroscripts Forum JSON Parser
----------------------------
This script processes JSON data from eroscripts.com forum posts to extract metadata
about animation content. It focuses on identifying animators/studios and relevant
content details from forum posts.
"""

# Domains that should never be treated as "the content's own" URLs.
FORUM_DOMAINS = {'discuss.eroscripts.com', 'eroscripts-discourse.eroscripts.com'}
SUPPORT_DOMAINS = {'patreon.com', 'www.patreon.com', 'ko-fi.com', 'www.ko-fi.com', 'buymeacoffee.com', 'www.buymeacoffee.com'}


def clean_studio_name(name: str) -> str:
    """Sanitizes a candidate studio/animator name: strips HTML and wrapping brackets."""
    name = re.sub(r'<[^>]+>', '', name)
    return name.strip('[]() \t\n\r')


def validate_studio(name: str, original_poster: str) -> bool:
    """A candidate studio name must be non-trivial, not the poster's own name, and not a URL."""
    if not name or len(name) < 2:
        return False
    if name.lower() == original_poster.lower():
        return False
    if re.match(r'https?://', name):
        return False
    return True


def format_title_for_stash(title: str, studio: Optional[str] = None) -> str:
    """
    Clean a raw topic title for Stash: drop bracketed/parenthesized annotations
    (category tags, quality markers, etc.), normalize +/& to "and", and prefix
    with "[Studio]" once the studio is known.

    Example:
        "[SeventyFive] Belle + Ellen Joe (Suggested)" -> "[SeventyFive] Belle and Ellen Joe"
    """
    title = re.sub(r'\([^)]*\)', '', title)
    title = re.sub(r'\[[^\]]*\]', '', title)
    title = re.sub(r'\{[^}]*\}', '', title)
    title = re.sub(r'"[^"]*"', '', title)
    title = re.sub(r"'[^']*'", '', title)

    title = re.sub(r'\s*\+\s*', ' and ', title)
    title = re.sub(r'\s*&\s*', ' and ', title)
    title = re.sub(r'[@#]', '', title)
    title = re.sub(r'\s+', ' ', title).strip()

    if studio:
        # Drop a trailing "by <Studio>" credit, e.g. raw title "Scene by Zoanna" ->
        # "Scene", so it isn't duplicated once the "[Studio]" prefix goes back on.
        title = re.sub(rf'\s*\bby\s+{re.escape(studio)}\s*$', '', title, flags=re.IGNORECASE).strip()
        title = f"[{studio}] {title}"

    return title


def extract_studio_from_title(title: str, topic_tags: List[str]) -> Optional[str]:
    """
    Looks for a leading "[Studio] Title" / "(Studio) Title" credit - the
    dominant convention on this forum. Rejects candidates that are actually
    one of the topic's own category tags (e.g. "(multi-axis)"), which is a
    common false positive: posters often lead with a tag-like annotation
    rather than a real credit.
    """
    match = re.match(r'[\[\(](.*?)[\]\)]', title)
    if not match:
        return None
    candidate = match.group(1).strip()
    tag_slugs = {t.lower().replace(' ', '-') for t in topic_tags}
    if candidate.lower().replace(' ', '-') in tag_slugs:
        return None
    return candidate


def strip_html_tags(html: str) -> str:
    text = re.sub(r'<[^>]+>', ' ', html)
    return re.sub(r'\s+', ' ', text).strip()


def extract_studio_from_description(description_html: str) -> Optional[str]:
    """
    Looks for an explicit credit line in the post body, e.g. 'Animator: X' or
    'Origin X'. Matches against tag-stripped text, since labels and their
    values are often split across HTML elements (e.g. 'Origin<br><a>Name</a>').
    """
    text = strip_html_tags(description_html)
    patterns = [
        r'Animator[:\s]+([^\."\n\]]+)',
        r'Animation (?:made )?by[:\s]+([^\."\n\]]+)',
        r'Created by[:\s]+([^\."\n\]]+)',
        r'Made by[:\s]+([^\."\n\]]+)',
        r'Origin[:\s]+([^\|"\n\]]+)',
        r'Support the creator[:\s]+([^\."\n\]]+)',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    return None


def extract_studio_from_links(links: List[str]) -> Optional[str]:
    """
    Last resort: pull a creator name from a Patreon/Ko-fi/BuyMeACoffee link.
    The creator's own name is always the *last* path segment - Patreon in
    particular varies its URL shape ("/c/name", "/cw/name", or just "/name").
    """
    for link in links:
        parsed = urlparse(link)
        if parsed.netloc.lower() in SUPPORT_DOMAINS:
            path_parts = [p for p in parsed.path.split('/') if p]
            if path_parts:
                return path_parts[-1]
    return None


def extract_studio(title: str, description_html: str, links: List[str], topic_tags: List[str], original_poster: str) -> Optional[str]:
    """Orchestrates studio extraction: title credit first (most reliable on this forum), then body text, then support links."""
    candidates = [
        lambda: extract_studio_from_title(title, topic_tags),
        lambda: extract_studio_from_description(description_html),
        lambda: extract_studio_from_links(links),
    ]

    for get_candidate in candidates:
        candidate = get_candidate()
        if not candidate:
            continue
        cleaned = clean_studio_name(candidate)
        if validate_studio(cleaned, original_poster):
            return cleaned

    return None


def collect_content_urls(topic_url: Optional[str], links: List[str]) -> List[str]:
    """
    Builds the scene's URL list: the topic itself, plus any direct content
    links found in the post (video hosts, file hosts). Excludes in-page
    anchors, relative Discourse paths (uploads, user mentions), other forum
    topics, and generic creator support pages (Patreon/Ko-fi/BuyMeACoffee) -
    those describe the creator, not this specific piece of content.
    """
    urls = [topic_url] if topic_url else []
    seen = set(urls)

    for link in links:
        if link in seen or link.startswith('#'):
            continue
        parsed = urlparse(link)
        if not parsed.scheme or not parsed.netloc:
            continue
        domain = parsed.netloc.lower()
        if domain in FORUM_DOMAINS or domain in SUPPORT_DOMAINS:
            continue
        urls.append(link)
        seen.add(link)

    return urls

ANIMATION_TAGS = {"animation", "cgi", "hentai"}


def parse_eroscripts_json(json_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Extracts what Stash actually needs from an Eroscripts topic JSON: the
    title, tags, studio/director credits, first-post links (for the URL
    list), first-post HTML (for the cover-image scan), and post date.
    """
    posts = json_data.get("post_stream", {}).get("posts", [])
    first_post = posts[0] if posts else {}
    first_post_html = first_post.get("cooked", "")
    original_poster = first_post.get("username", "")

    # `title` is the plain, correctly-decoded string; `fancy_title` carries
    # unescaped HTML entities (e.g. "&rsquo;") meant for HTML rendering.
    title = json_data.get("title", "") or json_data.get("fancy_title", "")

    # Discourse returns tags as a list of {id, name, slug} objects; normalize
    # to plain names so downstream code (which expects strings) still works.
    tags = [
        (t.get("name", "") if isinstance(t, dict) else t)
        for t in json_data.get("tags", [])
    ]

    links = re.findall(r'href=["\'](.*?)["\']', first_post_html)

    studio = None
    is_animated = bool(ANIMATION_TAGS & {t.lower() for t in tags})
    if is_animated:
        studio = extract_studio(title, first_post_html, links, tags, original_poster)

    director = first_post.get("name") or first_post.get("username") or None

    return {
        "title": title,
        "tags": tags,
        "studio": studio,
        "director": director,
        "created_at": first_post.get("created_at"),
        "links": links,
        "post_html": first_post_html,
    }

def save_processed_data(data: Dict[str, Any], output_dir: str = "processed_scripts") -> str:
    """
    Saves processed data to a JSON file, using the post title or timestamp as filename.
    Creates output directory if needed and returns the save path.
    """
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    
    if data.get("title"):
        safe_title = "".join(c for c in data["title"] if c.isalnum() or c in " -_")[:100]
        filename = f"script_{safe_title}.json"
    else:
        from datetime import datetime
        filename = f"script_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    filepath = Path(output_dir) / filename
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    return str(filepath)


def find_cover_image(post_html: str) -> Optional[str]:
    """Picks the first non-chrome '/original/' image in the post as the cover."""
    exclude_patterns = [
        '/avatar/', '/user_avatar/', '/letter_avatar/', '/emoji/',
        '/uploads/default/original/1x/', '/uploads/default/original/2x/',
    ]
    img_urls = re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', post_html)
    candidates = [u for u in img_urls if '/original/' in u.lower()]
    valid = [u for u in candidates if not any(p in u.lower() for p in exclude_patterns)]

    chosen = (valid or candidates or img_urls[:1])
    chosen = chosen[0] if chosen else None
    if chosen and chosen.startswith(('http://', 'https://')):
        return chosen
    return None


def strip_leading_bracket(text: str) -> str:
    return re.sub(r'^[\[\(][^\]\)]*[\]\)]\s*', '', text).strip()


def to_stash_scene(processed: Dict[str, Any], source_url: Optional[str] = None) -> Dict[str, Any]:
    """Maps the parsed topic data to the ScrapedScene fields Stash expects."""
    raw_title = processed.get('title') or ''
    studio = processed.get('studio')
    director = processed.get('director')

    formatted_title = format_title_for_stash(raw_title, studio)
    # Details reuses whatever the Title ends up as, just without the "[Studio]" prefix.
    details_base = strip_leading_bracket(formatted_title)

    scene: Dict[str, Any] = {
        "Title": formatted_title or None,
    }

    if studio and director:
        scene["Details"] = f"{details_base} created by {studio}. Scripted by {director}"
    elif details_base:
        scene["Details"] = details_base

    image_url = find_cover_image(processed.get('post_html', ''))
    if image_url:
        scene['Image'] = image_url

    created = processed.get('created_at')
    if created:
        try:
            dt = datetime.fromisoformat(created.replace('Z', '+00:00'))
            scene['Date'] = dt.date().isoformat()
        except Exception:
            pass  # leave Date unset if parse fails

    if studio:
        scene['Studio'] = {"Name": studio}

    if director:
        scene['Director'] = director

    tags = list(processed.get('tags') or [])
    if not any(t.lower() == 'scripted' for t in tags):
        tags.append('Scripted')
    scene['Tags'] = [{"Name": t} for t in tags]

    urls = collect_content_urls(source_url, processed.get('links') or [])
    if urls:
        scene['Urls'] = urls

    scene = {k: v for k, v in scene.items() if v is not None}
    return scene


def fetch_forum_json(url: str, cookies: Optional[Dict[str, str]] = None, headers: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
    """
    Fetch the Eroscripts/Discourse topic JSON for a given topic URL.
    Tries appending '.json' to the URL if needed. Returns parsed JSON dict.
    This function imports `requests` lazily and raises a helpful error if it's
    not installed.
    """
    try:
        import requests
    except Exception as e:
        raise RuntimeError("The 'requests' library is required to fetch URLs. Install with: pip install requests") from e

    # Prefer requesting the .json endpoint for Discourse topics
    fetch_urls = []
    if url.endswith('.json'):
        fetch_urls.append(url)
    else:
        fetch_urls.append(url.rstrip('/') + '.json')
        fetch_urls.append(url)

    debug = os.getenv('ES_DEBUG_FETCH') == '1'
    # Ensure we send sensible defaults similar to the YAML driver
    if headers is None:
        headers = {
            "Accept": "application/json",
            "User-Agent": "stash-scraper/v1",
        }

    for u in fetch_urls:
        try:
            if debug:
                print(f"[fetch_forum_json] attempting: {u}", file=sys.stderr)
            resp = requests.get(u, cookies=cookies or {}, headers=headers or {}, timeout=15)
            if debug:
                print(f"[fetch_forum_json] status: {resp.status_code} for {u}", file=sys.stderr)
            resp.raise_for_status()
            # If response is JSON, parse it
            try:
                return resp.json()
            except ValueError:
                # Not JSON, provide debug info then try next candidate
                if debug:
                    snippet = (resp.text or '')[:1000]
                    print(f"[fetch_forum_json] response not JSON (snippet):\n{snippet}", file=sys.stderr)
                continue
        except Exception as e:
            if debug:
                print(f"[fetch_forum_json] error fetching {u}: {e}", file=sys.stderr)
            # Try next URL
            continue

    raise RuntimeError(f"Failed to fetch forum JSON for url: {url}")

def main():
    """
    Main execution flow with basic Stash script action support.

    Usage (called by Stash):
      python fetch_eroscripts.py <mode>

    Modes supported:
      - scrapeURL / scrape : expects full forum JSON on stdin (or a fragment containing 'post_stream')
      - query (not implemented): placeholder for future search support

    By default the script prints the internal processed structure. To enable saving
    of the processed JSON to disk set environment variable ES_SAVE_OUTPUT=1 or pass
    the --save flag as the second argument.
    """
    try:
        args = sys.argv[1:]
        mode = args[0] if args else None
        # alias 'post' (as used in the user's YAML) to 'scrape'
        if mode == 'post':
            mode = 'scrape'

        save_flag = ('--save' in args) or (os.getenv('ES_SAVE_OUTPUT') == '1')

        json_data = json.load(sys.stdin)

        # If Stash passes a full forum JSON (contains post_stream), process it.
        if 'post_stream' in json_data:
            processed_data = parse_eroscripts_json(json_data)

            if save_flag:
                saved_path = save_processed_data(processed_data)
                print(f"Successfully processed and saved to: {saved_path}", file=sys.stderr)

            # If mode requests a Stash scene fragment, map and output it
            if mode in ('scrapeURL', 'scrape'):
                # Attempt to extract a source URL if present in top-level
                source_url = json_data.get('url') or json_data.get('topic_url')
                stash_scene = to_stash_scene(processed_data, source_url=source_url)
                print(json.dumps(stash_scene, ensure_ascii=False))
            else:
                # Default: output the normalized internal structure
                print(json.dumps(processed_data, ensure_ascii=False))

        else:
            # No post_stream: likely Stash passed just {'url': '...'} for scrapeURL.
            if mode in ('scrapeURL', 'scrape') and 'url' in json_data:
                # Collect cookies from env or CLI args
                cookies: Dict[str, str] = {}
                # ENV: ES_COOKIE__<name>=<value> or ES_COOKIES as JSON
                env_cookies = os.getenv('ES_COOKIES')
                if env_cookies:
                    try:
                        cookies.update(json.loads(env_cookies))
                    except Exception:
                        pass

                # Support individual cookie env vars: ES_COOKIE__name
                for k, v in os.environ.items():
                    if k.startswith('ES_COOKIE__'):
                        cookie_name = k.split('ES_COOKIE__', 1)[1]
                        cookies[cookie_name] = v

                # Also accept CLI flags like --cookie name=value or --cookie=name=value
                for a in args:
                    if a.startswith('--cookie'):
                        # Handle both --cookie=name=value and --cookie name=value
                        if '=' in a:
                            # Format: --cookie=name=value
                            cookie_part = a.split('=', 1)[1]  # Get everything after first =
                            # Now split on first = to separate name from value
                            if '=' in cookie_part:
                                name, val = cookie_part.split('=', 1)
                                cookies[name] = val
                            else:
                                # No = means the value itself, treat as a single cookie
                                cookies[cookie_part] = ''
                        # If no = in the arg itself, it might be the next arg

                # Headers from env (ES_HEADERS as JSON) or none
                headers = None
                env_headers = os.getenv('ES_HEADERS')
                if env_headers:
                    try:
                        headers = json.loads(env_headers)
                    except Exception:
                        headers = None

                # Fetch the forum JSON and continue
                try:
                    forum_json = fetch_forum_json(json_data['url'], cookies=cookies or None, headers=headers)
                    processed_data = parse_eroscripts_json(forum_json)
                    if save_flag:
                        saved_path = save_processed_data(processed_data)
                        print(f"Successfully processed and saved to: {saved_path}", file=sys.stderr)
                    source_url = json_data.get('url')
                    stash_scene = to_stash_scene(processed_data, source_url=source_url)
                    print(json.dumps(stash_scene, ensure_ascii=False))
                except Exception as e:
                    print(f"Error fetching forum JSON: {e}", file=sys.stderr)
                    sys.exit(1)
                return

            # Fallback: try to process whatever was given
            processed_data = parse_eroscripts_json(json_data)
            if save_flag:
                saved_path = save_processed_data(processed_data)
                print(f"Successfully processed and saved to: {saved_path}", file=sys.stderr)
            print(json.dumps(processed_data, ensure_ascii=False))

    except json.JSONDecodeError as e:
        print(f"Error: Invalid JSON input: {e}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error processing data: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()