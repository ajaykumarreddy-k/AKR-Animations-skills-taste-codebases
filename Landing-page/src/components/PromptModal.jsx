import React, { useEffect, useState } from 'react';
import { X, Copy, Check, FileText } from 'lucide-react';

export function PromptModal({ prompt, onClose }) {
  const [copied, setCopied] = useState(false);
  const [content, setContent] = useState(prompt.content || '');
  const [loading, setLoading] = useState(!prompt.content && Boolean(prompt.contentUrl));

  useEffect(() => {
    if (prompt.content || !prompt.contentUrl) return;
    let cancelled = false;
    setLoading(true);
    fetch(prompt.contentUrl)
      .then((r) => r.text())
      .then((text) => {
        if (!cancelled) {
          setContent(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setContent('Failed to load prompt file.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [prompt]);

  const handleCopy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="prompt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <FileText size={16} color="var(--color-content-secondary)" />
            <span style={{ fontWeight: 500, fontSize: 14 }}>{prompt.relativePath}</span>
            <span className="meta-badge">{prompt.category}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="primary-btn" onClick={handleCopy} disabled={loading || !content}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy Prompt'}
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <pre className="prompt-content mono">
          {loading ? 'Loading prompt...' : content}
        </pre>
      </div>
    </div>
  );
}
