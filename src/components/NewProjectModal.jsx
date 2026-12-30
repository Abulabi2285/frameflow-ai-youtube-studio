import { useState } from 'react';
import { X, Wand2 } from 'lucide-react';
import { CATEGORIES, FORMATS, LANGUAGES } from '../data/constants';

export default function NewProjectModal({ open, onClose, onCreate }) {
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ai-tech');
  const [format, setFormat] = useState('long-form');
  const [language, setLanguage] = useState('en');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!topic.trim() && !title.trim()) return;
    onCreate({ topic: topic.trim() || title.trim(), title: title.trim() || undefined, category, format, language });
    setTopic('');
    setTitle('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="new-proj-title">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 id="new-proj-title" style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 800 }}>
              Create New AI Video Project
            </h2>
            <p className="muted" style={{ fontSize: 12.5 }}>
              Enter a topic and FrameFlow will auto-generate research, script, storyboard, subtitles, thumbnail & SEO.
            </p>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="modal-topic">Video Topic *</label>
            <input
              id="modal-topic"
              className="input"
              placeholder="e.g., How the Printing Press Changed Human Civilization"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label htmlFor="modal-title">Working Title (optional)</label>
            <input
              id="modal-title"
              className="input"
              placeholder="Leave blank to auto-craft a high-CTR title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="modal-category">Content Category</label>
              <select id="modal-category" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="modal-language">Primary Language</label>
              <select id="modal-language" className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>Content Format</label>
            <div className="grid-3" style={{ gap: 8 }}>
              {FORMATS.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  className="card card-compact"
                  style={{
                    textAlign: 'left',
                    padding: '10px 11px',
                    borderColor: format === f.id ? 'var(--accent-red)' : 'var(--border-subtle)',
                    background: format === f.id ? 'var(--accent-red-soft)' : 'var(--bg-input)',
                  }}
                  onClick={() => setFormat(f.id)}
                >
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{f.label}</div>
                  <div className="muted mono" style={{ fontSize: 10.5, marginTop: 2 }}>
                    {f.aspect} · {f.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" id="modal-create-btn" className="btn btn-primary">
              <Wand2 size={15} />
              <span>Generate Full Project</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
