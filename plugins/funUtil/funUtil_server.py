#!/usr/bin/env python3
"""
Synchronous per-scene operations for FunUtil.

Invoked via Stash's runPluginOperation (blocks the GraphQL request until this
process exits and returns stdout's "output" field directly), not the async
runPluginTask/job-queue path the batch plugins (funscriptMerger,
alternateHeatmaps) use for their Tasks-page entries.

Every mode here re-derives on-disk paths from a scene_id via
resolve_scene_file_info() + find_script_variants_and_axes() -- it never
trusts a client-supplied filesystem path. Groups ("variant"/"axis") plus a
key are used to select a specific file instead, so lookups always go back
through the same server-side enumeration.
"""

import base64
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from funscript_utils import (  # noqa: E402
    read_stdin,
    write_stdout,
    log,
    resolve_scene_file_info,
    find_script_variants_and_axes,
    read_funscript_json,
    save_funscript,
    get_funscript_version,
    get_merged_channels,
)
from funlib_py import Funscript  # noqa: E402
from funlib_py.manipulations import toStats  # noqa: E402

ORIGINALS_DIRNAME = 'originalFunscripts'


def _resolve_scene_scripts(scene_id, server_connection):
    """
    Re-derive every funscript file belonging to a scene: the active
    variant(s), shared axis files, and (if the folder exists) the archived
    pre-merge originals under originalFunscripts/.
    """
    file_info = resolve_scene_file_info(scene_id, server_connection)
    if not file_info:
        return None

    base_path = os.path.splitext(file_info['path'])[0]
    directory = os.path.dirname(base_path)
    base_name = os.path.basename(base_path)

    variants, axes = find_script_variants_and_axes(directory, base_name)

    originals_dir = os.path.join(directory, ORIGINALS_DIRNAME)
    if os.path.isdir(originals_dir):
        original_variants, original_axes = find_script_variants_and_axes(originals_dir, base_name)
    else:
        original_variants, original_axes = {}, {}

    return {
        "base_path": base_path,
        "variants": variants,
        "axes": axes,
        "original_variants": original_variants,
        "original_axes": original_axes,
    }


def _group_map(resolved, group):
    if group == 'variant':
        return resolved['variants'], 'variant'
    if group == 'axis':
        return resolved['axes'], 'axis'
    if group == 'original_variant':
        return resolved['original_variants'], 'original_variant'
    if group == 'original_axis':
        return resolved['original_axes'], 'original_axis'
    return None, None


def _build_script_entry(key, path, kind):
    data = read_funscript_json(path)
    if data is None:
        log(f"Could not read funscript: {path}")
        return None

    version = get_funscript_version(data)

    try:
        script = Funscript(data)
    except Exception as e:
        log(f"Error parsing {path}: {e}")
        return None

    if version == '1.0':
        # v1.0 files carry no internal channel identifier - fall back to the
        # dict key (axis name / variant name) used to locate this file.
        channels = [key]
    else:
        channels = get_merged_channels(data)

    stats = None
    try:
        stats = toStats(script.actions, {'durationSeconds': script.duration})
    except Exception as e:
        log(f"Error computing stats for {path}: {e}")

    metadata = None
    try:
        metadata = script.metadata.toJSON()
    except Exception as e:
        log(f"Error reading metadata for {path}: {e}")

    return {
        "filename": os.path.basename(path),
        "kind": kind,
        "version": version,
        "channels": channels,
        "stats": stats,
        "metadata": metadata,
    }


def _entries_for(group_dict, kind):
    entries = {}
    for key, item in group_dict.items():
        path = item['path'] if isinstance(item, dict) else item
        entry = _build_script_entry(key, path, kind)
        if entry:
            entries[key] = entry
    return entries


def get_scene_scripts(scene_id, server_connection):
    resolved = _resolve_scene_scripts(scene_id, server_connection)
    if resolved is None:
        return None, "Scene not found or has no video file"

    variants = _entries_for(resolved['variants'], 'variant')
    axes = _entries_for(resolved['axes'], 'axis')
    original_variants = _entries_for(resolved['original_variants'], 'original_variant')
    original_axes = _entries_for(resolved['original_axes'], 'original_axis')

    if not variants and not axes and not original_variants and not original_axes:
        return None, "No funscript files found for this scene"

    return {
        "variants": variants,
        "axes": axes,
        "originals": {
            "variants": original_variants,
            "axes": original_axes,
        },
    }, None


def get_funscript_content(scene_id, group, key, server_connection):
    if not group or not key:
        return None, "Missing 'group' or 'key' argument"

    resolved = _resolve_scene_scripts(scene_id, server_connection)
    if resolved is None:
        return None, "Scene not found or has no video file"

    group_dict, _kind = _group_map(resolved, group)
    if group_dict is None:
        return None, f"Unknown group: {group}"

    item = group_dict.get(key)
    if item is None:
        return None, "Funscript file not found"

    path = item['path'] if isinstance(item, dict) else item
    if not path or not os.path.exists(path):
        return None, "Funscript file not found"

    try:
        with open(path, 'rb') as f:
            raw = f.read()
    except OSError as e:
        return None, f"Failed to read file: {e}"

    return {
        "filename": os.path.basename(path),
        "content_base64": base64.b64encode(raw).decode('ascii'),
    }, None


def set_funscript_metadata(scene_id, group, key, metadata, server_connection):
    if group in ('original_variant', 'original_axis'):
        return None, "Archived originals are read-only"

    if not group or not key:
        return None, "Missing 'group' or 'key' argument"

    if not isinstance(metadata, dict):
        return None, "'metadata' must be an object"

    resolved = _resolve_scene_scripts(scene_id, server_connection)
    if resolved is None:
        return None, "Scene not found or has no video file"

    group_dict, _kind = _group_map(resolved, group)
    if group_dict is None:
        return None, f"Unknown group: {group}"

    item = group_dict.get(key)
    if item is None:
        return None, "Funscript file not found"

    path = item['path'] if isinstance(item, dict) else item
    if not path or not os.path.exists(path):
        return None, "Funscript file not found"

    data = read_funscript_json(path)
    if data is None:
        return None, "Failed to read funscript file"

    data['metadata'] = metadata

    if not save_funscript(path, data):
        return None, "Failed to save funscript file"

    entry = _build_script_entry(key, path, group)
    return entry, None


def main():
    try:
        input_data = read_stdin()
        args = input_data.get('args', {})
        mode = args.get('mode')
        server_connection = input_data.get('server_connection', {})
        scene_id = args.get('sceneId')

        if mode == 'get_scene_funscripts':
            output, error = get_scene_scripts(scene_id, server_connection)
        elif mode == 'get_funscript_content':
            output, error = get_funscript_content(
                scene_id, args.get('group'), args.get('key'), server_connection
            )
        elif mode == 'set_funscript_metadata':
            output, error = set_funscript_metadata(
                scene_id, args.get('group'), args.get('key'), args.get('metadata'), server_connection
            )
        else:
            output, error = None, f"Unknown mode: {mode}"

        write_stdout({"output": output, "error": error})

    except Exception as e:
        write_stdout({"output": None, "error": str(e)})
        sys.exit(1)


if __name__ == '__main__':
    main()
