import { SUBTITLE_STYLES, VISUAL_STYLES } from '../data/constants';

export function formatTimecode(sec = 0) {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const d = Math.floor((s - Math.floor(s)) * 10);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}.${d}`;
}

export function formatSrtTime(sec = 0, sep = ',') {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(ms).padStart(3, '0')}`;
}

export function buildSrt(subtitles = []) {
  return subtitles
    .map((sub, i) => `${i + 1}\n${formatSrtTime(sub.start, ',')} --> ${formatSrtTime(sub.end, ',')}\n${sub.text}`)
    .join('\n\n');
}

export function buildVtt(subtitles = []) {
  const body = subtitles
    .map((sub) => `${formatSrtTime(sub.start, '.')} --> ${formatSrtTime(sub.end, '.')}\n${sub.text}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}`;
}

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function drawSceneFrame({
  ctx,
  width,
  height,
  image,
  progress = 0,
  motion = 'zoom-in',
  grade = 'cinematic',
  transition = 'dissolve',
  subtitleText = '',
  subtitleStyleId = 'youtube-clean',
  sceneLabel = '',
}) {
  ctx.save();
  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, width, height);

  const styleObj = VISUAL_STYLES.find((v) => v.id === grade) || VISUAL_STYLES[0];
  ctx.filter = styleObj.filter || 'none';
  const p = Math.max(0, Math.min(1, progress));

  if (image && image.complete && image.naturalWidth > 0) {
    let scale = 1.05;
    let tx = 0;
    let ty = 0;
    if (motion === 'zoom-in') scale = 1.02 + p * 0.16;
    else if (motion === 'zoom-out') scale = 1.18 - p * 0.16;
    else if (motion === 'pan-right') {
      scale = 1.15;
      tx = -width * 0.055 + p * width * 0.11;
    } else if (motion === 'pan-left') {
      scale = 1.15;
      tx = width * 0.055 - p * width * 0.11;
    } else if (motion === 'drift-up') {
      scale = 1.15;
      ty = height * 0.045 - p * height * 0.09;
    }

    if (transition === 'zoom' && p < 0.12) {
      scale += (1 - p / 0.12) * 0.14;
    }
    if (transition === 'slide' && p < 0.15) {
      tx += (1 - p / 0.15) * width * 0.18;
    }

    const imgRatio = image.naturalWidth / image.naturalHeight;
    const canvasRatio = width / height;
    let drawW = width;
    let drawH = height;
    if (imgRatio > canvasRatio) {
      drawH = height * scale;
      drawW = drawH * imgRatio;
    } else {
      drawW = width * scale;
      drawH = drawW / imgRatio;
    }
    const dx = (width - drawW) / 2 + tx;
    const dy = (height - drawH) / 2 + ty;
    ctx.drawImage(image, dx, dy, drawW, drawH);
  }

  ctx.filter = 'none';

  // Live animated floating luminous dust motes (gives every scene organic video motion)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 22; i += 1) {
    const seedX = ((i * 73.13) % 100) / 100;
    const seedY = ((i * 41.77) % 100) / 100;
    const speed = 0.06 + (i % 5) * 0.025;
    const mx = ((seedX + p * speed * (i % 2 === 0 ? 1 : -0.6) + 1) % 1) * width;
    const my = ((seedY - p * speed * 1.15 + 1) % 1) * height;
    const radius = 1.5 + (i % 4) * 1.1;
    const pulse = 0.25 + 0.35 * Math.sin(p * Math.PI * 4 + i * 1.7);
    const mg = ctx.createRadialGradient(mx, my, 0, mx, my, radius * 3.5);
    mg.addColorStop(0, `rgba(255, 224, 150, ${pulse.toFixed(2)})`);
    mg.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, radius * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle breathing volumetric light sweep
  const sweepX = width * (0.15 + p * 0.7);
  const beam = ctx.createLinearGradient(sweepX - width * 0.25, 0, sweepX + width * 0.25, height);
  beam.addColorStop(0, 'rgba(255, 225, 165, 0)');
  beam.addColorStop(0.5, 'rgba(255, 225, 165, 0.075)');
  beam.addColorStop(1, 'rgba(255, 225, 165, 0)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Subtle cinematic vignette
  const grad = ctx.createRadialGradient(width / 2, height / 2, width * 0.25, width / 2, height / 2, width * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Smooth transition fade-in / fade-out envelope
  let fadeAlpha = 0;
  if (transition === 'fade' || transition === 'dissolve') {
    if (p < 0.1) fadeAlpha = (1 - p / 0.1) * (transition === 'fade' ? 0.92 : 0.45);
    else if (p > 0.9) fadeAlpha = ((p - 0.9) / 0.1) * (transition === 'fade' ? 0.92 : 0.45);
  }
  if (fadeAlpha > 0.01) {
    ctx.fillStyle = `rgba(6, 6, 8, ${fadeAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  if (sceneLabel) {
    ctx.fillStyle = 'rgba(12,12,14,0.68)';
    ctx.fillRect(18, 16, Math.min(width - 36, sceneLabel.length * 7.5 + 24), 26);
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 12px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(sceneLabel, 30, 29);
  }

  if (subtitleText) {
    const subStyle = SUBTITLE_STYLES.find((s) => s.id === subtitleStyleId) || SUBTITLE_STYLES[0];
    const fontSize = Math.round((subStyle.size / 720) * height * 1.15);
    ctx.font = `${subStyle.weight} ${Math.max(15, fontSize)}px "Plus Jakarta Sans", Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = width * 0.84;
    const words = subtitleText.split(/\s+/);
    const lines = [];
    let current = '';
    words.forEach((w) => {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);

    const lineH = fontSize * 1.32;
    const blockH = lines.length * lineH + 18;
    const baseY = height - blockH / 2 - Math.max(20, height * 0.06);

    if (subStyle.bg !== 'transparent') {
      const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const padX = 20;
      const boxX = width / 2 - maxLineW / 2 - padX;
      const boxY = baseY - blockH / 2;
      ctx.fillStyle = subStyle.bg;
      roundRect(ctx, boxX, boxY, maxLineW + padX * 2, blockH, 8);
      ctx.fill();
    }

    lines.forEach((line, i) => {
      const ly = baseY - ((lines.length - 1) * lineH) / 2 + i * lineH;
      if (subStyle.bg === 'transparent') {
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#000';
        ctx.strokeText(line, width / 2, ly);
      }
      ctx.fillStyle = subStyle.color;
      ctx.fillText(line, width / 2, ly);
    });
  }

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawThumbnailCanvas(canvas, config, image) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Background image cover
  if (image && image.complete && image.naturalWidth > 0) {
    const imgR = image.naturalWidth / image.naturalHeight;
    const cR = w / h;
    let dw = w;
    let dh = h;
    if (imgR > cR) {
      dh = h;
      dw = h * imgR;
    } else {
      dw = w;
      dh = w / imgR;
    }
    ctx.filter = 'contrast(1.14) saturate(1.22)';
    ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
  }

  // Contrast scrim based on template
  if (config.template === 'cinema-center') {
    const g = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.65);
    g.addColorStop(0, 'rgba(0,0,0,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(8,8,10,0.92)');
    g.addColorStop(0.55, 'rgba(8,8,10,0.58)');
    g.addColorStop(1, 'rgba(8,8,10,0.12)');
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);

  const lines = (config.headline || 'NEW VIDEO').toUpperCase().split('\n').slice(0, 3);
  const accent = config.accentColor || '#f59e0b';
  const textCol = config.textColor || '#ffffff';

  const align = config.template === 'cinema-center' ? 'center' : 'left';
  const x = align === 'center' ? w / 2 : 72;

  // Badge pill
  if (config.badge) {
    ctx.font = '800 28px "Plus Jakarta Sans", Inter, sans-serif';
    const bw = ctx.measureText(config.badge).width + 44;
    const bx = align === 'center' ? w / 2 - bw / 2 : x;
    ctx.fillStyle = accent;
    roundRect(ctx, bx, 72, bw, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#0c0c0e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.badge, bx + bw / 2, 99);
  }

  // Headline
  const fontSize = config.template === 'big-stat' ? 142 : 114;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Inter, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  let y = config.template === 'cinema-center' ? 190 : 162;

  lines.forEach((line, idx) => {
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(0,0,0,0.82)';
    ctx.strokeText(line, x, y);
    ctx.fillStyle = idx === lines.length - 1 && config.template !== 'cinema-center' ? accent : textCol;
    ctx.fillText(line, x, y);
    y += fontSize * 1.04;
  });

  // Subtext strip
  if (config.subtext) {
    ctx.font = '700 40px "Plus Jakarta Sans", Inter, sans-serif';
    const sw = ctx.measureText(config.subtext).width + 48;
    const sx = align === 'center' ? w / 2 - sw / 2 : x;
    const sy = Math.min(h - 115, y + 18);
    ctx.fillStyle = 'rgba(229, 57, 53, 0.96)';
    roundRect(ctx, sx, sy, sw, 64, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.subtext.toUpperCase(), sx + sw / 2, sy + 33);
  }
}

export function exportCanvasPng(canvas, filename = 'youtube-thumbnail.png') {
  if (!canvas) return;
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function recordCanvasWebm({ canvas, durationSec = 6, onFrame, onDone }) {
  if (!canvas || typeof MediaRecorder === 'undefined') {
    if (onDone) onDone(false);
    return;
  }
  const stream = canvas.captureStream(30);
  let mime = 'video/webm;codecs=vp9';
  if (!MediaRecorder.isTypeSupported(mime)) mime = 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `frameflow-export-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (onDone) onDone(true);
  };
  recorder.start();
  const totalMs = Math.max(1500, Math.min(20000, durationSec * 1000));
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const t = Math.min(1, elapsed / totalMs);
    if (onFrame) onFrame(t * durationSec, t);
    if (elapsed < totalMs) requestAnimationFrame(tick);
    else recorder.stop();
  }
  requestAnimationFrame(tick);
}
