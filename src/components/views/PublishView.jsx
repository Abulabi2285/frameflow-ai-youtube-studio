import { useState } from 'react';
import { UploadCloud, Calendar, CheckCircle2, Globe, ExternalLink } from 'lucide-react';
import { getCategory, getFormat } from '../../data/constants';

export default function PublishView({ projects, project, onUpdateProject, onToast }) {
  const pub = project.publish || { visibility: 'public', scheduleDate: '2027-01-10T18:00', categoryName: 'Education', madeForKids: false, status: 'draft' };
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  const updatePub = (patch) => {
    onUpdateProject({ publish: { ...pub, ...patch } });
  };

  const handlePublish = (mode) => {
    setUploading(true);
    setUploadPct(12);
    const interval = setInterval(() => {
      setUploadPct((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setUploading(false);
          const nextStatus = mode === 'schedule' ? 'scheduled' : 'published';
          updatePub({
            status: nextStatus,
            publishedUrl: nextStatus === 'published' ? `https://youtube.com/watch?v=${project.id}` : '',
          });
          onToast(nextStatus === 'scheduled' ? 'Video scheduled for YouTube release!' : 'Video published (demo mode)!');
          return 100;
        }
        return prev + 22;
      });
    }, 240);
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>YouTube Publishing</h1>
          <p>Review final metadata, schedule your premiere, simulate upload, and manage your release queue.</p>
        </div>
      </div>

      <div className="grid-aside">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ width: 220, flexShrink: 0 }} className="media-thumb">
              <img src={project.thumbnail?.bgAsset || getCategory(project.category).defaultAsset} alt={project.title} />
              <div className="media-overlay-top">
                <span className="media-tag">{getFormat(project.format).aspect}</span>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <span className={`badge ${pub.status === 'published' ? 'badge-emerald' : pub.status === 'scheduled' ? 'badge-amber' : 'badge-neutral'}`}>
                {pub.status || 'draft'}
              </span>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, marginTop: 6 }}>
                {project.seo?.title || project.title}
              </h2>
              <p className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                {project.scenes?.length || 0} scenes · {project.subtitles?.length || 0} captions · SEO Score {project.seo?.score || 90}/100
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Visibility</label>
              <select className="select" value={pub.visibility} onChange={(e) => updatePub({ visibility: e.target.value })}>
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="field">
              <label>YouTube Category</label>
              <select className="select" value={pub.categoryName} onChange={(e) => updatePub({ categoryName: e.target.value })}>
                <option value="Education">Education</option>
                <option value="Science & Technology">Science & Technology</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Film & Animation">Film & Animation</option>
                <option value="Howto & Style">Howto & Style</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Schedule Release Date & Time</label>
            <input type="datetime-local" className="input mono" value={pub.scheduleDate || ''} onChange={(e) => updatePub({ scheduleDate: e.target.value })} />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={Boolean(pub.madeForKids)} onChange={(e) => updatePub({ madeForKids: e.target.checked })} />
            <span>Made for Kids (COPPA declaration)</span>
          </label>

          {uploading && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span>Uploading video package & thumbnail...</span>
                <span className="mono">{Math.min(100, uploadPct)}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill emerald" style={{ width: `${Math.min(100, uploadPct)}%` }} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" disabled={uploading} onClick={() => handlePublish('schedule')}>
              <Calendar size={15} />
              <span>Schedule Publish</span>
            </button>
            <button id="publish-now-btn" className="btn btn-primary" disabled={uploading} onClick={() => handlePublish('now')}>
              <UploadCloud size={15} />
              <span>Publish Now</span>
            </button>
          </div>

          {pub.status === 'published' && pub.publishedUrl && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--accent-emerald)' }}>
              <CheckCircle2 size={15} />
              <span>Published demo link ready:</span>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {pub.publishedUrl} <ExternalLink size={12} />
              </span>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Globe size={15} />
              Release Queue
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 12.5 }}>{p.title}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                  <span className="muted mono">{(p.publish?.scheduleDate || '').slice(0, 10) || 'No date'}</span>
                  <span className={`badge ${p.publish?.status === 'published' ? 'badge-emerald' : p.publish?.status === 'scheduled' ? 'badge-amber' : 'badge-neutral'}`}>
                    {p.publish?.status || 'draft'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
