// Prompt-aware unique cinematic scene artwork generator.
// Produces a distinct, layered 1280x720 JPEG data URL for every scene prompt
// so no two scenes ever repeat the same static image.

function hashString(str = '') {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let s = seed >>> 0 || 123456789;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function detectTheme(prompt = '', category = '') {
  const p = `${prompt} ${category}`.toLowerCase();
  if (/ayatul|kursi|quran|islam|mosque|prayer|arch|dome|masjid|allah|mercy|heaven|throne|surah|ramadan|crescent/.test(p)) {
    return 'sanctuary';
  }
  if (/space|cosmos|star|galaxy|telescope|orbit|planet|earth|universe|sci-fi|scifi|nebula|moon/.test(p)) {
    return 'cosmos';
  }
  if (/ai|neural|tech|code|robot|cyber|digital|future|data|chip|agent/.test(p)) {
    return 'tech';
  }
  if (/history|ancient|library|egypt|rome|empire|scroll|silk|temple|pyramid|desert|sand/.test(p)) {
    return 'history';
  }
  if (/business|startup|founder|office|city|skyline|money|brand|finance|market/.test(p)) {
    return 'city';
  }
  if (/ocean|sea|water|wave|ship|rain|storm/.test(p)) {
    return 'ocean';
  }
  return 'nature';
}

const PALETTES = {
  sanctuary: [
    { top: '#070b1a', mid: '#132042', bot: '#d99038', glow: '#ffd27d', accent: '#f5b942', fog: 'rgba(245, 185, 66, 0.14)' },
    { top: '#041214', mid: '#0d3b38', bot: '#c9973e', glow: '#ffe19e', accent: '#2dd4bf', fog: 'rgba(45, 212, 191, 0.10)' },
    { top: '#0b0e1f', mid: '#1e2b4d', bot: '#a86b32', glow: '#ffcf86', accent: '#fbbf24', fog: 'rgba(251, 191, 36, 0.12)' },
  ],
  cosmos: [
    { top: '#02030a', mid: '#0d1b3e', bot: '#1e3a5f', glow: '#7dd3fc', accent: '#38bdf8', fog: 'rgba(56, 189, 248, 0.12)' },
    { top: '#030308', mid: '#161b33', bot: '#4a2f1d', glow: '#fde68a', accent: '#f59e0b', fog: 'rgba(245, 158, 11, 0.10)' },
  ],
  tech: [
    { top: '#06090f', mid: '#0e1d2f', bot: '#133144', glow: '#38bdf8', accent: '#22d3ee', fog: 'rgba(34, 211, 238, 0.14)' },
    { top: '#0a0a0d', mid: '#18181f', bot: '#3b2412', glow: '#f59e0b', accent: '#f97316', fog: 'rgba(245, 158, 11, 0.12)' },
  ],
  history: [
    { top: '#1c120b', mid: '#5b341b', bot: '#d98f43', glow: '#ffe0a3', accent: '#f59e0b', fog: 'rgba(255, 200, 120, 0.14)' },
    { top: '#12100e', mid: '#3a2c22', bot: '#9e6c3f', glow: '#f5d093', accent: '#fbbf24', fog: 'rgba(245, 190, 110, 0.12)' },
  ],
  city: [
    { top: '#090d16', mid: '#1c2a3e', bot: '#4c3322', glow: '#fbbf24', accent: '#f59e0b', fog: 'rgba(251, 191, 36, 0.10)' },
    { top: '#070b12', mid: '#112233', bot: '#0f3d3e', glow: '#34d399', accent: '#10b981', fog: 'rgba(16, 185, 129, 0.12)' },
  ],
  ocean: [
    { top: '#06111c', mid: '#0e324a', bot: '#2e6f7f', glow: '#bae6fd', accent: '#38bdf8', fog: 'rgba(186, 230, 253, 0.12)' },
  ],
  nature: [
    { top: '#0f1722', mid: '#2c3d4f', bot: '#c97b36', glow: '#ffe3a8', accent: '#f59e0b', fog: 'rgba(255, 210, 140, 0.14)' },
    { top: '#0b1412', mid: '#1b3a34', bot: '#b58445', glow: '#fcd34d', accent: '#10b981', fog: 'rgba(252, 211, 77, 0.10)' },
  ],
};

function drawStars(ctx, w, h, rng, count = 140) {
  for (let i = 0; i < count; i += 1) {
    const x = rng() * w;
    const y = rng() * h * 0.72;
    const r = rng() * 1.9 + 0.3;
    const alpha = rng() * 0.75 + 0.2;
    ctx.fillStyle = `rgba(255, 250, 235, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVolumetricRays(ctx, w, h, x0, y0, color, rng, count = 6) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const angle = (rng() - 0.5) * 1.15;
    const spread = 0.06 + rng() * 0.12;
    const len = Math.max(w, h) * 1.3;
    const g = ctx.createLinearGradient(x0, y0, x0 + Math.sin(angle) * len, y0 + Math.cos(angle) * len);
    g.addColorStop(0, `${color}28`);
    g.addColorStop(0.5, `${color}0d`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.sin(angle - spread) * len, y0 + Math.cos(angle - spread) * len);
    ctx.lineTo(x0 + Math.sin(angle + spread) * len, y0 + Math.cos(angle + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRidge(ctx, w, h, baseY, amp, color, rng, steps = 18) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  let y = baseY;
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * w;
    y = baseY + (rng() - 0.5) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawSanctuaryArches(ctx, w, h, pal, rng) {
  // Luminous crescent moon high in the twilight sky
  const mx = w * (0.25 + rng() * 0.5);
  const my = h * (0.18 + rng() * 0.12);
  const mr = 34 + rng() * 14;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 4.2);
  mg.addColorStop(0, `${pal.glow}cc`);
  mg.addColorStop(0.35, `${pal.glow}2e`);
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.top;
  ctx.beginPath();
  ctx.arc(mx + mr * 0.36, my - mr * 0.14, mr * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Gentle desert dunes & reflective water horizon
  drawRidge(ctx, w, h, h * 0.71, 44, 'rgba(18, 22, 36, 0.72)', rng, 14);
  drawRidge(ctx, w, h, h * 0.78, 26, 'rgba(10, 14, 24, 0.88)', rng, 14);

  // Elegant silhouetted geometric arcade arches framing the view
  const archCount = 3 + Math.floor(rng() * 3);
  const archW = w / archCount;
  ctx.fillStyle = 'rgba(7, 9, 16, 0.76)';
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  for (let i = 0; i < archCount; i += 1) {
    const cx = i * archW + archW / 2;
    const innerR = archW * 0.36;
    const bottomY = h * 0.92;
    const springY = h * (0.48 + rng() * 0.06);
    // Punch pointed arch cutout using evenodd rule
    ctx.moveTo(cx - innerR, bottomY);
    ctx.lineTo(cx - innerR, springY);
    ctx.quadraticCurveTo(cx - innerR, springY - innerR * 1.15, cx, springY - innerR * 1.48);
    ctx.quadraticCurveTo(cx + innerR, springY - innerR * 1.15, cx + innerR, springY);
    ctx.lineTo(cx + innerR, bottomY);
    ctx.closePath();
  }
  ctx.fill('evenodd');

  // Hanging warm brass lanterns inside arches
  for (let i = 0; i < archCount; i += 1) {
    const lx = i * archW + archW / 2;
    const ly = h * (0.42 + (i % 2) * 0.05);
    ctx.strokeStyle = 'rgba(245, 190, 90, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 72);
    lg.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
    lg.addColorStop(0.25, 'rgba(245, 175, 65, 0.38)');
    lg.addColorStop(1, 'rgba(245, 175, 65, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(lx, ly, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calm marble water reflection plane
  const waterGrad = ctx.createLinearGradient(0, h * 0.82, 0, h);
  waterGrad.addColorStop(0, 'rgba(245, 185, 80, 0.14)');
  waterGrad.addColorStop(1, 'rgba(5, 8, 15, 0.92)');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, h * 0.82, w, h * 0.18);
}

function drawCosmos(ctx, w, h, pal, rng) {
  drawStars(ctx, w, h, rng, 220);
  // Subtle nebula band
  for (let i = 0; i < 4; i += 1) {
    const nx = rng() * w;
    const ny = rng() * h * 0.6;
    const nr = 180 + rng() * 220;
    const ng = ctx.createRadialGradient(nx, ny, 20, nx, ny, nr);
    ng.addColorStop(0, `${pal.accent}32`);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Curved Earth/planet horizon limb
  const px = w * 0.5;
  const py = h * 1.95;
  const pr = h * 1.32;
  const limb = ctx.createRadialGradient(px, py, pr - 24, px, py, pr + 65);
  limb.addColorStop(0, '#040812');
  limb.addColorStop(0.55, `${pal.glow}99`);
  limb.addColorStop(0.7, `${pal.accent}22`);
  limb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = limb;
  ctx.beginPath();
  ctx.arc(px, py, pr + 65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#050810';
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
}

function drawNeuralNetwork(ctx, w, h, pal, rng) {
  const nodes = Array.from({ length: 28 }).map(() => ({
    x: rng() * w,
    y: rng() * h,
    r: 2.5 + rng() * 4.5,
  }));
  ctx.lineWidth = 1.2;
  nodes.forEach((a, i) => {
    nodes.slice(i + 1).forEach((b) => {
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 220) {
        ctx.strokeStyle = `${pal.accent}${Math.round((1 - dist / 220) * 90).toString(16).padStart(2, '0')}`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    });
  });
  nodes.forEach((n) => {
    const g = ctx.createRadialGradient(n.x, n.y, 1, n.x, n.y, n.r * 5);
    g.addColorStop(0, `${pal.glow}ee`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCitySkyline(ctx, w, h, pal, rng) {
  drawStars(ctx, w, h, rng, 60);
  const count = 22;
  const bw = w / count;
  for (let i = 0; i < count; i += 1) {
    const bh = h * (0.2 + rng() * 0.48);
    const x = i * bw;
    const y = h - bh;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(9, 12, 18, 0.94)' : 'rgba(16, 22, 32, 0.88)';
    ctx.fillRect(x, y, bw + 1, bh);
    // Warm window lights
    ctx.fillStyle = `${pal.glow}88`;
    for (let wy = y + 14; wy < h - 30; wy += 18) {
      for (let wx = x + 6; wx < x + bw - 8; wx += 12) {
        if (rng() > 0.62) ctx.fillRect(wx, wy, 4, 6);
      }
    }
  }
}

export function generateSceneArtworkDataUrl({ prompt = '', heading = '', category = 'ai-tech', seed = 0, width = 1280, height = 720 } = {}) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const theme = detectTheme(`${prompt} ${heading}`, category);
  const palettes = PALETTES[theme] || PALETTES.nature;
  const hash = hashString(`${prompt}|${heading}|${category}|${seed}`);
  const rng = makeRng(hash);
  const pal = palettes[hash % palettes.length];

  // Rich atmospheric sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.56, pal.mid);
  sky.addColorStop(1, pal.bot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Primary sun / horizon light glow
  const sx = width * (0.2 + rng() * 0.6);
  const sy = theme === 'cosmos' ? height * 0.35 : height * (0.58 + rng() * 0.16);
  const sunGlow = ctx.createRadialGradient(sx, sy, 10, sx, sy, width * 0.45);
  sunGlow.addColorStop(0, `${pal.glow}dd`);
  sunGlow.addColorStop(0.28, `${pal.glow}40`);
  sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  if (theme === 'sanctuary') {
    drawStars(ctx, width, height, rng, 150);
    drawVolumetricRays(ctx, width, height, sx, 0, pal.glow, rng, 5);
    drawSanctuaryArches(ctx, width, height, pal, rng);
  } else if (theme === 'cosmos') {
    drawCosmos(ctx, width, height, pal, rng);
  } else if (theme === 'tech') {
    drawVolumetricRays(ctx, width, height, sx, sy * 0.4, pal.accent, rng, 5);
    drawNeuralNetwork(ctx, width, height, pal, rng);
  } else if (theme === 'city') {
    drawCitySkyline(ctx, width, height, pal, rng);
  } else {
    drawStars(ctx, width, height, rng, theme === 'history' ? 50 : 90);
    drawVolumetricRays(ctx, width, height, sx, sy, pal.glow, rng, 6);
    drawRidge(ctx, width, height, height * 0.66, 95, 'rgba(20, 22, 28, 0.55)', rng, 20);
    drawRidge(ctx, width, height, height * 0.76, 70, 'rgba(12, 14, 18, 0.78)', rng, 16);
    drawRidge(ctx, width, height, height * 0.87, 45, 'rgba(7, 8, 12, 0.94)', rng, 14);
  }

  // Soft luminous dust/ember motes baked into frame
  for (let i = 0; i < 36; i += 1) {
    const px = rng() * width;
    const py = rng() * height;
    const pr = rng() * 3.2 + 0.8;
    const g = ctx.createRadialGradient(px, py, 0, px, py, pr * 3);
    g.addColorStop(0, `${pal.glow}99`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle horizontal atmospheric fog band
  const fog = ctx.createLinearGradient(0, height * 0.55, 0, height);
  fog.addColorStop(0, 'rgba(0,0,0,0)');
  fog.addColorStop(0.5, pal.fog);
  fog.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, height * 0.55, width, height * 0.45);

  return canvas.toDataURL('image/jpeg', 0.88);
}

export function buildLiveAiImageUrl(prompt = '', seed = 1) {
  const clean = encodeURIComponent(`${prompt}, cinematic 35mm photography, volumetric lighting, ultra detailed, no text, no watermark`);
  return `https://image.pollinations.ai/prompt/${clean}?width=1280&height=720&seed=${seed}&nologo=true`;
}
