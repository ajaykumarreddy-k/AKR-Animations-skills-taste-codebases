import React, { useEffect, useState } from 'react';
import { X, Download, Play, Sparkles, ExternalLink } from 'lucide-react';

export function StudioModal({ item, onClose }) {
  const hasOutputs = item.outputs && item.outputs.length > 0;
  const defaultTab = hasOutputs ? 'output' : 'studio';
  const [tab, setTab] = useState(defaultTab);
  const [readme, setReadme] = useState(item.readme || '');
  const [readmeLoading, setReadmeLoading] = useState(false);

  // Lazy-fetch README only when the user opens the README tab
  useEffect(() => {
    if (tab !== 'readme' || readme || !item.readmeUrl) return;
    let cancelled = false;
    setReadmeLoading(true);
    fetch(item.readmeUrl)
      .then((r) => r.text())
      .then((text) => {
        if (!cancelled) {
          setReadme(text);
          setReadmeLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReadme('Failed to load README.md.');
          setReadmeLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, readme, item.readmeUrl]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="studio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <span style={{ fontWeight: 500, fontSize: 14 }}>{item.folderName}</span>
            <span className="meta-badge">
              {item.clientRenderSupported ? 'Client WebGL2 Render' : 'Local CLI + /output Preview'}
            </span>
          </div>

          <div className="modal-tabs">
            <button
              className={`tab-btn ${tab === 'output' ? 'active' : ''}`}
              onClick={() => setTab('output')}
            >
              /output Preview {hasOutputs ? `(${item.outputs.length})` : ''}
            </button>
            <button
              className={`tab-btn ${tab === 'studio' ? 'active' : ''}`}
              onClick={() => setTab('studio')}
            >
              Live Studio
            </button>
            <button
              className={`tab-btn ${tab === 'readme' ? 'active' : ''}`}
              onClick={() => setTab('readme')}
            >
              README
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {item.entryUrl && (
              <a
                href={item.entryUrl}
                target="_blank"
                rel="noreferrer"
                className="secondary-btn"
                title="Open studio in new tab"
              >
                <ExternalLink size={13} />
                Full Tab
              </a>
            )}
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        {tab === 'studio' && (
          <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
            {item.entryUrl ? (
              <iframe
                src={item.entryUrl}
                title={item.title}
                className="studio-iframe"
                allow="autoplay; clipboard-write"
              />
            ) : (
              <div className="output-stage">
                <p style={{ color: 'var(--color-content-secondary)' }}>
                  No studio entry HTML found for {item.folderName}.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'output' && (
          <div className="output-stage">
            {hasOutputs ? (
              item.outputs.map((out) => (
                <div
                  key={out.url}
                  style={{
                    width: '100%',
                    maxWidth: 880,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  {out.type === 'video' ? (
                    <video
                      src={out.url}
                      controls
                      preload="metadata"
                      playsInline
                      className="output-video"
                    />
                  ) : (
                    <img src={out.url} alt={out.name} className="output-video" style={{ objectFit: 'contain' }} />
                  )}
                  <div
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0 4px',
                    }}
                  >
                    <span className="mono" style={{ fontSize: 12, color: 'var(--color-content-secondary)' }}>
                      /output/{out.name} · {(out.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {item.clientRenderSupported && (
                        <button className="secondary-btn" onClick={() => setTab('studio')}>
                          <Sparkles size={13} />
                          Customize &amp; Render
                        </button>
                      )}
                      <a href={out.url} download={out.name} className="primary-btn">
                        <Download size={13} />
                        Download
                      </a>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  maxWidth: 460,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    background: 'var(--color-surface-default)',
                    border: '1px solid var(--color-line-default)',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--color-content-secondary)',
                  }}
                >
                  <Play size={20} />
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 500 }}>No pre-rendered file in /output yet</h3>
                <p style={{ fontSize: 13, color: 'var(--color-content-secondary)' }}>
                  Click below to load the Live Studio on demand and render an MP4 directly on your device.
                </p>
                <button className="primary-btn" onClick={() => setTab('studio')}>
                  <Sparkles size={14} />
                  Open Live Studio
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'readme' && (
          <div className="prompt-content mono" style={{ flex: 1 }}>
            {readmeLoading ? 'Loading README.md...' : readme || 'No README.md found for this recration.'}
          </div>
        )}
      </div>
    </div>
  );
}
