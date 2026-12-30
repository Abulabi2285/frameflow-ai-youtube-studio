import { useState } from 'react';
import { Eye, Clock, Users, ThumbsUp } from 'lucide-react';
import { getCategory } from '../../data/constants';

const DATA_BY_PERIOD = {
  '7D': { views: '48,920', watch: '3,410 hrs', subs: '+1,240', ctr: '8.4%', curve: [18, 24, 29, 36, 42, 39, 54] },
  '28D': { views: '192,400', watch: '14,820 hrs', subs: '+4,890', ctr: '8.9%', curve: [22, 34, 41, 38, 56, 63, 74, 68, 82, 91] },
  '90D': { views: '642,100', watch: '49,100 hrs', subs: '+16,320', ctr: '9.1%', curve: [15, 25, 32, 48, 52, 61, 70, 84, 79, 95] },
};

const RETENTION = [100, 84, 72, 66, 62, 59, 56, 52, 49, 44];

function AreaChart({ data, color = '#e53935' }) {
  const w = 520;
  const h = 160;
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * w;
    const y = h - (v / max) * (h - 24) - 10;
    return [x, y];
  });
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `0,${h} ${line} ${w},${h}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 170 }} aria-label="Trend area chart">
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#chartGrad)" />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill={color} />
      ))}
    </svg>
  );
}

export default function AnalyticsView({ projects }) {
  const [period, setPeriod] = useState('28D');
  const stats = DATA_BY_PERIOD[period];

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>YouTube Analytics</h1>
          <p>Monitor views, watch time, subscriber growth, audience retention, and video performance.</p>
        </div>
        <div className="tabs">
          {['7D', '28D', '90D'].map((p) => (
            <button key={p} className={`tab-btn ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-top"><span>Views</span><Eye size={15} /></div>
          <div className="stat-value">{stats.views}</div>
          <div className="stat-meta"><span className="stat-up">+28.4%</span> vs previous</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Watch Time</span><Clock size={15} /></div>
          <div className="stat-value">{stats.watch}</div>
          <div className="stat-meta"><span className="stat-up">+19.2%</span> vs previous</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>New Subscribers</span><Users size={15} /></div>
          <div className="stat-value">{stats.subs}</div>
          <div className="stat-meta"><span className="stat-up">+31.0%</span> vs previous</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Avg Thumbnail CTR</span><ThumbsUp size={15} /></div>
          <div className="stat-value">{stats.ctr}</div>
          <div className="stat-meta"><span className="stat-up">+1.4%</span> vs benchmark</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Views Momentum ({period})</h2>
          </div>
          <AreaChart data={stats.curve} color="#e53935" />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Audience Retention Curve</h2>
            <span className="badge badge-emerald">Avg 59%</span>
          </div>
          <AreaChart data={RETENTION} color="#10b981" />
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th>Video Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Est. CTR</th>
                <th>Views</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.title}</td>
                  <td><span className="badge badge-neutral">{getCategory(p.category).short}</span></td>
                  <td>
                    <span className={`badge ${p.publish?.status === 'published' ? 'badge-emerald' : p.publish?.status === 'scheduled' ? 'badge-amber' : 'badge-neutral'}`}>
                      {p.publish?.status || 'draft'}
                    </span>
                  </td>
                  <td className="mono">{p.thumbnail?.ctrScore || 8.6}%</td>
                  <td className="mono">{(p.views || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
