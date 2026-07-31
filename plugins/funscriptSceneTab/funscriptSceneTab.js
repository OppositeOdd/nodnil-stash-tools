(() => {
  // src/react-shim.js
  var React = window.PluginApi.React;
  var react_shim_default = React;

  // src/react-bootstrap-shim.js
  var Bootstrap = window.PluginApi.libraries.Bootstrap;
  var Nav = Bootstrap.Nav;
  var Tab = Bootstrap.Tab;

  // src/ScriptTable.jsx
  function formatStat(value) {
    if (value === null || value === void 0 || value === "") return "-";
    return String(value);
  }
  function ScriptTable({
    title,
    rows,
    group,
    activeKey,
    readOnly,
    busyKey,
    onDownload,
    onEditMetadata,
    onSetActive,
    onMerge,
    onSplit
  }) {
    if (!rows || rows.length === 0) return null;
    const isVariantGroup = group === "variant";
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-script-table", style: { marginBottom: 24 } }, /* @__PURE__ */ react_shim_default.createElement("h4", { style: { marginBottom: 15 } }, title), /* @__PURE__ */ react_shim_default.createElement("table", { className: "funscript-stats-table" }, /* @__PURE__ */ react_shim_default.createElement("thead", null, /* @__PURE__ */ react_shim_default.createElement("tr", null, isVariantGroup && /* @__PURE__ */ react_shim_default.createElement("th", null), /* @__PURE__ */ react_shim_default.createElement("th", null, "File"), /* @__PURE__ */ react_shim_default.createElement("th", null, "Channels"), /* @__PURE__ */ react_shim_default.createElement("th", null, "Duration"), /* @__PURE__ */ react_shim_default.createElement("th", null, "Actions"), /* @__PURE__ */ react_shim_default.createElement("th", null, "Max Speed"), /* @__PURE__ */ react_shim_default.createElement("th", null, "Avg Speed"), /* @__PURE__ */ react_shim_default.createElement("th", null))), /* @__PURE__ */ react_shim_default.createElement("tbody", null, rows.map(([key, data], index) => {
      const stats = data.stats || {};
      const isActive = isVariantGroup && key === activeKey;
      const isBusy = busyKey === key;
      return /* @__PURE__ */ react_shim_default.createElement("tr", { key, className: index % 2 === 0 ? "even" : "odd" }, isVariantGroup && /* @__PURE__ */ react_shim_default.createElement("td", null, isActive && /* @__PURE__ */ react_shim_default.createElement("span", { className: "badge badge-success" }, "Active")), /* @__PURE__ */ react_shim_default.createElement("td", { className: "filename" }, data.filename), /* @__PURE__ */ react_shim_default.createElement("td", null, (data.channels || []).join(", ") || "-"), /* @__PURE__ */ react_shim_default.createElement("td", null, formatStat(stats.Duration)), /* @__PURE__ */ react_shim_default.createElement("td", null, formatStat(stats.Actions)), /* @__PURE__ */ react_shim_default.createElement("td", null, formatStat(stats.MaxSpeed)), /* @__PURE__ */ react_shim_default.createElement("td", null, formatStat(stats.AvgSpeed)), /* @__PURE__ */ react_shim_default.createElement("td", { className: "funscript-row-actions" }, /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          disabled: isBusy,
          onClick: () => onDownload(group, key, data.filename)
        },
        "Download"
      ), /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          disabled: isBusy,
          onClick: () => onEditMetadata(group, key, data)
        },
        readOnly ? "Metadata" : "Edit Metadata"
      ), !readOnly && isVariantGroup && !isActive && /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-outline-success btn-sm",
          disabled: isBusy,
          onClick: () => onSetActive(key)
        },
        "Set Active"
      ), !readOnly && isVariantGroup && /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-outline-secondary btn-sm",
          disabled: isBusy,
          onClick: () => onMerge(key)
        },
        "Merge"
      ), !readOnly && isVariantGroup && /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-outline-danger btn-sm",
          disabled: isBusy,
          onClick: () => onSplit(key)
        },
        "Split"
      )));
    }))));
  }

  // src/MetadataEditor.jsx
  var SCALAR_FIELDS = [
    { key: "title", label: "Title" },
    { key: "creator", label: "Creator" },
    { key: "type", label: "Type" },
    { key: "license", label: "License" },
    { key: "script_url", label: "Script URL" },
    { key: "video_url", label: "Video URL" },
    { key: "topic_url", label: "Topic URL" }
  ];
  var LIST_FIELDS = [
    { key: "performers", label: "Performers" },
    { key: "tags", label: "Tags" }
  ];
  function toListText(value) {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  function fromListText(text) {
    return text.split(",").map((s) => s.trim()).filter(Boolean);
  }
  function emptyChapter() {
    return { name: "", startTime: "00:00:00.000", endTime: "00:00:00.000" };
  }
  function emptyBookmark() {
    return { name: "", time: "00:00:00.000" };
  }
  function MetadataEditor({ metadata, filename, readOnly, saving, onSave, onCancel }) {
    const [form, setForm] = react_shim_default.useState(() => ({ ...metadata }));
    react_shim_default.useEffect(() => {
      setForm({ ...metadata });
    }, [metadata]);
    function setField(key, value) {
      setForm((f) => ({ ...f, [key]: value }));
    }
    function updateListItem(key, index, itemPatch) {
      setForm((f) => {
        const list = (f[key] || []).slice();
        list[index] = { ...list[index], ...itemPatch };
        return { ...f, [key]: list };
      });
    }
    function addListItem(key, makeEmpty) {
      setForm((f) => ({ ...f, [key]: [...f[key] || [], makeEmpty()] }));
    }
    function removeListItem(key, index) {
      setForm((f) => {
        const list = (f[key] || []).slice();
        list.splice(index, 1);
        return { ...f, [key]: list };
      });
    }
    const chapters = form.chapters || [];
    const bookmarks = form.bookmarks || [];
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-metadata-editor" }, /* @__PURE__ */ react_shim_default.createElement("h5", null, readOnly ? "Metadata" : "Edit Metadata", " \u2014 ", filename), form.duration !== void 0 && /* @__PURE__ */ react_shim_default.createElement("p", { className: "text-muted" }, "Duration: ", form.durationTime || form.duration, " (derived from actions - not directly editable)"), SCALAR_FIELDS.map(({ key, label }) => /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group", key }, /* @__PURE__ */ react_shim_default.createElement("label", null, label), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        value: form[key] || "",
        disabled: readOnly,
        onChange: (e) => setField(key, e.target.value)
      }
    ))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group" }, /* @__PURE__ */ react_shim_default.createElement("label", null, "Description"), /* @__PURE__ */ react_shim_default.createElement(
      "textarea",
      {
        className: "form-control",
        rows: 3,
        value: form.description || "",
        disabled: readOnly,
        onChange: (e) => setField("description", e.target.value)
      }
    )), /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group" }, /* @__PURE__ */ react_shim_default.createElement("label", null, "Notes"), /* @__PURE__ */ react_shim_default.createElement(
      "textarea",
      {
        className: "form-control",
        rows: 2,
        value: form.notes || "",
        disabled: readOnly,
        onChange: (e) => setField("notes", e.target.value)
      }
    )), LIST_FIELDS.map(({ key, label }) => /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group", key }, /* @__PURE__ */ react_shim_default.createElement("label", null, label, " (comma-separated)"), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        value: toListText(form[key]),
        disabled: readOnly,
        onChange: (e) => setField(key, fromListText(e.target.value))
      }
    ))), /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group" }, /* @__PURE__ */ react_shim_default.createElement("label", null, "Chapters"), chapters.map((chapter, index) => /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-metadata-row", key: index }, /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        placeholder: "Name",
        value: chapter.name || "",
        disabled: readOnly,
        onChange: (e) => updateListItem("chapters", index, { name: e.target.value })
      }
    ), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        placeholder: "Start (00:00:00.000)",
        value: chapter.startTime || "",
        disabled: readOnly,
        onChange: (e) => updateListItem("chapters", index, { startTime: e.target.value })
      }
    ), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        placeholder: "End (00:00:00.000)",
        value: chapter.endTime || "",
        disabled: readOnly,
        onChange: (e) => updateListItem("chapters", index, { endTime: e.target.value })
      }
    ), !readOnly && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-danger btn-sm", onClick: () => removeListItem("chapters", index) }, "\xD7"))), !readOnly && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => addListItem("chapters", emptyChapter) }, "+ Add chapter")), /* @__PURE__ */ react_shim_default.createElement("div", { className: "form-group" }, /* @__PURE__ */ react_shim_default.createElement("label", null, "Bookmarks"), bookmarks.map((bookmark, index) => /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-metadata-row", key: index }, /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        placeholder: "Name",
        value: bookmark.name || "",
        disabled: readOnly,
        onChange: (e) => updateListItem("bookmarks", index, { name: e.target.value })
      }
    ), /* @__PURE__ */ react_shim_default.createElement(
      "input",
      {
        type: "text",
        className: "form-control",
        placeholder: "Time (00:00:00.000)",
        value: bookmark.time || "",
        disabled: readOnly,
        onChange: (e) => updateListItem("bookmarks", index, { time: e.target.value })
      }
    ), !readOnly && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-danger btn-sm", onClick: () => removeListItem("bookmarks", index) }, "\xD7"))), !readOnly && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => addListItem("bookmarks", emptyBookmark) }, "+ Add bookmark")), /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-metadata-actions" }, !readOnly && /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-primary", disabled: saving, onClick: () => onSave(form) }, saving ? "Saving..." : "Save Metadata"), /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-secondary", onClick: onCancel }, readOnly ? "Close" : "Cancel")));
  }

  // src/FunscriptPanel.jsx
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
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function FunscriptPanel({ scene }) {
    const [heatmapUrl, setHeatmapUrl] = react_shim_default.useState(null);
    const [lightboxOpen, setLightboxOpen] = react_shim_default.useState(false);
    const [scripts, setScripts] = react_shim_default.useState(null);
    const [loading, setLoading] = react_shim_default.useState(true);
    const [error, setError] = react_shim_default.useState(null);
    const [actionError, setActionError] = react_shim_default.useState(null);
    const [busyKey, setBusyKey] = react_shim_default.useState(null);
    const [regenerating, setRegenerating] = react_shim_default.useState(false);
    const [editing, setEditing] = react_shim_default.useState(null);
    const [savingMetadata, setSavingMetadata] = react_shim_default.useState(false);
    const [showOriginals, setShowOriginals] = react_shim_default.useState(false);
    const [popped, setPopped] = react_shim_default.useState(false);
    const loadHeatmap = react_shim_default.useCallback(async (cacheBust) => {
      const sceneData = await FunUtil.fetchSceneData(scene.id);
      if (!sceneData || !sceneData.oshash) {
        setHeatmapUrl(null);
        return;
      }
      const fullUrl = FunUtil.getHeatmapUrl(sceneData.oshash, "full", "funUtil");
      const exists = fullUrl ? await FunUtil.heatmapExists(fullUrl) : false;
      if (!exists) {
        setHeatmapUrl(null);
        return;
      }
      setHeatmapUrl(cacheBust ? `${fullUrl}?t=${Date.now()}` : fullUrl);
    }, [scene.id]);
    const loadScripts = react_shim_default.useCallback(async () => {
      const result = await FunUtil.getSceneFunscripts(scene.id);
      setScripts(result);
    }, [scene.id]);
    react_shim_default.useEffect(() => {
      let cancelled = false;
      async function load() {
        setLoading(true);
        setError(null);
        try {
          await Promise.all([loadHeatmap(false), loadScripts()]);
        } catch (err) {
          if (!cancelled) setError(err.message || "Failed to load funscript data");
        } finally {
          if (!cancelled) setLoading(false);
        }
      }
      load();
      return () => {
        cancelled = true;
      };
    }, [scene.id, loadHeatmap, loadScripts]);
    react_shim_default.useEffect(() => {
      if (!lightboxOpen && !popped) return void 0;
      function onKeyDown(e) {
        if (e.key !== "Escape") return;
        if (lightboxOpen) setLightboxOpen(false);
        else if (popped) setPopped(false);
      }
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }, [lightboxOpen, popped]);
    async function handleDownload(group, key, filename) {
      setBusyKey(key);
      setActionError(null);
      try {
        const result = await FunUtil.getFunscriptContent(scene.id, group, key);
        if (!result) return;
        const blob = base64ToBlob(result.content_base64, "application/json");
        triggerDownload(blob, result.filename || filename || "scene.funscript");
      } catch (err) {
        setActionError(err.message || "Download failed");
      } finally {
        setBusyKey(null);
      }
    }
    function handleEditMetadata(group, key, entry) {
      setActionError(null);
      setEditing({ group, key, entry, readOnly: group.startsWith("original") });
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
          if (editing.group === "variant") {
            next.variants = { ...next.variants, [editing.key]: updatedEntry };
          } else if (editing.group === "axis") {
            next.axes = { ...next.axes, [editing.key]: updatedEntry };
          }
          return next;
        });
        setEditing(null);
      } catch (err) {
        setActionError(err.message || "Failed to save metadata");
      } finally {
        setSavingMetadata(false);
      }
    }
    async function handleSetActive(key) {
      if (!window.confirm(
        "Make this the funscript served to devices/players? The current active file and this one will swap places on disk."
      )) {
        return;
      }
      setBusyKey(key);
      setActionError(null);
      try {
        await FunUtil.setActiveVariant(scene.id, key);
        await loadScripts();
      } catch (err) {
        setActionError(err.message || "Failed to set active variant");
      } finally {
        setBusyKey(null);
      }
    }
    async function handleMerge(key) {
      if (!window.confirm("Merge this variant's axis files into a single multi-axis funscript now?")) {
        return;
      }
      setBusyKey(key);
      setActionError(null);
      try {
        await FunUtil.mergeScene(scene.id, key);
        await loadScripts();
      } catch (err) {
        setActionError(err.message || "Merge failed");
      } finally {
        setBusyKey(null);
      }
    }
    async function handleSplit(key) {
      if (!window.confirm(
        "Split this variant's merged funscript back into separate single-axis files? This modifies files on disk."
      )) {
        return;
      }
      setBusyKey(key);
      setActionError(null);
      try {
        await FunUtil.splitScene(scene.id, key);
        await loadScripts();
      } catch (err) {
        setActionError(err.message || "Split failed");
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
        setActionError(err.message || "Heatmap regeneration failed");
      } finally {
        setRegenerating(false);
      }
    }
    if (loading) {
      return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscripts-panel-content", style: { padding: 20 } }, /* @__PURE__ */ react_shim_default.createElement("p", null, "Loading funscript data..."));
    }
    if (error) {
      return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscripts-panel-content", style: { padding: 20 } }, /* @__PURE__ */ react_shim_default.createElement("p", null, error));
    }
    const variantRows = scripts && scripts.variants ? Object.entries(scripts.variants) : [];
    const axisRows = scripts && scripts.axes ? Object.entries(scripts.axes) : [];
    const originalVariantRows = scripts && scripts.originals ? Object.entries(scripts.originals.variants || {}) : [];
    const originalAxisRows = scripts && scripts.originals ? Object.entries(scripts.originals.axes || {}) : [];
    const originalsCount = originalVariantRows.length + originalAxisRows.length;
    const hasAnyScripts = variantRows.length || axisRows.length || originalsCount;
    function renderToolbar(inPopout) {
      return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-toolbar" }, /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          disabled: regenerating,
          onClick: handleRegenerateHeatmap
        },
        regenerating ? "Regenerating Heatmap..." : "Regenerate Heatmap"
      ), inPopout ? /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-outline-secondary btn-sm", onClick: () => setPopped(false) }, "Close") : /* @__PURE__ */ react_shim_default.createElement("button", { type: "button", className: "btn btn-outline-secondary btn-sm", onClick: () => setPopped(true) }, "Pop Out"));
    }
    function renderTables() {
      if (!hasAnyScripts) {
        return /* @__PURE__ */ react_shim_default.createElement("div", { style: { padding: 20 } }, /* @__PURE__ */ react_shim_default.createElement("p", null, "No funscript files found for this scene."));
      }
      return /* @__PURE__ */ react_shim_default.createElement("div", { style: { padding: 20, overflowX: "auto" } }, /* @__PURE__ */ react_shim_default.createElement(
        ScriptTable,
        {
          title: "Funscripts",
          rows: variantRows,
          group: "variant",
          activeKey: "default",
          busyKey,
          onDownload: handleDownload,
          onEditMetadata: handleEditMetadata,
          onSetActive: handleSetActive,
          onMerge: handleMerge,
          onSplit: handleSplit
        }
      ), /* @__PURE__ */ react_shim_default.createElement(
        ScriptTable,
        {
          title: "Axis Scripts",
          rows: axisRows,
          group: "axis",
          busyKey,
          onDownload: handleDownload,
          onEditMetadata: handleEditMetadata
        }
      ), originalsCount > 0 && /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-originals-toggle" }, /* @__PURE__ */ react_shim_default.createElement(
        "button",
        {
          type: "button",
          className: "btn btn-outline-secondary btn-sm",
          onClick: () => setShowOriginals((v) => !v)
        },
        showOriginals ? "Hide" : "Show",
        " Original (unmerged) Scripts (",
        originalsCount,
        ")"
      )), showOriginals && /* @__PURE__ */ react_shim_default.createElement(react_shim_default.Fragment, null, /* @__PURE__ */ react_shim_default.createElement(
        ScriptTable,
        {
          title: "Original (unmerged) scripts",
          rows: originalVariantRows,
          group: "original_variant",
          readOnly: true,
          busyKey,
          onDownload: handleDownload,
          onEditMetadata: handleEditMetadata
        }
      ), /* @__PURE__ */ react_shim_default.createElement(
        ScriptTable,
        {
          title: "Original (unmerged) axis scripts",
          rows: originalAxisRows,
          group: "original_axis",
          readOnly: true,
          busyKey,
          onDownload: handleDownload,
          onEditMetadata: handleEditMetadata
        }
      )));
    }
    function renderMetadataEditor() {
      if (!editing) return null;
      return /* @__PURE__ */ react_shim_default.createElement("div", { style: { padding: "0 20px 20px" } }, /* @__PURE__ */ react_shim_default.createElement(
        MetadataEditor,
        {
          metadata: editing.entry.metadata || {},
          filename: editing.entry.filename,
          readOnly: editing.readOnly,
          saving: savingMetadata,
          onSave: handleSaveMetadata,
          onCancel: () => setEditing(null)
        }
      ));
    }
    function renderBody(inPopout) {
      return /* @__PURE__ */ react_shim_default.createElement(react_shim_default.Fragment, null, heatmapUrl && /* @__PURE__ */ react_shim_default.createElement(
        "img",
        {
          src: heatmapUrl,
          alt: "Full Funscript Heatmap",
          className: "full-heatmap-image",
          onClick: () => setLightboxOpen(true)
        }
      ), renderToolbar(inPopout), actionError && /* @__PURE__ */ react_shim_default.createElement("div", { style: { padding: "0 20px 20px" } }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "alert alert-danger" }, actionError)), renderTables(), renderMetadataEditor());
    }
    return /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscripts-panel-content" }, renderBody(false), heatmapUrl && lightboxOpen && /* @__PURE__ */ react_shim_default.createElement("div", { className: "heatmap-lightbox active", onClick: () => setLightboxOpen(false) }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "heatmap-lightbox-content", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ react_shim_default.createElement("span", { className: "heatmap-lightbox-close", onClick: () => setLightboxOpen(false) }, "\xD7"), /* @__PURE__ */ react_shim_default.createElement("img", { src: heatmapUrl, alt: "Full Funscript Heatmap", className: "heatmap-lightbox-image" }))), popped && /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-popout-overlay", onClick: () => setPopped(false) }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscript-popout-content", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ react_shim_default.createElement("div", { className: "funscripts-panel-content" }, renderBody(true)))));
  }

  // src/index.jsx
  console.log("[FunscriptSceneTab] Loading plugin v0.3.0");
  function waitForFunUtil(callback, maxRetries = 100) {
    let retries = 0;
    const interval = setInterval(() => {
      if (typeof window.FunUtil !== "undefined" && window.FunUtil.waitForStashLibrary) {
        clearInterval(interval);
        window.FunUtil.waitForStashLibrary(callback);
      } else if (++retries >= maxRetries) {
        clearInterval(interval);
        console.error(
          "[FunscriptSceneTab] Failed to load FunUtil dependency after " + maxRetries * 100 + "ms"
        );
      }
    }, 100);
  }
  function init() {
    PluginApi.patch.before("ScenePage.Tabs", (props) => [
      {
        ...props,
        children: /* @__PURE__ */ react_shim_default.createElement(react_shim_default.Fragment, null, props.children, /* @__PURE__ */ react_shim_default.createElement(Nav.Item, null, /* @__PURE__ */ react_shim_default.createElement(Nav.Link, { eventKey: "scene-funscripts-panel" }, "Funscripts")))
      }
    ]);
    PluginApi.patch.before("ScenePage.TabContent", (props) => [
      {
        ...props,
        children: /* @__PURE__ */ react_shim_default.createElement(react_shim_default.Fragment, null, props.children, /* @__PURE__ */ react_shim_default.createElement(Tab.Pane, { eventKey: "scene-funscripts-panel", mountOnEnter: true }, /* @__PURE__ */ react_shim_default.createElement(FunscriptPanel, { scene: props.scene })))
      }
    ]);
    console.log("[FunscriptSceneTab] \u2713 Registered ScenePage.Tabs / ScenePage.TabContent patches");
  }
  waitForFunUtil(init);
})();
