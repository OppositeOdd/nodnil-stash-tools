#!/usr/bin/env python3
"""
Funscript Metadata scraper (sceneByFragment/script).

Stash calls this with the scene's existing DB record (including its video
file path) on stdin when the user picks "Funscript Metadata" from the
"Scrape with..." dropdown on the Scene Edit page, and expects a ScrapedScene
JSON object on stdout. Only plain performer/tag/studio *names* are returned -
Stash matches those against the existing library itself before showing the
review dialog, so there's no ID lookup or GraphQL mutation here at all.
"""

import json
import os
import re
import sys

# scrapers/ and plugins/ are sibling directories under the Stash config root,
# same relationship plugins already use to reach each other - just one
# directory level deeper here (scrapers/FunscriptMetadata/ vs plugins/X/).
_STASH_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(_STASH_ROOT, 'plugins', 'funUtil'))

from funscript_utils import find_script_variants_and_axes, read_funscript_json  # noqa: E402
from funlib_py import Funscript  # noqa: E402

STUDIO_PATTERN = re.compile(
    r'Studio\s*:\s*(.+?)(?=\s*(?:Scripter|Animator|Creator|Director)\s*:|$)',
    re.IGNORECASE,
)


def log(message):
    print(message, file=sys.stderr, flush=True)


def clean_label_value(value):
    """Strip HTML tags and wrapping brackets/whitespace, e.g. '[SIVR]' -> 'SIVR'."""
    value = re.sub(r'<[^>]+>', '', value)
    return value.strip('[]() \t\n\r')


def extract_studio_name(creator):
    if not creator:
        return None
    match = STUDIO_PATTERN.search(creator)
    if not match:
        return None
    cleaned = clean_label_value(match.group(1))
    return cleaned or None


def find_default_script_path(video_path):
    base_path = os.path.splitext(video_path)[0]
    directory = os.path.dirname(base_path)
    base_name = os.path.basename(base_path)

    variants, _axes = find_script_variants_and_axes(directory, base_name)
    default_variant = variants.get('default')
    if not default_variant:
        return None
    return default_variant['path']


def build_scraped_scene(metadata):
    result = {}

    if metadata.get('title'):
        result['title'] = metadata['title']

    if metadata.get('description'):
        result['details'] = metadata['description']

    urls = [u for u in (
        metadata.get('script_url'),
        metadata.get('video_url'),
        metadata.get('topic_url'),
    ) if u]
    if urls:
        result['urls'] = urls

    performers = [{'name': n} for n in (metadata.get('performers') or []) if n]
    if performers:
        result['performers'] = performers

    tags = [{'name': t} for t in (metadata.get('tags') or []) if t]
    if tags:
        result['tags'] = tags

    studio_name = extract_studio_name(metadata.get('creator'))
    if studio_name:
        result['studio'] = {'name': studio_name}

    return result


def main():
    scene = json.loads(sys.stdin.read())

    files = scene.get('files') or []
    if not files:
        log('No video file on this scene, nothing to scrape')
        print(json.dumps({}))
        return

    video_path = files[0].get('path')
    script_path = find_default_script_path(video_path) if video_path else None

    if not script_path:
        log(f'No default funscript found for: {video_path}')
        print(json.dumps({}))
        return

    data = read_funscript_json(script_path)
    if not data:
        log(f'Could not read funscript: {script_path}')
        print(json.dumps({}))
        return

    try:
        metadata = Funscript(data).metadata.toJSON()
    except Exception as e:
        log(f'Error parsing funscript metadata: {e}')
        print(json.dumps({}))
        return

    log(f'Scraped metadata from {os.path.basename(script_path)}')
    print(json.dumps(build_scraped_scene(metadata)))


if __name__ == '__main__':
    main()
