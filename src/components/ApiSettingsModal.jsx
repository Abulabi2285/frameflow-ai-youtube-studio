import { useState } from 'react';
import { X, KeyRound, ExternalLink, Check } from 'lucide-react';

export default function ApiSettingsModal({ open, onClose, apiKey, onSaveKey }) {
  const [draft, setDraft] = useState(apiKey || '');

  if (!open) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveKey(draft.trim());
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} style={{ color: 'var(--accent-amber)' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800 }}>API Settings (Free Tier)</h2>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="secondary" style={{ fontSize: 13, lineHeight: 1.55 }}>
          Add your free <strong>Google Gemini API key</strong> to power real multi-speaker conversations and realistic Gemini TTS voices. Your key is stored only in your local browser and sent to your local backend — never committed to GitHub.
        </p>

        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary btn-sm"
          style={{ alignSelf: 'flex-start' }}
        >
          <span>Get a Free Gemini API Key</span>
          <ExternalLink size={13} />
        </a>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="gemini-key-input">GEMINI_API_KEY</label>
            <input
              id="gemini-key-input"
              type="password"
              className="input mono"
              placeholder="AIza..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
          <p className="muted" style={{ fontSize: 11.5 }}>
            Tip: You can also set <code>GEMINI_API_KEY</code> in a local <code>.env</code> file (see <code>.env.example</code>) and start both servers with <code>npm run dev:full</code>.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={14} />
              <span>Save Key</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
