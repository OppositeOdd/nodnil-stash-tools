console.log('[FunUtil] ========== SCRIPT FILE EXECUTING ==========');

// @ts-check
/// <reference path="types.d.ts" />

/**
 * FunUtil - Funscript Utilities Library
 * 
 * Provides shared utilities for funscript-related Stash plugins:
 * - Funlib library (SVG generation, funscript parsing)
 * - Stash API helpers (GraphQL, Python plugin calls)
 * - Common utilities (heatmap URLs, file checking)
 */

console.log('[FunUtil] Loading Funscript Utilities Library v0.2.0');

(function() {
  'use strict';

  // Global namespace for other plugins to use
  window.FunUtil = /** @type {any} */ (window.FunUtil || {});

  // ============================
  // Stash API Helpers
  // ============================

  /**
   * Call Stash GraphQL API
   */
  async function callStashGQL(query, variables = {}) {
    try {
      const data = await csLib.callGQL({ query, variables });
      return data;
    } catch (error) {
      console.error('[FunUtil] GraphQL call failed:', error);
      throw error;
    }
  }

  /**
   * Get plugin configuration
   */
  async function getPluginConfig(pluginId, defaults = {}) {
    try {
      const config = await csLib.getConfiguration(pluginId, defaults);
      return config;
    } catch (error) {
      console.error(`[FunUtil] Failed to get config for ${pluginId}:`, error);
      return defaults;
    }
  }

  /**
   * Call a Python plugin task (async, job-queue backed - runPluginTask)
   */
  async function callPythonPlugin(pluginId, taskName, args) {
    try {
      const response = await csLib.callPlugin(pluginId, taskName, args);
      return response;
    } catch (error) {
      console.error(`[FunUtil] Python plugin call failed (${pluginId}.${taskName}):`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Call a Python plugin operation (synchronous - runPluginOperation).
   * Unlike callPythonPlugin/runPluginTask, this blocks until the plugin's
   * process exits and returns its "output" value directly in the same
   * GraphQL response. If the plugin sets an "error", Stash raises it as a
   * GraphQL error, so callers should wrap this in try/catch.
   */
  async function callPluginOperation(pluginId, args) {
    const mutation = `
      mutation RunPluginOperation($plugin_id: ID!, $args: Map) {
        runPluginOperation(plugin_id: $plugin_id, args: $args)
      }
    `;
    const data = await callStashGQL(mutation, { plugin_id: pluginId, args });
    return data?.runPluginOperation;
  }

  // ============================
  // Per-Scene Funscript Operations
  // (thin wrappers over callPluginOperation, so the plugin-id/mode contract
  // for each operation lives in one place rather than scattered across UI code)
  // ============================

  /** Enumerate a scene's funscript files (variants/axes/originals) with stats+metadata. funUtil. */
  async function getSceneFunscripts(sceneId) {
    return callPluginOperation('funUtil', { mode: 'get_scene_funscripts', sceneId });
  }

  /** Get a specific funscript file's raw content (base64) for download. funUtil. */
  async function getFunscriptContent(sceneId, group, key) {
    return callPluginOperation('funUtil', { mode: 'get_funscript_content', sceneId, group, key });
  }

  /** Overwrite a specific funscript file's metadata object (actions untouched). funUtil. */
  async function setFunscriptMetadata(sceneId, group, key, metadata) {
    return callPluginOperation('funUtil', { mode: 'set_funscript_metadata', sceneId, group, key, metadata });
  }

  /** Merge a scene's (optionally one variant's) funscripts on demand. funscriptMerger. */
  async function mergeScene(sceneId, variant) {
    return callPluginOperation('funscriptMerger', { mode: 'merge_scene', sceneId, variant });
  }

  /** Split a scene's (optionally one variant's) merged funscript back into v1.0 files. funscriptMerger. */
  async function splitScene(sceneId, variant) {
    return callPluginOperation('funscriptMerger', { mode: 'split_scene', sceneId, variant });
  }

  /** Make `variant` the one served at {base}.funscript (swap, reversible). funscriptMerger. */
  async function setActiveVariant(sceneId, variant) {
    return callPluginOperation('funscriptMerger', { mode: 'set_active_variant', sceneId, variant });
  }

  /** Regenerate this scene's heatmap SVGs on demand, overwriting any existing ones. alternateHeatmaps. */
  async function regenerateSceneHeatmap(sceneId) {
    return callPluginOperation('alternateHeatmaps', { mode: 'regenerate_scene', sceneId });
  }

  /**
   * Fetch scene data from Stash API
   */
  async function fetchSceneData(sceneId) {
    const query = `
      query FindScene($id: ID!) {
        findScene(id: $id) {
          files {
            path
            fingerprints {
              type
              value
            }
          }
          performers {
            id
          }
        }
      }
    `;
    try {
      const data = await callStashGQL(query, { id: sceneId });
      const files = data?.findScene?.files || [];
      if (files.length > 0) {
        const file = files[0];
        const oshash = file.fingerprints?.find((fp) => fp.type === "oshash")?.value;
        return {
          path: file.path,
          oshash: oshash?.toLowerCase()
        };
      }
    } catch (error) {
      console.error('[FunUtil] Failed to fetch scene data:', error);
    }
    return null;
  }

  /**
   * Get current scene ID from URL
   */
  function getCurrentSceneId() {
    const match = window.location.pathname.match(/\/scenes\/(\d+)/);
    return match ? match[1] : null;
  }

  // ============================
  // Heatmap Utilities
  // ============================

  /**
   * Get heatmap URL for a given oshash
   * @param {string} oshash - Scene oshash
   * @param {string} type - 'overlay' or 'full'
   * @param {string} pluginId - Plugin ID to load from (default: 'funUtil')
   * @param {string} [variantId] - Optional variant ID (e.g., 'var1', 'var2')
   */
  function getHeatmapUrl(oshash, type = 'overlay', pluginId = 'funUtil', variantId = null) {
    if (!oshash) return null;
    const suffix = type === 'full' ? '_full.svg' : '.svg';
    const variant = variantId ? `_${variantId}` : '';
    return `/plugin/${pluginId}/assets/heatmaps/${oshash}/${oshash}${variant}${suffix}`;
  }

  /**
   * Get heatmap mapping file URL
   * @param {string} oshash - Scene oshash
   * @param {string} pluginId - Plugin ID to load from (default: 'funUtil')
   */
  function getHeatmapMappingUrl(oshash, pluginId = 'funUtil') {
    if (!oshash) return null;
    return `/plugin/${pluginId}/assets/heatmaps/${oshash}/${oshash}_map.json`;
  }

  /**
   * Fetch heatmap mapping data
   * @param {string} oshash - Scene oshash
   * @param {string} pluginId - Plugin ID to load from (default: 'funUtil')
   * @returns {Promise<Object|null>} Mapping data or null if not found
   */
  async function getHeatmapMapping(oshash, pluginId = 'funUtil') {
    const url = getHeatmapMappingUrl(oshash, pluginId);
    if (!url) return null;
    
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('[FunUtil] Error fetching heatmap mapping:', error);
      return null;
    }
  }

  /**
   * Check if heatmap exists
   */
  async function heatmapExists(url) {
    try {
      const response = await fetch(url, { method: "GET" });
      return response.ok;
    } catch {
      return false;
    }
  }

  // ============================
  // File Path Utilities
  // ============================

  /**
   * Get base path from video file path (removes extension)
   */
  function getBasePath(filePath) {
    return filePath.replace(/\.[^.]+$/, '');
  }

  /**
   * Get directory from file path
   */
  function getDirectory(filePath) {
    const lastSlash = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'));
    return lastSlash >= 0 ? filePath.substring(0, lastSlash) : '';
  }

  // ============================
  // Wait for Stash Libraries
  // ============================

  /**
   * Wait for Stash libraries to load before executing callback
   */
  function waitForStashLibrary(callback, maxRetries = 50) {
    let retries = 0;
    const interval = setInterval(() => {
      if (typeof csLib !== 'undefined' && typeof PluginApi !== 'undefined') {
        clearInterval(interval);
        callback();
      } else if (++retries >= maxRetries) {
        clearInterval(interval);
        console.error('[FunUtil] Failed to load Stash libraries');
      }
    }, 100);
  }

  // ============================
  // Export Public API
  // ============================

  window.FunUtil = {
    // API helpers
    callStashGQL,
    getPluginConfig,
    callPythonPlugin,
    callPluginOperation,
    fetchSceneData,
    getCurrentSceneId,

    // Per-scene funscript operations
    getSceneFunscripts,
    getFunscriptContent,
    setFunscriptMetadata,
    mergeScene,
    splitScene,
    setActiveVariant,
    regenerateSceneHeatmap,

    // Heatmap utilities
    getHeatmapUrl,
    getHeatmapMappingUrl,
    getHeatmapMapping,
    heatmapExists,

    // File utilities
    getBasePath,
    getDirectory,

    // Initialization
    waitForStashLibrary,

    // Version
    version: '0.2.0'
  };

  console.log('[FunUtil] ✓ Utilities loaded');

})();
