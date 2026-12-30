import { useState } from 'react';
import { SearchCheck, Sparkles, ExternalLink, Plus, ArrowRight } from 'lucide-react';
import { generateResearch } from '../../data/aiEngine';

export default function ResearchView({ project, onUpdateProject, onNavigate, onToast }) {
  const [query, setQuery] = useState(project.topic || '');
  const [newFact, setNewFact] = useState('');
  const research = project.research || { summary: '', facts: [], stats: [], quotes: [], sources: [] };

  const handleRunResearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    const result = generateResearch(query.trim(), project.category);
    onUpdateProject({ topic: query.trim(), research: result });
    onToast('AI Research brief generated and pinned to project');
  };

  const handleAddFact = () => {
    if (!newFact.trim()) return;
    onUpdateProject({
      research: { ...research, facts: [...(research.facts || []), newFact.trim()] },
    });
    setNewFact('');
    onToast('Fact added to research notes');
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Research Assistant</h1>
          <p>Gather verified talking points, statistics, quotes, and source references before writing your script.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => onNavigate('script')}>
            <span>Proceed to Script Writer</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <form onSubmit={handleRunResearch} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          className="input"
          style={{ flex: '1 1 320px' }}
          placeholder="Enter any topic to research..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="btn btn-amber">
          <SearchCheck size={15} />
          <span>Run AI Research</span>
        </button>
      </form>

      <div className="grid-3">
        {(research.stats || []).map((st, idx) => (
          <div key={idx} className="stat-card">
            <div className="stat-top">{st.label}</div>
            <div className="stat-value" style={{ fontSize: 22 }}>{st.value}</div>
          </div>
        ))}
      </div>

      <div className="grid-aside">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Sparkles size={15} style={{ color: 'var(--accent-amber)' }} />
                Executive Brief
              </h2>
              <span className="badge badge-emerald">Synced with Script</span>
            </div>
            <textarea
              className="textarea"
              rows={4}
              value={research.summary || ''}
              onChange={(e) => onUpdateProject({ research: { ...research, summary: e.target.value } })}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Key Facts & Talking Points</h2>
            </div>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, listStyle: 'none' }}>
              {(research.facts || []).map((fact, idx) => (
                <li
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                    lineHeight: 1.5,
                  }}
                >
                  <span className="mono muted" style={{ marginRight: 8 }}>
                    0{idx + 1}
                  </span>
                  {fact}
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                className="input"
                placeholder="Add a custom note or fact..."
                value={newFact}
                onChange={(e) => setNewFact(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFact())}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddFact}>
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Notable Quotes</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(research.quotes || []).map((q, i) => (
                <blockquote
                  key={i}
                  style={{
                    paddingLeft: 12,
                    borderLeft: '2px solid var(--accent-amber)',
                    color: 'var(--text-secondary)',
                    fontSize: 13,
                    fontStyle: 'italic',
                  }}
                >
                  {q}
                </blockquote>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Suggested Sources</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(research.sources || []).map((src, i) => (
                <a
                  key={i}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12.5,
                  }}
                >
                  <span>{src.title}</span>
                  <ExternalLink size={13} className="muted" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
