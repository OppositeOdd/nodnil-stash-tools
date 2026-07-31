# FunUtil

Shared utilities library for funscript plugins. Provides funlib_py (Python port of funlib), funscript_utils (shared Python functions), Stash API helpers, and heatmap utilities.

## Credits

**funlib_py** is a Python port of the original [funlib](https://github.com/Eroscripts/funlib) library written in TypeScript by the Eroscripts forum developers. The original library provides funscript parsing, manipulation, and SVG generation capabilities.

## Installation

**From Repository:**
1. Settings → Plugins → Available Plugins → Add Source
2. URL: `https://oppositeodd.github.io/nodnil-stash-tools/index.yml`
3. Install **FunUtil**

**Manual:**
1. Copy `funUtil` folder to Stash `plugins` directory
2. Reload plugins

## For Developers

Declare as dependency:
```yaml
ui:
  requires:
    - funUtil
```

### JavaScript API

```javascript
// Scene data
const sceneData = await FunUtil.fetchSceneData(sceneId);
const sceneId = FunUtil.getCurrentSceneId();

// Heatmaps
const url = FunUtil.getHeatmapUrl(oshash, 'overlay', 'pluginName');
const exists = await FunUtil.heatmapExists(url);

// File paths
const basePath = FunUtil.getBasePath('/path/to/video.mp4');
const dir = FunUtil.getDirectory('/path/to/video.mp4');

// API calls
const result = await FunUtil.callStashGQL(query, variables);
const config = await FunUtil.getPluginConfig('pluginId', defaults);
const result = await FunUtil.callPythonPlugin('pluginId', 'task', args); // async, job-queue (runPluginTask)
const result = await FunUtil.callPluginOperation('pluginId', args); // sync, blocking (runPluginOperation)

// Initialization
FunUtil.waitForStashLibrary(initFunction);
```

### Python Libraries

**funscript_utils.py** - Shared utility functions for Python plugins:
- `find_funscript_paths()` - Locate all funscript files for a scene
- `find_script_variants_and_axes()` - Detect script variants and axis files
- `query_interactive_scenes()` - Query Stash for interactive scenes
- `merge_funscripts()` - Merge multi-axis funscripts
- `load_plugin_settings()` - Load plugin settings from Stash API
- File I/O helpers, logging, and more

**funlib_py/** - Python port of [funlib](https://github.com/Eroscripts/funlib) (TypeScript):
- Funscript class for parsing and manipulation
- SVG heatmap generation
- Multi-axis merging and format conversion
- Statistics and analysis functions

Import in your plugin:
```python
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), 'funUtil'))
from funscript_utils import find_funscript_paths, merge_funscripts
from funlib_py import Funscript
```

### Python Backend

The old `funUtil.py` RPC backend has been removed — use `funscript_utils.py` as an
importable library for Python plugins (`sys.path.insert` + `from funscript_utils import ...`).

`funUtil` does have its own runnable entrypoint now, `funUtil_server.py`, but it's
narrowly scoped: it only serves synchronous per-scene read operations invoked via
`FunUtil.callPluginOperation` (see above), for plugins that need scene-scoped
funscript data back in the same request rather than through the async
`runPluginTask` job-queue path. It is not a general-purpose RPC backend.

Modes currently supported:
- `get_scene_funscripts` — `{ sceneId }` → `{ variants, axes, originals: { variants, axes } }`,
  each a map of key → `{ filename, kind, version, channels, stats, metadata }`.
  `variants` is every default/named-alternate script; `axes` is shared secondary
  motion channels; `originals` is whatever `funscriptMerger` archived under
  `originalFunscripts/` (only present if that folder exists), read-only.
- `get_funscript_content` — `{ sceneId, group, key }` → base64-encoded raw
  content of that file, for client-side download. `group` is one of
  `variant`/`axis`/`original_variant`/`original_axis`.
- `set_funscript_metadata` — `{ sceneId, group, key, metadata }` → overwrites
  just that file's `metadata` object (actions/channels/version untouched) and
  returns the updated entry. Rejects `original_*` groups (read-only).

All three re-derive the on-disk path from `sceneId` via GraphQL
(`resolve_scene_file_info`) plus the same `group`/`key` enumeration — none of
them accept a client-supplied filesystem path.

`funscriptMerger` and `alternateHeatmaps` expose their own scene-scoped sync
operations the same way (`merge_scene`/`split_scene`/`set_active_variant` and
`regenerate_scene` respectively) — see their READMEs.

## Dependent Plugins

- **alternateHeatmaps** - Multi-axis heatmap generation
- **funscriptMerger** - Merge multi-axis funscripts
- **funscriptSceneTab** - Funscript tab in scene pages
