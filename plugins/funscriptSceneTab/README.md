# Funscript Scene Tab

Adds a "Funscripts" tab to scene pages: view per-file stats and metadata,
edit metadata, switch which variant is served to devices, merge/split/download
any funscript belonging to the scene, and regenerate its heatmap on demand.

## Features

- Custom tab in scene navigation, built on Stash's real `PluginApi.patch`
  extension seam (`ScenePage.Tabs`/`ScenePage.TabContent`) — no DOM polling
- Tables of every funscript file found for the scene, grouped as
  **variants** (the default/served file plus any named alternates),
  **axis scripts** (secondary motion channels), and — when
  `funscriptMerger`'s `fileHandlingMode` setting has archived them —
  **original (unmerged) scripts** under `originalFunscripts/`, read-only
- Duration/action count/max/avg speed computed directly from each file
- View and edit each file's embedded metadata (title, creator, description,
  performers, tags, chapters, bookmarks, etc.) — unknown/non-standard fields
  round-trip untouched
- Per-file download button (works for axis/variant files too, unlike Stash's
  native `/scene/{id}/funscript` route which only serves the primary file)
- **Set Active** on any variant — swaps it into `{base}.funscript`, the file
  Stash's native route and any hardware device actually reads, so this is
  how you choose which version gets played/served
- **Merge**/**Split** a variant's funscripts on demand, without waiting for
  the `funscriptMerger` batch task
- Full heatmap image display, with a **Regenerate Heatmap** button
  (`alternateHeatmaps`, optional — the rest of the tab works without it)

## Requirements

- **funUtil** plugin (dependency; also provides the Python backend for viewing/metadata)
- **funscriptMerger** plugin (optional — only needed for Merge/Split/Set Active buttons)
- **alternateHeatmaps** plugin (optional — only used for the heatmap image/regenerate button)
- Stash

## Building

This plugin's JS is authored in JSX and bundled with esbuild — `funscriptSceneTab.js`
is a build artifact, not hand-edited directly.

```bash
npm install
npm run build
```

Run this after any change under `src/`, and commit the regenerated
`funscriptSceneTab.js` — Stash serves it as-is with no build step of its own.

## Installation

**From Repository:**
1. Settings → Plugins → Available Plugins → Add Source
2. URL: `https://oppositeodd.github.io/nodnil-stash-tools/index.yml`
3. Install **Funscript Scene Tab** (dependencies install automatically)

**Manual:**
1. Install **funUtil** first
2. Copy `funscriptSceneTab` folder to plugins directory
3. Reload plugins

## Usage

1. Open scene page
2. Click **Funscripts** tab
3. View per-file stats and download any file

## Troubleshooting

**Tab doesn't appear:**
- Check funUtil loaded (Settings → Plugins)
- Check browser console

**"No funscript files found for this scene":**
- Confirm a `.funscript` file exists next to the video file (same basename)

**Heatmap image missing:**
- Optional — run alternateHeatmaps' Generate Heatmaps task if you want it;
  stats/download work regardless

## Technical Details

### Tab Integration

Registered via `PluginApi.patch.before` on Stash's own tab container seams:

```js
PluginApi.patch.before("ScenePage.Tabs", (props) => [{ children: <>...</> }]);
PluginApi.patch.before("ScenePage.TabContent", (props) => [{ children: <>...</> }]);
```

`props.scene` is provided directly by Stash — no URL parsing or polling.

### Data Loading & Actions

All calls go through the synchronous `runPluginOperation` path (not the async
job-queue `runPluginTask` path), split across the plugin that owns each piece
of logic:

- `funUtil`: `get_scene_funscripts` (enumerate + stats + metadata for every
  variant/axis/original file), `get_funscript_content` (base64 download),
  `set_funscript_metadata` (overwrite a file's `metadata` object only)
- `funscriptMerger`: `merge_scene`, `split_scene` (both take an optional
  `variant`), `set_active_variant` (swaps a variant into `{base}.funscript` —
  reversible, not an overwrite)
- `alternateHeatmaps`: `regenerate_scene` (always overwrites, unlike the
  batch task which skips scenes that already have a heatmap)

Every mode re-derives the on-disk path from the scene ID server-side; none of
them trust a client-supplied filesystem path — `set_funscript_metadata`,
`get_funscript_content` etc. take a `group` (`variant`/`axis`) + `key` and
re-resolve the actual file from that.

## Future Enhancements

- [ ] Point-level action editing (interactive timeline)
- [ ] Export stats to CSV/JSON
- [ ] Preview a merge/split result before committing it to disk

## License

MIT License - See main project for details

## Author

Part of the Stash Funscript Helper plugin suite
