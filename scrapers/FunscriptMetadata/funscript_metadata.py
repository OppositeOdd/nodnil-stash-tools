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

STUDIO_PATTERN = re.compile(
    r'Studio\s*:\s*(.+?)(?=\s*(?:Scripter|Animator|Creator|Director)\s*:|$)',
    re.IGNORECASE,
)

# Secondary motion-axis suffixes, e.g. "Scene.pitch.funscript" - these must be
# excluded when looking for the default (primary) script variant below.
AXIS_EXTENSIONS = [
    "stroke", "L0", "surge", "L1", "sway",
    "L2", "twist", "R0", "roll", "R1",
    "pitch", "R2", "vib", "V0", "pump",
    "V1", "valve", "suckManual", "A0", "suck",
    "A1", "lube", "A2"
]


def log(message):
    print(message, file=sys.stderr, flush=True)


def read_funscript_json(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None


def extract_variant_suffix(filename, base_name):
    if filename == f"{base_name}.funscript":
        return ""

    if not filename.startswith(base_name):
        return None

    suffix = filename[len(base_name):]

    if suffix.startswith("."):
        return None

    if suffix.endswith(".funscript"):
        return suffix[:-len(".funscript")]

    return None


def find_default_variant_path(directory, base_name):
    """
    Find the default (no-suffix) script variant for a scene, e.g.
    "Scene.funscript" rather than "Scene (Intense).funscript". Axis scripts
    like "Scene.pitch.funscript" are excluded from consideration.
    """
    try:
        all_files = os.listdir(directory)
    except OSError:
        return None

    for filename in all_files:
        if not (filename.startswith(base_name) and filename.endswith('.funscript')):
            continue
        if '.max.funscript' in filename:
            continue

        is_axis = any(
            filename == f"{base_name}.{axis}.funscript"
            for axis in AXIS_EXTENSIONS
        )
        if is_axis:
            continue

        if extract_variant_suffix(filename, base_name) == "":
            return os.path.join(directory, filename)

    return None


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

    return find_default_variant_path(directory, base_name)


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

    # tags is the script's own embedded tags; topic_tags (if present) is the
    # eroscripts forum topic's tags, stamped in separately at download time -
    # merge the two, case-insensitively deduped, favoring the script's own casing.
    tags = [t for t in (metadata.get('tags') or []) if t]
    existing_lower = {t.lower() for t in tags}
    for t in (metadata.get('topic_tags') or []):
        if t and t.lower() not in existing_lower:
            tags.append(t)
            existing_lower.add(t.lower())
    if tags:
        result['tags'] = [{'name': t} for t in tags]

    studio_name = extract_studio_name(metadata.get('creator'))
    if studio_name:
        result['studio'] = {'name': studio_name}

    # topic_creator is the forum post's author (not necessarily the animator
    # credited above), matching how the eroscripts.py scraper treats the OP
    # as Director rather than Studio.
    if metadata.get('topic_creator'):
        result['director'] = metadata['topic_creator']

    if metadata.get('topic_date'):
        result['date'] = metadata['topic_date']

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

    metadata = data.get('metadata') or {}

    log(f'Scraped metadata from {os.path.basename(script_path)}')
    print(json.dumps(build_scraped_scene(metadata)))


if __name__ == '__main__':
    main()
