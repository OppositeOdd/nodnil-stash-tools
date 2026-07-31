import React from 'react';

function formatStat(value) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value);
}

export default function ScriptTable({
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
  onSplit,
}) {
  if (!rows || rows.length === 0) return null;

  const isVariantGroup = group === 'variant';

  return (
    <div className="funscript-script-table" style={{ marginBottom: 24 }}>
      <h4 style={{ marginBottom: 15 }}>{title}</h4>
      <table className="funscript-stats-table">
        <thead>
          <tr>
            {isVariantGroup && <th></th>}
            <th>File</th>
            <th>Channels</th>
            <th>Duration</th>
            <th>Actions</th>
            <th>Max Speed</th>
            <th>Avg Speed</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, data], index) => {
            const stats = data.stats || {};
            const isActive = isVariantGroup && key === activeKey;
            const isBusy = busyKey === key;
            return (
              <tr key={key} className={index % 2 === 0 ? 'even' : 'odd'}>
                {isVariantGroup && (
                  <td>{isActive && <span className="badge badge-success">Active</span>}</td>
                )}
                <td className="filename">{data.filename}</td>
                <td>{(data.channels || []).join(', ') || '-'}</td>
                <td>{formatStat(stats.Duration)}</td>
                <td>{formatStat(stats.Actions)}</td>
                <td>{formatStat(stats.MaxSpeed)}</td>
                <td>{formatStat(stats.AvgSpeed)}</td>
                <td className="funscript-row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={isBusy}
                    onClick={() => onDownload(group, key, data.filename)}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={isBusy}
                    onClick={() => onEditMetadata(group, key, data)}
                  >
                    {readOnly ? 'Metadata' : 'Edit Metadata'}
                  </button>
                  {!readOnly && isVariantGroup && !isActive && (
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      disabled={isBusy}
                      onClick={() => onSetActive(key)}
                    >
                      Set Active
                    </button>
                  )}
                  {!readOnly && isVariantGroup && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={isBusy}
                      onClick={() => onMerge(key)}
                    >
                      Merge
                    </button>
                  )}
                  {!readOnly && isVariantGroup && (
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={isBusy}
                      onClick={() => onSplit(key)}
                    >
                      Split
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
