import React from 'react';

const SCALAR_FIELDS = [
  { key: 'title', label: 'Title' },
  { key: 'creator', label: 'Creator' },
  { key: 'type', label: 'Type' },
  { key: 'license', label: 'License' },
  { key: 'script_url', label: 'Script URL' },
  { key: 'video_url', label: 'Video URL' },
  { key: 'topic_url', label: 'Topic URL' },
];

const LIST_FIELDS = [
  { key: 'performers', label: 'Performers' },
  { key: 'tags', label: 'Tags' },
];

function toListText(value) {
  return Array.isArray(value) ? value.join(', ') : '';
}

function fromListText(text) {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function emptyChapter() {
  return { name: '', startTime: '00:00:00.000', endTime: '00:00:00.000' };
}

function emptyBookmark() {
  return { name: '', time: '00:00:00.000' };
}

export default function MetadataEditor({ metadata, filename, readOnly, saving, onSave, onCancel }) {
  const [form, setForm] = React.useState(() => ({ ...metadata }));

  React.useEffect(() => {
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
    setForm((f) => ({ ...f, [key]: [...(f[key] || []), makeEmpty()] }));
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

  return (
    <div className="funscript-metadata-editor">
      <h5>{readOnly ? 'Metadata' : 'Edit Metadata'} — {filename}</h5>

      {form.duration !== undefined && (
        <p className="text-muted">
          Duration: {form.durationTime || form.duration} (derived from actions - not directly editable)
        </p>
      )}

      {SCALAR_FIELDS.map(({ key, label }) => (
        <div className="form-group" key={key}>
          <label>{label}</label>
          <input
            type="text"
            className="form-control"
            value={form[key] || ''}
            disabled={readOnly}
            onChange={(e) => setField(key, e.target.value)}
          />
        </div>
      ))}

      <div className="form-group">
        <label>Description</label>
        <textarea
          className="form-control"
          rows={3}
          value={form.description || ''}
          disabled={readOnly}
          onChange={(e) => setField('description', e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Notes</label>
        <textarea
          className="form-control"
          rows={2}
          value={form.notes || ''}
          disabled={readOnly}
          onChange={(e) => setField('notes', e.target.value)}
        />
      </div>

      {LIST_FIELDS.map(({ key, label }) => (
        <div className="form-group" key={key}>
          <label>{label} (comma-separated)</label>
          <input
            type="text"
            className="form-control"
            value={toListText(form[key])}
            disabled={readOnly}
            onChange={(e) => setField(key, fromListText(e.target.value))}
          />
        </div>
      ))}

      <div className="form-group">
        <label>Chapters</label>
        {chapters.map((chapter, index) => (
          <div className="funscript-metadata-row" key={index}>
            <input
              type="text"
              className="form-control"
              placeholder="Name"
              value={chapter.name || ''}
              disabled={readOnly}
              onChange={(e) => updateListItem('chapters', index, { name: e.target.value })}
            />
            <input
              type="text"
              className="form-control"
              placeholder="Start (00:00:00.000)"
              value={chapter.startTime || ''}
              disabled={readOnly}
              onChange={(e) => updateListItem('chapters', index, { startTime: e.target.value })}
            />
            <input
              type="text"
              className="form-control"
              placeholder="End (00:00:00.000)"
              value={chapter.endTime || ''}
              disabled={readOnly}
              onChange={(e) => updateListItem('chapters', index, { endTime: e.target.value })}
            />
            {!readOnly && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeListItem('chapters', index)}>
                &times;
              </button>
            )}
          </div>
        ))}
        {!readOnly && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => addListItem('chapters', emptyChapter)}>
            + Add chapter
          </button>
        )}
      </div>

      <div className="form-group">
        <label>Bookmarks</label>
        {bookmarks.map((bookmark, index) => (
          <div className="funscript-metadata-row" key={index}>
            <input
              type="text"
              className="form-control"
              placeholder="Name"
              value={bookmark.name || ''}
              disabled={readOnly}
              onChange={(e) => updateListItem('bookmarks', index, { name: e.target.value })}
            />
            <input
              type="text"
              className="form-control"
              placeholder="Time (00:00:00.000)"
              value={bookmark.time || ''}
              disabled={readOnly}
              onChange={(e) => updateListItem('bookmarks', index, { time: e.target.value })}
            />
            {!readOnly && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeListItem('bookmarks', index)}>
                &times;
              </button>
            )}
          </div>
        ))}
        {!readOnly && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => addListItem('bookmarks', emptyBookmark)}>
            + Add bookmark
          </button>
        )}
      </div>

      <div className="funscript-metadata-actions">
        {!readOnly && (
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => onSave(form)}>
            {saving ? 'Saving...' : 'Save Metadata'}
          </button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          {readOnly ? 'Close' : 'Cancel'}
        </button>
      </div>
    </div>
  );
}
