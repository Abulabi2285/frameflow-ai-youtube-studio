import { useState } from 'react';
import { TrendingUp, Wand2 } from 'lucide-react';
import { CATEGORIES, getCategory, getFormat } from '../../data/constants';
import { TREND_DATABASE } from '../../data/aiEngine';

function MiniSparkline({ data, color }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * 110;
      const y = 26 - ((v - min) / (max - min || 1)) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="110" height="30" viewBox="0 0 110 30" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export default function TrendsView({ onBuildFromTrend }) {
  const [catFilter, setCatFilter] = useState('all');

  const items = TREND_DATABASE.filter((t) => catFilter === 'all' || t.category === catFilter);

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Trend Discovery</h1>
          <p>Spot fast-rising topics, search demand, and low-competition opportunities across every YouTube category.</p>
        </div>
      </div>

      <div className="filter-bar">
        <button className={`chip ${catFilter === 'all' ? 'active' : ''}`} onClick={() => setCatFilter('all')}>
          All 9 Categories
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${catFilter === c.id ? 'active' : ''}`} onClick={() => setCatFilter(c.id)}>
            {c.short}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th>Trending Topic</th>
                <th>Category</th>
                <th>Momentum</th>
                <th>Search Volume</th>
                <th>Competition</th>
                <th>Best Format</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const cat = getCategory(row.category);
                const fmt = getFormat(row.format);
                return (
                  <tr key={row.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{row.topic}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{cat.short}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <MiniSparkline data={row.spark} color="var(--accent-emerald)" />
                        <span className="stat-up mono" style={{ fontSize: 12 }}>
                          <TrendingUp size={12} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                          {row.growth}
                        </span>
                      </div>
                    </td>
                    <td className="mono">{row.volume}</td>
                    <td>
                      <span className={`badge ${row.competition === 'Low' ? 'badge-emerald' : row.competition === 'Medium' ? 'badge-amber' : 'badge-red'}`}>
                        {row.competition}
                      </span>
                    </td>
                    <td className="secondary">{fmt.label}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          onBuildFromTrend({
                            topic: row.topic,
                            title: row.topic,
                            category: row.category,
                            format: row.format,
                            language: 'en',
                          })
                        }
                      >
                        <Wand2 size={13} />
                        <span>Create Video</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
