import React from 'react';
import ScriptTable from './ScriptTable.jsx';
import MetadataEditor from './MetadataEditor.jsx';

function base64ToBlob(base64, mimeType) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function FunscriptPanel({ scene }) {
  const [heatmapUrl, setHeatmapUrl] = React.useState(null);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [scripts, setScripts] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [actionError, setActionError] = React.useState(null);
  const [busyKey, setBusyKey] = React.useState(null);
  const [regenerating, setRegenerating] = React.useState(false);
  const [editing, setEditing] = React.useState(null); // { group, key, entry, readOnly }
  const [savingMetadata, setSavingMetadata] = React.useState(false);
  const [showOriginals, setShowOriginals] = React.useState(false);
  const [popped, setPopped] = React.useState(false);

  const loadHeatmap = React.useCallback(async (cacheBust) => {
    const sceneData = await FunUtil.fetchSceneData(scene.id);
    if (!sceneData || !sceneData.oshash) {
      setHeatmapUrl(null);
      return;
    }
    const fullUrl = FunUtil.getHeatmapUrl(sceneData.oshash, 'full', 'funUtil');
    const exists = fullUrl ? await FunUtil.heatmapExists(fullUrl) : false;
    if (!exists) {
      setHeatmapUrl(null);
      return;
    }
    setHeatmapUrl(cacheBust ? `${fullUrl}?t=${Date.now()}` : fullUrl);
  }, [scene.id]);

  const loadScripts = React.useCallback(async () => {
    const result = await FunUtil.getSceneFunscripts(scene.id);
    setScripts(result);
  }, [scene.id]);

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([loadHeatmap(false), loadScripts()]);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load funscript data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [scene.id, loadHeatmap, loadScripts]);

  React.useEffect(() => {
    if (!lightboxOpen && !popped) return undefined;
    function onKeyDown(e) {
      if (e.key !== 'Escape') return;
      // Lightbox can be opened from within the popout too, so close
      // whichever overlay is on top first.
      if (lightboxOpen) setLightboxOpen(false);
      else if (popped) setPopped(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, popped]);

  async function handleDownload(group, key, filename) {
    setBusyKey(key);
    setActionError(null);
    try {
      const result = await FunUtil.getFunscriptContent(scene.id, group, key);
      if (!result) return;
      const blob = base64ToBlob(result.content_base64, 'application/json');
      triggerDownload(blob, result.filename || filename || 'scene.funscript');
    } catch (err) {
      setActionError(err.message || 'Download failed');
    } finally {
      setBusyKey(null);
    }
  }

  function handleEditMetadata(group, key, entry) {
    setActionError(null);
    setEditing({ group, key, entry, readOnly: group.startsWith('original') });
  }

  async function handleSaveMetadata(newMetadata) {
    if (!editing) return;
    setSavingMetadata(true);
    setActionError(null);
    try {
      const updatedEntry = await FunUtil.setFunscriptMetadata(scene.id, editing.group, editing.key, newMetadata);
      setScripts((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        if (editing.group === 'variant') {
          next.variants = { ...next.variants, [editing.key]: updatedEntry };
        } else if (editing.group === 'axis') {
          next.axes = { ...next.axes, [editing.key]: updatedEntry };
        }
        return next;
      });
      setEditing(null);
    } catch (err) {
      setActionError(err.message || 'Failed to save metadata');
    } finally {
      setSavingMetadata(false);
    }
  }

  async function handleSetActive(key) {
    if (!window.confirm(
      'Make this the funscript served to devices/players? The current active file and this one will swap places on disk.'
    )) {
      return;
    }
    setBusyKey(key);
    setActionError(null);
    try {
      await FunUtil.setActiveVariant(scene.id, key);
      await loadScripts();
    } catch (err) {
      setActionError(err.message || 'Failed to set active variant');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleMerge(key) {
    if (!window.confirm('Merge this variant\'s axis files into a single multi-axis funscript now?')) {
      return;
    }
    setBusyKey(key);
    setActionError(null);
    try {
      await FunUtil.mergeScene(scene.id, key);
      await loadScripts();
    } catch (err) {
      setActionError(err.message || 'Merge failed');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSplit(key) {
    if (!window.confirm(
      'Split this variant\'s merged funscript back into separate single-axis files? This modifies files on disk.'
    )) {
      return;
    }
    setBusyKey(key);
    setActionError(null);
    try {
      await FunUtil.splitScene(scene.id, key);
      await loadScripts();
    } catch (err) {
      setActionError(err.message || 'Split failed');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRegenerateHeatmap() {
    setRegenerating(true);
    setActionError(null);
    try {
      await FunUtil.regenerateSceneHeatmap(scene.id);
      await loadHeatmap(true);
    } catch (err) {
      setActionError(err.message || 'Heatmap regeneration failed');
    } finally {
      setRegenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="funscripts-panel-content" style={{ padding: 20 }}>
        <p>Loading funscript data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="funscripts-panel-content" style={{ padding: 20 }}>
        <p>{error}</p>
      </div>
    );
  }

  const variantRows = scripts && scripts.variants ? Object.entries(scripts.variants) : [];
  const axisRows = scripts && scripts.axes ? Object.entries(scripts.axes) : [];
  const originalVariantRows = scripts && scripts.originals ? Object.entries(scripts.originals.variants || {}) : [];
  const originalAxisRows = scripts && scripts.originals ? Object.entries(scripts.originals.axes || {}) : [];
  const originalsCount = originalVariantRows.length + originalAxisRows.length;
  const hasAnyScripts = variantRows.length || axisRows.length || originalsCount;

  function renderToolbar(inPopout) {
    return (
      <div className="funscript-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={regenerating}
          onClick={handleRegenerateHeatmap}
        >
          {regenerating ? 'Regenerating Heatmap...' : 'Regenerate Heatmap'}
        </button>
        {inPopout ? (
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setPopped(false)}>
            Close
          </button>
        ) : (
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setPopped(true)}>
            Pop Out
          </button>
        )}
      </div>
    );
  }

  function renderTables() {
    if (!hasAnyScripts) {
      return (
        <div style={{ padding: 20 }}>
          <p>No funscript files found for this scene.</p>
        </div>
      );
    }

    return (
      <div style={{ padding: 20, overflowX: 'auto' }}>
        <ScriptTable
          title="Funscripts"
          rows={variantRows}
          group="variant"
          activeKey="default"
          busyKey={busyKey}
          onDownload={handleDownload}
          onEditMetadata={handleEditMetadata}
          onSetActive={handleSetActive}
          onMerge={handleMerge}
          onSplit={handleSplit}
        />
        <ScriptTable
          title="Axis Scripts"
          rows={axisRows}
          group="axis"
          busyKey={busyKey}
          onDownload={handleDownload}
          onEditMetadata={handleEditMetadata}
        />
        {originalsCount > 0 && (
          <div className="funscript-originals-toggle">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => setShowOriginals((v) => !v)}
            >
              {showOriginals ? 'Hide' : 'Show'} Original (unmerged) Scripts ({originalsCount})
            </button>
          </div>
        )}
        {showOriginals && (
          <>
            <ScriptTable
              title="Original (unmerged) scripts"
              rows={originalVariantRows}
              group="original_variant"
              readOnly
              busyKey={busyKey}
              onDownload={handleDownload}
              onEditMetadata={handleEditMetadata}
            />
            <ScriptTable
              title="Original (unmerged) axis scripts"
              rows={originalAxisRows}
              group="original_axis"
              readOnly
              busyKey={busyKey}
              onDownload={handleDownload}
              onEditMetadata={handleEditMetadata}
            />
          </>
        )}
      </div>
    );
  }

  function renderMetadataEditor() {
    if (!editing) return null;
    return (
      <div style={{ padding: '0 20px 20px' }}>
        <MetadataEditor
          metadata={editing.entry.metadata || {}}
          filename={editing.entry.filename}
          readOnly={editing.readOnly}
          saving={savingMetadata}
          onSave={handleSaveMetadata}
          onCancel={() => setEditing(null)}
        />
      </div>
    );
  }

  function renderBody(inPopout) {
    return (
      <>
        {heatmapUrl && (
          <img
            src={heatmapUrl}
            alt="Full Funscript Heatmap"
            className="full-heatmap-image"
            onClick={() => setLightboxOpen(true)}
          />
        )}
        {renderToolbar(inPopout)}
        {actionError && (
          <div style={{ padding: '0 20px 20px' }}>
            <div className="alert alert-danger">{actionError}</div>
          </div>
        )}
        {renderTables()}
        {renderMetadataEditor()}
      </>
    );
  }

  return (
    <div className="funscripts-panel-content">
      {renderBody(false)}

      {heatmapUrl && lightboxOpen && (
        <div className="heatmap-lightbox active" onClick={() => setLightboxOpen(false)}>
          <div className="heatmap-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <span className="heatmap-lightbox-close" onClick={() => setLightboxOpen(false)}>
              &times;
            </span>
            <img src={heatmapUrl} alt="Full Funscript Heatmap" className="heatmap-lightbox-image" />
          </div>
        </div>
      )}

      {popped && (
        <div className="funscript-popout-overlay" onClick={() => setPopped(false)}>
          <div className="funscript-popout-content" onClick={(e) => e.stopPropagation()}>
            <div className="funscripts-panel-content">{renderBody(true)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
