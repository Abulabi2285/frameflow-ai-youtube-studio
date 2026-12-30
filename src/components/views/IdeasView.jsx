import { useState } from 'react';
import { Sparkles, ArrowRight, Flame } from 'lucide-react';
import { CATEGORIES, FORMATS, LANGUAGES, getCategory } from '../../data/constants';
import { generateIdeas } from '../../data/aiEngine';

export default function IdeasView({ onCreateFromIdea }) {
  const [topic, setTopic] = useState('Hidden Stories of Space Exploration');
  const [category, setCategory] = useState('science-scifi');
  const [format, setFormat] = useState('documentary');
  const [language, setLanguage] = useState('en');
  const [ideas, setIdeas] = useState(() =>
    generateIdeas({ topic: 'Hidden Stories of Space Exploration', category: 'science-scifi', format: 'documentary', count: 6 })
  );

  const handleGenerate = (e) => {
    e.preventDefault();
    setIdeas(generateIdeas({ topic, category, format, language, count: 6 }));
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Idea Generator</h1>
          <p>Generate viral, high-retention video concepts tailored to your niche, format, and language.</p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="grid-4" style={{ gap: 12 }}>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="idea-topic">Seed Topic or Niche</label>
            <input
              id="idea-topic"
              className="input"
              placeholder="e.g., Ancient Roman Engineering, AI Startups, Deep Focus..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Content Category</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.short}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Format</label>
            <select className="select" value={format} onChange={(e) => setFormat(e.target.value)}>
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="muted" style={{ fontSize: 12 }}>Language:</span>
            <select className="select" style={{ width: 'auto' }} value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>
          <button type="submit" id="generate-ideas-btn" className="btn btn-primary">
            <Sparkles size={15} />
            <span>Generate 6 Viral Ideas</span>
          </button>
        </div>
      </form>

      <div className="grid-3">
        {ideas.map((idea) => {
          const cat = getCategory(idea.category);
          return (
            <div key={idea.id} className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="media-thumb">
                <img src={idea.asset} alt={idea.title} />
                <div className="media-overlay-top">
                  <span className="media-tag">{cat.short}</span>
                  <span className="badge badge-amber">
                    <Flame size={11} />
                    {idea.viralScore} Score
                  </span>
                </div>
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>
                {idea.title}
              </h3>
              <p className="secondary" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--text-primary)' }}>Hook:</strong> {idea.hook}
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }} className="muted">
                <span>Competition: {idea.difficulty}</span>
                <span>{idea.angle.split('·')[1]?.trim() || 'High CTR'}</span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 'auto' }}
                onClick={() =>
                  onCreateFromIdea({
                    topic: idea.topic,
                    title: idea.title,
                    category: idea.category,
                    format: idea.format,
                    language: idea.language,
                  })
                }
              >
                <span>Build Full Video Project</span>
                <ArrowRight size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
