/**
 * Generates the clearly-marked SAMPLE artworks and catalogue used until real
 * photography is uploaded through the admin panel.
 *
 *   npm run samples --workspace web
 *
 * Output: public/samples/<slug>/{thumb,preview}.jpg and public/samples/catalog.json
 * Every image carries a visible "SAMPLE" watermark and every record has is_sample: true.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { Catalog, Photo } from '../../shared/types';
import type { CategorySlug } from '../../shared/categories';
import { DEFAULT_FRAMES, DEFAULT_SIZES } from '../../shared/defaults';

const OUT = path.resolve(import.meta.dirname, '../public/samples');

// ───────────── helpers ─────────────
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const f = (n: number) => n.toFixed(1);

function grad(id: string, stops: [number, string][], vertical = true) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
}
function radial(id: string, stops: [number, string, number?][], cx = 0.5, cy = 0.5, r = 0.5) {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`)
    .join('')}</radialGradient>`;
}
function ridge(w: number, h: number, base: number, amp: number, seed: number, fill: string, freq = 7) {
  const r = rng(seed);
  const phases = [r() * 6, r() * 6, r() * 6];
  let d = `M0 ${h} L0 ${f(base)}`;
  for (let x = 0; x <= w; x += w / 120) {
    const t = x / w;
    const y = base - amp * (0.55 * Math.sin(t * freq + phases[0]) + 0.3 * Math.sin(t * freq * 2.3 + phases[1]) + 0.15 * Math.sin(t * freq * 5.1 + phases[2]));
    d += ` L${f(x)} ${f(y)}`;
  }
  return `<path d="${d} L${w} ${h} Z" fill="${fill}"/>`;
}
function palm(x: number, y: number, hgt: number, fill: string, lean = 0.12) {
  const topX = x + hgt * lean;
  const topY = y - hgt;
  let s = `<path d="M${f(x - 5)} ${f(y)} Q${f(x + hgt * lean * 0.3)} ${f(y - hgt * 0.5)} ${f(topX - 2)} ${f(topY)} L${f(topX + 2)} ${f(topY)} Q${f(x + hgt * lean * 0.3 + 6)} ${f(y - hgt * 0.5)} ${f(x + 5)} ${f(y)} Z" fill="${fill}"/>`;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const len = hgt * (0.32 + 0.06 * Math.sin(i * 3));
    const ex = topX + Math.cos(a) * len;
    const ey = topY + Math.sin(a) * len * 0.45 + len * 0.25;
    const cx = topX + Math.cos(a) * len * 0.5;
    const cy = topY - len * 0.18;
    s += `<path d="M${f(topX)} ${f(topY)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)} Q${f(cx)} ${f(cy + 10)} ${f(topX)} ${f(topY + 4)} Z" fill="${fill}"/>`;
  }
  return s;
}
function gopuram(cx: number, base: number, w: number, h: number, fill: string) {
  const tiers = 7;
  let s = '';
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const w0 = w * (1 - t0 * 0.62);
    const w1 = w * (1 - t1 * 0.62);
    const y0 = base - h * 0.86 * t0;
    const y1 = base - h * 0.86 * t1;
    s += `<path d="M${f(cx - w0 / 2)} ${f(y0)} L${f(cx - w1 / 2)} ${f(y1)} L${f(cx + w1 / 2)} ${f(y1)} L${f(cx + w0 / 2)} ${f(y0)} Z" fill="${fill}"/>`;
    const n = Math.max(3, Math.round(9 - i));
    for (let k = 0; k < n; k++) {
      const bx = cx - w1 / 2 + (k + 0.5) * (w1 / n);
      s += `<rect x="${f(bx - w1 / n / 4)}" y="${f(y1 - 9)}" width="${f(w1 / n / 2)}" height="10" fill="${fill}"/>`;
    }
  }
  const topW = w * 0.38;
  const topY = base - h * 0.86;
  s += `<path d="M${f(cx - topW / 2)} ${f(topY)} Q${f(cx)} ${f(topY - h * 0.16)} ${f(cx + topW / 2)} ${f(topY)} Z" fill="${fill}"/>`;
  for (let k = 0; k < 5; k++) {
    const kx = cx - topW / 2 + (k + 0.5) * (topW / 5);
    s += `<path d="M${f(kx - 4)} ${f(topY - h * 0.1)} L${f(kx)} ${f(topY - h * 0.16)} L${f(kx + 4)} ${f(topY - h * 0.1)} Z" fill="${fill}"/>`;
  }
  s += `<rect x="${f(cx - w * 0.09)}" y="${f(base - h * 0.16)}" width="${f(w * 0.18)}" height="${f(h * 0.16)}" fill="#000" opacity="0.35"/>`;
  return s;
}
function diya(cx: number, cy: number, s: number) {
  return `<g>
    <circle cx="${f(cx)}" cy="${f(cy - s * 0.9)}" r="${f(s * 2.6)}" fill="url(#flameGlow)"/>
    <path d="M${f(cx - s)} ${f(cy - s * 0.25)} Q${f(cx)} ${f(cy + s * 0.9)} ${f(cx + s)} ${f(cy - s * 0.25)} Q${f(cx + s * 0.6)} ${f(cy - s * 0.05)} ${f(cx + s * 1.15)} ${f(cy - s * 0.45)} L${f(cx - s * 1.0)} ${f(cy - s * 0.35)} Z" fill="#9c4a22"/>
    <path d="M${f(cx - s)} ${f(cy - s * 0.3)} Q${f(cx)} ${f(cy + s * 0.25)} ${f(cx + s)} ${f(cy - s * 0.3)}" stroke="#d98b45" stroke-width="${f(s * 0.12)}" fill="none"/>
    <path d="M${f(cx + s * 0.55)} ${f(cy - s * 0.4)} Q${f(cx + s * 0.35)} ${f(cy - s * 1.1)} ${f(cx + s * 0.62)} ${f(cy - s * 1.75)} Q${f(cx + s * 0.95)} ${f(cy - s * 1.05)} ${f(cx + s * 0.75)} ${f(cy - s * 0.4)} Z" fill="#ffd46b"/>
    <path d="M${f(cx + s * 0.6)} ${f(cy - s * 0.45)} Q${f(cx + s * 0.52)} ${f(cy - s * 0.9)} ${f(cx + s * 0.64)} ${f(cy - s * 1.2)} Q${f(cx + s * 0.78)} ${f(cy - s * 0.85)} ${f(cx + s * 0.7)} ${f(cy - s * 0.45)} Z" fill="#fff6d8"/>
  </g>`;
}
function kolam(cx: number, cy: number, n: number, sp: number, stroke: string, sw = 5) {
  let s = '';
  const off = ((n - 1) * sp) / 2;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = cx - off + i * sp;
      const y = cy - off + j * sp;
      if (Math.abs(i - (n - 1) / 2) + Math.abs(j - (n - 1) / 2) > (n - 1) / 2 + 0.01) continue;
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(sw * 0.9)}" fill="${stroke}"/>`;
      s += `<path d="M${f(x - sp / 2)} ${f(y)} Q${f(x)} ${f(y - sp * 0.75)} ${f(x + sp / 2)} ${f(y)} Q${f(x)} ${f(y + sp * 0.75)} ${f(x - sp / 2)} ${f(y)} Z" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" opacity="0.92"/>`;
    }
  const R = off + sp * 0.9;
  s += `<path d="M${f(cx)} ${f(cy - R)} L${f(cx + R)} ${f(cy)} L${f(cx)} ${f(cy + R)} L${f(cx - R)} ${f(cy)} Z" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const px = cx + Math.cos(a) * (R + sp * 0.6);
    const py = cy + Math.sin(a) * (R + sp * 0.6);
    s += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(sp * 0.38)}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  return s;
}
function clouds(w: number, y: number, seed: number, color: string, opacity = 0.5) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < 9; i++) {
    const cx = r() * w;
    const cy = y + r() * 120;
    const rx = 120 + r() * 220;
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(rx * 0.18)}" fill="${color}" opacity="${opacity * (0.5 + r() * 0.5)}"/>`;
  }
  return s;
}

/** Wrap a scene with film grain, vignette and a visible SAMPLE watermark. */
function frame(w: number, h: number, defs: string, body: string, opts: { mono?: boolean } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    ${defs}
    ${radial('vignette', [[0.55, '#000', 0], [1, '#000', 0.55]], 0.5, 0.5, 0.75)}
    ${radial('flameGlow', [[0, '#ffcf6e', 0.75], [0.35, '#ff9a2e', 0.25], [1, '#ff7a00', 0]])}
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="table" tableValues="0 0.09"/></feComponentTransfer>
    </filter>
    <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="blur18"><feGaussianBlur stdDeviation="18"/></filter>
    ${opts.mono ? '<filter id="mono"><feColorMatrix type="saturate" values="0"/></filter>' : ''}
  </defs>
  <g ${opts.mono ? 'filter="url(#mono)"' : ''}>${body}</g>
  <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  <rect width="${w}" height="${h}" filter="url(#grain)"/>
  <g opacity="0.82" font-family="DejaVu Sans, sans-serif" font-weight="700">
    <rect x="${w - 260}" y="${h - 92}" width="228" height="58" rx="6" fill="#000" opacity="0.45"/>
    <text x="${w - 146}" y="${h - 52}" text-anchor="middle" font-size="30" letter-spacing="9" fill="#fff">SAMPLE</text>
  </g>
</svg>`;
}

// ───────────── scenes ─────────────
type Scene = () => { w: number; h: number; svg: string };
const L = { w: 1800, h: 1200 };
const P = { w: 1200, h: 1600 };

const scenes: Record<string, Scene> = {
  'dawn-kolam': () => {
    const { w, h } = L;
    const r = rng(3);
    let dust = '';
    for (let i = 0; i < 900; i++) dust += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(r() * 2.2)}" fill="#3a2516" opacity="${f(r() * 0.5)}"/>`;
    return { w, h, svg: frame(w, h, radial('earth', [[0, '#a5714a'], [1, '#5b3720']], 0.35, 0.3, 0.9),
      `<rect width="${w}" height="${h}" fill="url(#earth)"/>${dust}${kolam(900, 600, 7, 92, '#f6efe0', 7)}
       <rect width="${w}" height="${h}" fill="#ffb060" opacity="0.08"/>
       <rect x="0" y="0" width="${w}" height="${h}" fill="url(#vignette)" opacity="0.4"/>`) };
  },
  'gopuram-dusk': () => {
    const { w, h } = P;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#2b1b4a'], [0.45, '#b4486a'], [0.75, '#f29a4a'], [1, '#ffd89a']]) + radial('sun', [[0, '#fff3c4'], [0.4, '#ffc46a', 0.7], [1, '#ff9a4a', 0]]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="820" cy="1080" r="240" fill="url(#sun)"/>
       ${clouds(w, 380, 4, '#ffd0a0', 0.35)}
       ${gopuram(560, 1420, 640, 1080, '#1d0f14')}
       ${palm(110, 1600, 640, '#1d0f14', 0.08)}${palm(1080, 1600, 560, '#1d0f14', -0.1)}
       <rect y="1400" width="${w}" height="200" fill="#1d0f14"/>`) };
  },
  'brass-lamp': () => {
    const { w, h } = P;
    const lamp = `<path d="M600 1500 L470 1500 Q470 1440 560 1420 L575 1180 Q520 1150 520 1110 L680 1110 Q680 1150 625 1180 L640 1420 Q730 1440 730 1500 Z" fill="url(#brass)"/>
      <ellipse cx="600" cy="1100" rx="250" ry="48" fill="url(#brass)"/><ellipse cx="600" cy="1090" rx="230" ry="30" fill="#5a3810"/>
      <rect x="585" y="700" width="30" height="390" fill="url(#brass)"/>
      <path d="M600 520 Q560 600 600 700 Q640 600 600 520 Z" fill="url(#brass)"/>
      <path d="M560 470 L600 380 L640 470 Z" fill="url(#brass)"/>`;
    let flames = '';
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.1 + (i / 4) * 0.8);
      flames += diya(600 + Math.cos(a) * 215, 1085 - Math.sin(a) * 18, 30);
    }
    return { w, h, svg: frame(w, h, grad('brass', [[0, '#f5d27a'], [0.5, '#b8862c'], [1, '#6b4612']], false) + radial('bg', [[0, '#4a2412'], [1, '#0c0604']], 0.5, 0.62, 0.7),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/>${lamp}${flames}<circle cx="600" cy="1040" r="420" fill="url(#flameGlow)" opacity="0.35"/>`) };
  },
  'ghats-sunrise': () => {
    const { w, h } = L;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#7c8fb8'], [0.55, '#f3c39a'], [1, '#fde6c2']]) + radial('sun', [[0, '#fffbe8'], [0.3, '#ffe2a6', 0.8], [1, '#ffd08a', 0]]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="1240" cy="560" r="300" fill="url(#sun)"/>
       ${ridge(w, h, 640, 70, 11, '#8da0c2', 5)}${ridge(w, h, 740, 80, 12, '#6b7fa6', 6)}
       <rect y="700" width="${w}" height="120" fill="#f4d9bd" opacity="0.35" filter="url(#blur18)"/>
       ${ridge(w, h, 850, 90, 13, '#4c5f86', 7)}<rect y="840" width="${w}" height="80" fill="#f4d9bd" opacity="0.3" filter="url(#blur18)"/>
       ${ridge(w, h, 980, 100, 14, '#2e3d5e', 8)}${ridge(w, h, 1120, 60, 15, '#1a2338', 9)}`) };
  },
  'paddy-monsoon': () => {
    const { w, h } = L;
    let rows = '';
    for (let i = 0; i < 26; i++) {
      const y = 760 + Math.pow(i / 26, 1.7) * 460;
      rows += `<path d="M0 ${f(y)} Q900 ${f(y - 14)} ${w} ${f(y)}" stroke="#2f6b2a" stroke-width="${f(2 + i * 0.6)}" opacity="0.55" fill="none"/>`;
    }
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#5d6a72'], [0.6, '#a9b5b0'], [1, '#d6dccd']]) + grad('field', [[0, '#7fb24a'], [1, '#3d7a2a']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/>${clouds(w, 120, 21, '#3f4a52', 0.55)}${clouds(w, 300, 22, '#e7ece6', 0.4)}
       ${ridge(w, h, 720, 26, 23, '#55705a', 4)}
       ${palm(220, 770, 330, '#2a3d2a')}${palm(300, 775, 260, '#2a3d2a', -0.15)}${palm(1380, 760, 360, '#2a3d2a', 0.05)}${palm(1520, 768, 300, '#2a3d2a', -0.1)}
       <rect y="740" width="${w}" height="${h - 740}" fill="url(#field)"/>${rows}
       <path d="M0 960 Q600 930 1800 990 L1800 1000 Q600 945 0 972 Z" fill="#c9d6c9" opacity="0.6"/>`) };
  },
  'kaveri-evening': () => {
    const { w, h } = L;
    let ripples = '';
    const r = rng(31);
    for (let i = 0; i < 70; i++) {
      const y = 760 + r() * 440;
      const x = 900 + (r() - 0.5) * (y - 700) * 0.9;
      ripples += `<rect x="${f(x)}" y="${f(y)}" width="${f(40 + r() * 140)}" height="3" fill="#ffd79a" opacity="${f(0.3 + r() * 0.5)}"/>`;
    }
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#3b2a52'], [0.6, '#e9875a'], [1, '#ffc27a']]) + grad('water', [[0, '#c46e4e'], [1, '#2a1f33']]) + radial('sun', [[0, '#fff2c0'], [0.4, '#ffb86a', 0.7], [1, '#ff8a4a', 0]]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="900" cy="640" r="230" fill="url(#sun)"/>
       ${ridge(w, h, 720, 30, 32, '#2a1a28', 6)}${palm(260, 735, 300, '#1c1020')}${palm(1600, 735, 340, '#1c1020', -0.1)}
       <rect y="730" width="${w}" height="${h - 730}" fill="url(#water)"/>${ripples}
       <path d="M520 920 Q600 950 700 920 L680 940 L540 940 Z" fill="#120a12"/><line x1="610" y1="930" x2="640" y2="790" stroke="#120a12" stroke-width="5"/>`) };
  },
  'pillared-corridor': () => {
    const { w, h } = P;
    const vx = 600, vy = 760;
    let s = `<rect width="${w}" height="${h}" fill="#3a2414"/>`;
    // floor tiles converging
    for (let i = 0; i < 18; i++) {
      const t0 = Math.pow(i / 18, 2), t1 = Math.pow((i + 1) / 18, 2);
      const y0 = vy + (h - vy) * t0, y1 = vy + (h - vy) * t1;
      for (let j = -6; j < 6; j++) {
        const x00 = vx + j * 200 * t0, x01 = vx + (j + 1) * 200 * t0, x10 = vx + j * 200 * t1, x11 = vx + (j + 1) * 200 * t1;
        const c = (i + j) % 2 === 0 ? '#8c2f24' : '#e3d2ad';
        s += `<path d="M${f(x00)} ${f(y0)} L${f(x01)} ${f(y0)} L${f(x11)} ${f(y1)} L${f(x10)} ${f(y1)} Z" fill="${c}"/>`;
      }
    }
    s += `<rect x="520" y="560" width="160" height="200" fill="#ffe7b0"/><rect x="520" y="560" width="160" height="200" fill="#fff" opacity="0.5" filter="url(#blur18)"/>`;
    for (let k = 0; k < 7; k++) {
      const t = Math.pow((k + 1) / 7, 1.6);
      const off = 90 + 560 * t;
      const ph = 260 + 900 * t;
      const pw = 10 + 60 * t;
      const base = vy + (h - vy) * t * 0.75;
      for (const side of [-1, 1]) {
        const x = vx + side * off - pw / 2;
        s += `<rect x="${f(x)}" y="${f(base - ph)}" width="${f(pw)}" height="${f(ph)}" fill="#2a160c"/>
              <rect x="${f(x + pw * 0.15)}" y="${f(base - ph)}" width="${f(pw * 0.2)}" height="${f(ph)}" fill="#6b4228" opacity="0.7"/>
              <rect x="${f(x - pw * 0.3)}" y="${f(base - ph - pw * 0.5)}" width="${f(pw * 1.6)}" height="${f(pw * 0.5)}" fill="#1e0f08"/>`;
      }
    }
    s += `<rect width="${w}" height="300" fill="#1a0e08"/><circle cx="600" cy="660" r="420" fill="#ffd28a" opacity="0.12" filter="url(#blur18)"/>`;
    return { w, h, svg: frame(w, h, '', s) };
  },
  'chettinad-facade': () => {
    const { w, h } = L;
    let s = `<rect width="${w}" height="${h}" fill="#a8d0e6"/><rect y="160" width="${w}" height="${h}" fill="#3f7fb3"/>
             <rect y="140" width="${w}" height="40" fill="#e9e1cf"/>`;
    for (let i = 0; i < 14; i++) s += `<rect x="${40 + i * 128}" y="90" width="22" height="60" fill="#e9e1cf"/><circle cx="${51 + i * 128}" cy="86" r="14" fill="#e9e1cf"/>`;
    for (let i = 0; i < 5; i++) {
      const x = 170 + i * 330;
      s += `<path d="M${x} 560 L${x} 330 Q${x + 80} 230 ${x + 160} 330 L${x + 160} 560 Z" fill="#e9e1cf"/>
            <path d="M${x + 16} 556 L${x + 16} 338 Q${x + 80} 258 ${x + 144} 338 L${x + 144} 556 Z" fill="#1d4a6e"/>
            <rect x="${x + 22}" y="350" width="56" height="200" fill="#2f8a6a"/><rect x="${x + 82}" y="350" width="56" height="200" fill="#2f8a6a"/>`;
      for (let k = 0; k < 9; k++) s += `<line x1="${x + 22}" y1="${360 + k * 21}" x2="${x + 138}" y2="${360 + k * 21}" stroke="#1d5a44" stroke-width="5"/>`;
    }
    s += `<rect y="640" width="${w}" height="34" fill="#e9e1cf"/><rect y="674" width="${w}" height="60" fill="#8a3a22"/>`;
    for (let i = 0; i < 12; i++) s += `<rect x="${f(i * 155 + 40)}" y="734" width="34" height="380" fill="#efe7d6"/><rect x="${f(i * 155 + 32)}" y="734" width="50" height="22" fill="#d9cdb3"/>`;
    s += `<rect y="1100" width="${w}" height="100" fill="#c9b597"/><rect x="780" y="770" width="240" height="330" fill="#4a2414"/><rect x="800" y="790" width="96" height="300" fill="#6b3a1e"/><rect x="904" y="790" width="96" height="300" fill="#6b3a1e"/>`;
    return { w, h, svg: frame(w, h, '', s) };
  },
  'athangudi-tiles': () => {
    const { w, h } = L;
    let s = `<rect width="${w}" height="${h}" fill="#e8dcc0"/>`;
    const T = 300;
    for (let i = -1; i < 7; i++)
      for (let j = -1; j < 5; j++) {
        const x = i * T + 60, y = j * T;
        s += `<rect x="${x}" y="${y}" width="${T}" height="${T}" fill="${(i + j) % 2 ? '#e8dcc0' : '#efe4cb'}" stroke="#c9b48a" stroke-width="3"/>
              <circle cx="${x + T / 2}" cy="${y + T / 2}" r="${T * 0.34}" fill="#8c2f24"/>
              <circle cx="${x + T / 2}" cy="${y + T / 2}" r="${T * 0.25}" fill="#e8dcc0"/>`;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          s += `<ellipse cx="${f(x + T / 2 + Math.cos(a) * T * 0.15)}" cy="${f(y + T / 2 + Math.sin(a) * T * 0.15)}" rx="${T * 0.07}" ry="${T * 0.035}" transform="rotate(${f((a * 180) / Math.PI)} ${f(x + T / 2 + Math.cos(a) * T * 0.15)} ${f(y + T / 2 + Math.sin(a) * T * 0.15)})" fill="#2a6b6b"/>`;
        }
        s += `<circle cx="${x + T / 2}" cy="${y + T / 2}" r="${T * 0.05}" fill="#d9a03a"/>`;
        for (const [cx, cy] of [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]) s += `<path d="M${cx} ${cy - 40} L${cx + 40} ${cy} L${cx} ${cy + 40} L${cx - 40} ${cy} Z" fill="#2a6b6b"/>`;
      }
    s += `<rect width="${w}" height="${h}" fill="url(#light)"/>`;
    return { w, h, svg: frame(w, h, grad('light', [[0, '#fff3d0'], [1, '#3a2010']], false).replace('<linearGradient', '<linearGradient gradientTransform="rotate(30)"').replace('stop-color="#fff3d0"', 'stop-color="#fff3d0" stop-opacity="0.35"').replace('stop-color="#3a2010"', 'stop-color="#3a2010" stop-opacity="0.35"'), s) };
  },
  'window-light': () => {
    const { w, h } = P;
    const face = 'M520 1600 L520 1260 Q470 1210 480 1120 Q430 1090 455 1040 Q420 1010 450 975 Q440 930 470 900 Q470 820 520 760 Q560 640 700 600 Q860 570 960 680 Q1040 780 1020 960 Q1010 1100 940 1200 L960 1600 Z';
    return { w, h, svg: frame(w, h, grad('win', [[0, '#ffe2b0'], [1, '#c98a4a']], false) + radial('bg', [[0, '#3a2416'], [1, '#0d0806']], 0.25, 0.4, 0.8),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/><rect x="60" y="300" width="260" height="800" fill="url(#win)" opacity="0.8" filter="url(#blur18)"/>
       <path d="${face}" fill="#0f0905"/><path d="${face}" fill="none" stroke="#ffcf8a" stroke-width="10" opacity="0.85" filter="url(#soft)"/>
       <path d="M640 640 Q560 700 560 800 Q600 700 700 660 Z" fill="#ffcf8a" opacity="0.25"/>
       <circle cx="472" cy="990" r="8" fill="#ffd27a"/><circle cx="540" cy="1230" r="6" fill="#ffd27a" opacity="0.7"/>`) };
  },
  'flower-market': () => {
    const { w, h } = L;
    const r = rng(77);
    let s = `<rect width="${w}" height="${h}" fill="#2a1a12"/>`;
    const piles: [number, number, number, string[]][] = [[320, 820, 300, ['#ff9a1a', '#ffb52e', '#f07a10']], [880, 860, 340, ['#fffaf0', '#f2efe4', '#e6e0cf']], [1450, 820, 300, ['#e8352a', '#c81e3a', '#ff5a5a']], [620, 1080, 260, ['#ffd21a', '#ffbf00']], [1200, 1090, 280, ['#c0306a', '#e8508a']]];
    for (const [cx, cy, rad, cols] of piles) {
      s += `<ellipse cx="${cx}" cy="${cy + rad * 0.3}" rx="${rad * 1.15}" ry="${rad * 0.35}" fill="#5a3a1a"/>`;
      for (let i = 0; i < 520; i++) {
        const a = r() * Math.PI;
        const d = Math.sqrt(r()) * rad;
        const x = cx + Math.cos(a) * d * (r() > 0.5 ? 1 : -1);
        const y = cy - Math.sin(a) * d * 0.6 + rad * 0.2;
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(8 + r() * 9)}" fill="${cols[Math.floor(r() * cols.length)]}"/>`;
      }
    }
    s += `<rect width="${w}" height="320" fill="#120a06"/><rect x="0" y="300" width="${w}" height="60" fill="#ffcf8a" opacity="0.15" filter="url(#blur18)"/>`;
    return { w, h, svg: frame(w, h, '', s) };
  },
  'potter-hands': () => {
    const { w, h } = L;
    let arcs = '';
    for (let i = 0; i < 10; i++) arcs += `<ellipse cx="900" cy="980" rx="${420 + i * 18}" ry="${60 + i * 4}" fill="none" stroke="#c98a5a" stroke-width="2" opacity="${0.35 - i * 0.03}"/>`;
    return { w, h, svg: frame(w, h, radial('bg', [[0, '#5a3420'], [1, '#160b06']], 0.5, 0.5, 0.8) + grad('clay', [[0, '#d98a5a'], [0.5, '#b0603a'], [1, '#6b3420']], false),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/>${arcs}<ellipse cx="900" cy="980" rx="420" ry="70" fill="#3a2214"/>
       <path d="M760 960 Q640 820 700 680 Q760 560 830 540 L830 500 L970 500 L970 540 Q1040 560 1100 680 Q1160 820 1040 960 Z" fill="url(#clay)"/>
       <ellipse cx="900" cy="502" rx="70" ry="16" fill="#4a2414"/>
       <path d="M520 760 Q620 700 700 720 Q720 760 690 790 Q600 800 520 840 Z" fill="#7a4a30"/><path d="M1280 760 Q1180 700 1100 720 Q1080 760 1110 790 Q1200 800 1280 840 Z" fill="#7a4a30"/>
       <circle cx="900" cy="600" r="380" fill="#ffb070" opacity="0.08" filter="url(#blur18)"/>`) };
  },
  'rain-thinnai': () => {
    const { w, h } = L;
    const r = rng(9);
    let s = `<rect width="${w}" height="${h}" fill="#9a9a9a"/><rect y="820" width="${w}" height="380" fill="#4a4a4a"/><rect y="800" width="${w}" height="40" fill="#cfcfcf"/>`;
    for (let i = 0; i < 6; i++) s += `<rect x="${120 + i * 320}" y="120" width="70" height="700" fill="#2a2a2a"/><rect x="${105 + i * 320}" y="110" width="100" height="40" fill="#1a1a1a"/><rect x="${130 + i * 320}" y="120" width="14" height="700" fill="#5a5a5a"/>`;
    s += `<rect width="${w}" height="120" fill="#1a1a1a"/>`;
    for (let i = 0; i < 600; i++) {
      const x = r() * w, y = r() * h;
      s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 8)}" y2="${f(y + 40 + r() * 40)}" stroke="#fff" stroke-width="1.6" opacity="${f(0.2 + r() * 0.4)}"/>`;
    }
    for (let i = 0; i < 40; i++) s += `<ellipse cx="${f(r() * w)}" cy="${f(900 + r() * 280)}" rx="${f(20 + r() * 40)}" ry="${f(4 + r() * 6)}" fill="none" stroke="#ddd" stroke-width="2" opacity="0.5"/>`;
    return { w, h, svg: frame(w, h, '', s, { mono: true }) };
  },
  'rameswaram-boat': () => {
    const { w, h } = L;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#3a3a3a'], [0.6, '#bdbdbd'], [1, '#e8e8e8']]) + grad('sea', [[0, '#d8d8d8'], [1, '#6a6a6a']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><rect y="640" width="${w}" height="${h - 640}" fill="url(#sea)"/>
       <rect y="630" width="${w}" height="30" fill="#fff" opacity="0.5" filter="url(#soft)"/>
       <path d="M640 760 Q900 800 1180 750 L1130 820 Q900 850 690 820 Z" fill="#141414"/><line x1="900" y1="780" x2="880" y2="420" stroke="#141414" stroke-width="7"/>
       <path d="M886 430 L1060 700 L884 720 Z" fill="#2a2a2a"/>
       <path d="M640 840 Q900 870 1180 830" stroke="#222" stroke-width="18" opacity="0.25" filter="url(#soft)"/>`, { mono: true }) };
  },
  'courtyard-shadows': () => {
    const { w, h } = P;
    let s = `<rect width="${w}" height="${h}" fill="#e6e6e6"/>`;
    for (let i = 0; i < 7; i++) s += `<path d="M${-200 + i * 260} 0 L${100 + i * 260} 0 L${520 + i * 260} ${h} L${300 + i * 260} ${h} Z" fill="#2a2a2a" opacity="0.85"/>`;
    s += `<path d="M0 1050 L${w} 900 L${w} ${h} L0 ${h} Z" fill="#000" opacity="0.15"/>`;
    s += `<g transform="translate(380 700)"><circle r="60" fill="#111"/><path d="M-60 0 L-80 520 L80 520 L60 0 Z" fill="#111"/></g>`;
    return { w, h, svg: frame(w, h, '', s, { mono: true }) };
  },
  'peacock-dawn': () => {
    const { w, h } = P;
    let tail = '';
    for (let i = 0; i < 42; i++) {
      const a = Math.PI * (0.05 + (i / 41) * 0.9);
      const len = 520 + (i % 3) * 30;
      const x = 600 - Math.cos(a) * len, y = 1150 - Math.sin(a) * len;
      tail += `<line x1="600" y1="1150" x2="${f(x)}" y2="${f(y)}" stroke="#2f6b3a" stroke-width="5" opacity="0.8"/>
               <ellipse cx="${f(x)}" cy="${f(y)}" rx="34" ry="44" fill="#1f7a5a" transform="rotate(${f(90 - (a * 180) / Math.PI)} ${f(x)} ${f(y)})"/>
               <ellipse cx="${f(x)}" cy="${f(y)}" rx="22" ry="28" fill="#d8b23a" transform="rotate(${f(90 - (a * 180) / Math.PI)} ${f(x)} ${f(y)})"/>
               <ellipse cx="${f(x)}" cy="${f(y)}" rx="13" ry="16" fill="#1a3a8a" transform="rotate(${f(90 - (a * 180) / Math.PI)} ${f(x)} ${f(y)})"/>`;
    }
    return { w, h, svg: frame(w, h, radial('bg', [[0, '#e8c88a'], [1, '#3a2a1a']], 0.5, 0.45, 0.75),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/><g filter="url(#soft)" opacity="0.3">${ridge(w, h, 1250, 40, 5, '#2a3a1a')}</g>${tail}
       <path d="M560 1160 Q540 980 590 880 Q600 820 620 800 Q650 790 650 830 Q630 900 650 1000 Q680 1100 660 1170 Z" fill="#1a3aa8"/>
       <circle cx="630" cy="800" r="26" fill="#1a3aa8"/><path d="M652 800 L690 808 L652 816 Z" fill="#3a2a1a"/><circle cx="638" cy="795" r="5" fill="#fff"/>
       <line x1="626" y1="776" x2="620" y2="740" stroke="#1a3aa8" stroke-width="3"/><circle cx="620" cy="738" r="6" fill="#1a3aa8"/>
       <rect y="1300" width="${w}" height="300" fill="#2a2416"/>`) };
  },
  'temple-elephant': () => {
    const { w, h } = L;
    const el = `M700 1040 L700 860 Q620 820 640 700 Q660 560 820 520 Q980 480 1120 540 Q1200 520 1260 560 Q1330 610 1320 700 Q1320 780 1290 860 Q1300 980 1320 1060 L1250 1060 Q1250 960 1230 900 L1200 1060 L1130 1060 L1130 900 Q1000 920 900 900 L890 1060 L820 1060 L810 900 L780 1040 Z`;
    const trunk = `M1290 680 Q1350 760 1340 880 Q1330 980 1380 1040 L1350 1060 Q1290 990 1300 880 Q1300 780 1260 720 Z`;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#8a3a2a'], [0.6, '#e8a050'], [1, '#f8d090']]) + radial('sun', [[0, '#fff0c0'], [1, '#ffb060', 0]]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="560" cy="640" r="260" fill="url(#sun)"/>
       ${gopuram(380, 1060, 300, 600, '#3a1a14')}<path d="${el}" fill="#1a0c0a"/><path d="${trunk}" fill="#1a0c0a"/>
       <path d="M900 560 Q1000 520 1100 560 L1080 720 Q1000 740 920 720 Z" fill="#8a1c1c"/><path d="M920 720 Q1000 740 1080 720 L1070 750 Q1000 770 930 750 Z" fill="#d4a24a"/>
       <rect y="1050" width="${w}" height="150" fill="#1a0c0a"/>`) };
  },
  kingfisher: () => {
    const { w, h } = L;
    return { w, h, svg: frame(w, h, radial('bg', [[0, '#7aa06a'], [0.6, '#3a5a3a'], [1, '#1a2a1a']], 0.6, 0.4, 0.9),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/><g filter="url(#blur18)"><circle cx="300" cy="300" r="160" fill="#a8c890" opacity="0.5"/><circle cx="1500" cy="900" r="220" fill="#c8d8a0" opacity="0.4"/><circle cx="1400" cy="250" r="120" fill="#e8e0b0" opacity="0.4"/></g>
       <path d="M200 860 Q800 800 1500 880 L1500 900 Q800 830 200 885 Z" fill="#4a3020"/>
       <path d="M820 840 Q760 760 790 660 Q830 560 930 560 Q1010 570 1030 640 Q1040 720 980 800 Q930 850 870 850 Z" fill="#1a6ab0"/>
       <path d="M860 840 Q840 760 880 700 Q930 700 950 760 Q930 830 880 850 Z" fill="#fff"/>
       <path d="M800 700 Q700 760 640 880 L700 870 Q760 780 830 740 Z" fill="#0a4a8a"/>
       <path d="M1010 600 L1180 640 L1010 650 Z" fill="#c8281a"/><circle cx="975" cy="610" r="10" fill="#111"/><circle cx="978" cy="607" r="3" fill="#fff"/>
       <path d="M790 640 Q830 560 930 560 Q960 560 990 570 Q900 600 860 660 Z" fill="#7a3a1a"/>
       <line x1="880" y1="850" x2="870" y2="870" stroke="#c8281a" stroke-width="6"/><line x1="910" y1="848" x2="905" y2="870" stroke="#c8281a" stroke-width="6"/>`) };
  },
  'pamban-bridge': () => {
    const { w, h } = L;
    let piers = '';
    for (let i = 0; i < 24; i++) piers += `<rect x="${i * 80 - 10}" y="700" width="18" height="${110 + (i % 2) * 6}" fill="#2a2a3a"/>`;
    let train = '';
    for (let i = 0; i < 7; i++) train += `<rect x="${380 + i * 150}" y="640" width="140" height="50" rx="6" fill="#7a1c1c"/><rect x="${390 + i * 150}" y="650" width="120" height="14" fill="#f0d070" opacity="0.8"/>`;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#5a8ab8'], [0.7, '#c8dce8'], [1, '#f0e8d8']]) + grad('sea', [[0, '#4aa0b0'], [1, '#1a4a6a']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/>${clouds(w, 160, 41, '#fff', 0.6)}<rect y="760" width="${w}" height="${h - 760}" fill="url(#sea)"/>
       ${piers}<rect y="690" width="${w}" height="14" fill="#2a2a3a"/>${train}
       <path d="M0 980 Q450 960 900 990 T1800 980 L1800 1000 Q1350 1010 900 1005 T0 1000 Z" fill="#fff" opacity="0.25"/>`) };
  },
  'tea-hills': () => {
    const { w, h } = L;
    let rows = '';
    for (let i = 0; i < 40; i++) {
      const y = 420 + i * 22;
      rows += `<path d="M0 ${y} Q450 ${y - 80 + (i % 5) * 8} 900 ${y - 20} T1800 ${y - 60}" stroke="#2a5a22" stroke-width="${f(8 + i * 0.4)}" fill="none" opacity="0.65"/>`;
    }
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#cfe0e0'], [1, '#f2efe0']]) + grad('hill', [[0, '#7ab04a'], [1, '#3a7a2a']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/>${ridge(w, h, 360, 60, 51, '#9ab0b0', 4)}<rect y="300" width="${w}" height="100" fill="#fff" opacity="0.5" filter="url(#blur18)"/>
       ${ridge(w, h, 470, 90, 52, 'url(#hill)', 3)}${rows}
       <g fill="#d8382a"><circle cx="520" cy="760" r="9"/><rect x="512" y="768" width="16" height="30"/><circle cx="1240" cy="840" r="9"/><rect x="1232" y="848" width="16" height="30"/></g>`) };
  },
  'marina-lighthouse': () => {
    const { w, h } = P;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#2a3a6a'], [0.6, '#e8a8a0'], [1, '#f8d8b0']]) + grad('sea', [[0, '#8a9ab8'], [1, '#2a3a5a']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><rect y="1120" width="${w}" height="480" fill="url(#sea)"/>
       <path d="M640 1180 L680 520 L800 520 L840 1180 Z" fill="#f0e8e0"/><path d="M660 900 L820 900 L826 980 L654 980 Z" fill="#c83a2a"/><path d="M670 700 L810 700 L814 760 L666 760 Z" fill="#c83a2a"/>
       <rect x="660" y="440" width="160" height="80" fill="#2a2a3a"/><path d="M650 440 L740 380 L830 440 Z" fill="#c83a2a"/>
       <path d="M740 470 L0 300 L0 420 Z" fill="#fff4c0" opacity="0.35"/><circle cx="740" cy="475" r="40" fill="#fff4c0"/>
       <rect y="1170" width="${w}" height="80" fill="#d8c0a0"/><path d="M0 1260 Q600 1230 1200 1270 L1200 1300 Q600 1260 0 1290 Z" fill="#fff" opacity="0.4"/>`) };
  },
  'pongal-pots': () => {
    const { w, h } = L;
    let foam = '';
    const r = rng(61);
    for (let i = 0; i < 80; i++) foam += `<circle cx="${f(900 + (r() - 0.5) * 280)}" cy="${f(520 + r() * 120)}" r="${f(14 + r() * 18)}" fill="#fff8e8"/>`;
    let cane = '';
    for (const x of [300, 380, 1420, 1500]) cane += `<rect x="${x}" y="80" width="26" height="1040" fill="#6a2a4a"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${x - 2}" y="${200 + k * 160}" width="30" height="8" fill="#3a1a2a"/>`).join('')}<path d="M${x + 13} 90 Q${x - 120} 0 ${x - 200} 60 Q${x - 80} 30 ${x + 13} 120 Q${x + 140} 20 ${x + 220} 80 Q${x + 120} 40 ${x + 13} 90 Z" fill="#4a8a2a"/>`;
    return { w, h, svg: frame(w, h, radial('bg', [[0, '#f8d8a0'], [1, '#8a4a20']], 0.5, 0.4, 0.8) + grad('pot', [[0, '#e8a050'], [0.5, '#c0602a'], [1, '#6a2a10']], false),
      `<rect width="${w}" height="${h}" fill="url(#bg)"/>${cane}${kolam(900, 1080, 5, 60, '#fff', 4)}
       <path d="M700 980 Q620 820 700 700 Q760 640 800 640 L1000 640 Q1040 640 1100 700 Q1180 820 1100 980 Z" fill="url(#pot)"/>
       <rect x="770" y="600" width="260" height="50" rx="14" fill="#c0602a"/>${foam}
       <path d="M720 760 Q900 800 1080 760" stroke="#ffd060" stroke-width="12" fill="none"/><path d="M720 790 Q900 830 1080 790" stroke="#2a8a3a" stroke-width="8" fill="none"/>
       <path d="M820 640 Q760 760 790 820 Q800 720 840 660 Z" fill="#fff8e8"/>`) };
  },
  'karthigai-deepam': () => {
    const { w, h } = L;
    let s = `<rect width="${w}" height="${h}" fill="#0c0606"/>`;
    for (let row = 0; row < 6; row++) {
      const y = 380 + row * 150;
      const sc = 18 + row * 6;
      const n = 9 - Math.floor(row / 2);
      for (let i = 0; i < n; i++) s += diya(180 + (i + (row % 2) * 0.5) * (1500 / n), y, sc);
    }
    s += `<rect y="0" width="${w}" height="260" fill="#0c0606"/><rect y="1120" width="${w}" height="80" fill="#2a1408"/>`;
    return { w, h, svg: frame(w, h, '', s) };
  },
  'chariot-festival': () => {
    const { w, h } = P;
    const r = rng(71);
    let crowd = '';
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = 1300 + r() * 300;
      crowd += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(12 + r() * 8)}" fill="#1a0a08"/><rect x="${f(x - 14)}" y="${f(y + 10)}" width="28" height="60" fill="${['#8a1c1c', '#d8a020', '#2a5a8a', '#f0e8d8', '#c04a8a'][Math.floor(r() * 5)]}"/>`;
    }
    let flags = '';
    for (let i = 0; i < 14; i++) flags += `<path d="M${120 + i * 70} 200 L${150 + i * 70} 240 L${180 + i * 70} 200 Z" fill="${['#e8302a', '#ffd040', '#2a8a4a'][i % 3]}"/>`;
    return { w, h, svg: frame(w, h, grad('sky', [[0, '#3a8ad0'], [1, '#d8e8f0']]),
      `<rect width="${w}" height="${h}" fill="url(#sky)"/><path d="M80 200 Q600 260 1120 200" stroke="#fff" stroke-width="3" fill="none"/>${flags}
       <path d="M600 260 L420 700 L780 700 Z" fill="#c8281a"/><path d="M600 260 L510 480 L690 480 Z" fill="#f0e8d8"/>
       ${[0, 1, 2, 3, 4].map((k) => `<path d="M${600 - 180 - k * 20} ${700 + k * 30} L${600 + 180 + k * 20} ${700 + k * 30} L${600 + 170 + k * 20} ${730 + k * 30} L${600 - 170 - k * 20} ${730 + k * 30} Z" fill="${k % 2 ? '#d8a020' : '#8a1c1c'}"/>`).join('')}
       <rect x="370" y="850" width="460" height="300" fill="#5a2a14"/>${[0, 1, 2, 3].map((k) => `<rect x="${390 + k * 112}" y="870" width="90" height="260" fill="#7a4020"/>`).join('')}
       <circle cx="430" cy="1220" r="90" fill="#2a1408"/><circle cx="770" cy="1220" r="90" fill="#2a1408"/><circle cx="430" cy="1220" r="30" fill="#8a5a2a"/><circle cx="770" cy="1220" r="30" fill="#8a5a2a"/>
       <path d="M820 820 Q1100 900 1200 1200" stroke="#d8c8a0" stroke-width="12" fill="none"/>${crowd}`) };
  },
};

// ───────────── catalogue ─────────────
interface Meta {
  slug: string;
  title: string;
  category: CategorySlug;
  location: string;
  description: string;
  story: string;
  base: number; // rupees
  digital: number; // rupees
  featured?: boolean;
}
const meta: Meta[] = [
  { slug: 'dawn-kolam', title: 'Dawn Kolam', category: 'heritage', location: 'Kanadukathan', base: 2800, digital: 1400, featured: true, description: 'A rice-flour kolam drawn at first light on a swept earthen threshold.', story: 'Every morning across Chettinad, women sweep the threshold, sprinkle water and draw a kolam of dots and loops — a welcome to guests and to Lakshmi. By evening it has been walked over and fed to ants and birds, and tomorrow begins again.' },
  { slug: 'gopuram-dusk', title: 'Gopuram at Dusk', category: 'heritage', location: 'Pillaiyarpatti', base: 3200, digital: 1600, description: 'A temple tower silhouetted against a burning evening sky.', story: 'The gopuram rises in tiers of sculpted figures, the last thing to catch the sun and the first thing a traveller sees from the road.' },
  { slug: 'brass-lamp', title: 'Kuthu Vilakku', category: 'heritage', location: 'Karaikudi', base: 2600, digital: 1300, description: 'A five-faced brass lamp lit for the evening prayer.', story: 'The kuthu vilakku is lit at dusk in Tamil homes. Each of its five wicks is said to stand for a virtue: love, intelligence, patience, determination and alertness.' },
  { slug: 'ghats-sunrise', title: 'Blue Hills at Sunrise', category: 'nature', location: 'Western Ghats', base: 3400, digital: 1700, featured: true, description: 'Layered ridges of the Ghats emerging from morning mist.', story: 'From a hairpin bend before dawn, the hills appear one behind another, each a shade paler, until the last is barely distinguishable from the sky.' },
  { slug: 'paddy-monsoon', title: 'Monsoon Paddy', category: 'nature', location: 'Thanjavur delta', base: 2900, digital: 1400, description: 'Fresh green paddy beneath a heavy monsoon sky.', story: 'In the Kaveri delta the north-east monsoon turns the fields an almost impossible green, with coconut palms standing guard along the bunds.' },
  { slug: 'kaveri-evening', title: 'Evening on the Kaveri', category: 'nature', location: 'Srirangam', base: 3000, digital: 1500, description: 'A lone boatman crossing the river as the sun goes down.', story: 'The river widens near Srirangam, and in the last light its surface becomes a sheet of beaten copper.' },
  { slug: 'pillared-corridor', title: 'The Pillared Corridor', category: 'architecture', location: 'Kanadukathan', base: 3600, digital: 1800, featured: true, description: 'Teak pillars and Athangudi tiles receding into warm light.', story: 'Chettiar merchants brought Burma teak, Italian marble and Japanese tiles home in the nineteenth century. In their mansions, corridors of pillars run deep into the house towards the courtyard.' },
  { slug: 'chettinad-facade', title: 'Mansion Facade', category: 'architecture', location: 'Athangudi', base: 3300, digital: 1600, description: 'Arched windows and limewashed pillars on a blue Chettinad facade.', story: 'Facades in Chettinad are bold: indigo, turquoise and saffron walls, rows of louvred windows, and a raised thinnai verandah where visitors were once received.' },
  { slug: 'athangudi-tiles', title: 'Athangudi Tile Study', category: 'architecture', location: 'Athangudi', base: 2400, digital: 1200, description: 'Hand-poured cement tiles in maroon, teal and ochre.', story: 'Athangudi tiles are made by hand on glass, using local sand and natural pigments, then cured in water for days. No kiln is involved.' },
  { slug: 'window-light', title: 'Window Light', category: 'people', location: 'Devakottai', base: 3100, digital: 1600, description: 'A profile caught in the last light from a wooden window.', story: 'An afternoon conversation on the thinnai. When the sun moved, a single shaft of light picked out the profile.' },
  { slug: 'flower-market', title: 'The Flower Market', category: 'people', location: 'Madurai', base: 2700, digital: 1300, description: 'Marigold, jasmine and rose piled high before dawn.', story: 'By four in the morning the flower market is already loud. Jasmine is weighed by the kilo and strung into garlands faster than the eye can follow.' },
  { slug: 'potter-hands', title: "Potter's Wheel", category: 'people', location: 'Manamadurai', base: 2500, digital: 1200, description: 'A Pongal pot taking shape on the wheel.', story: 'Manamadurai potters have shaped clay for generations, and the weeks before Pongal are their busiest of the year.' },
  { slug: 'rain-thinnai', title: 'Rain on the Thinnai', category: 'black-white', location: 'Kothamangalam', base: 3000, digital: 1500, featured: true, description: 'A monsoon downpour beyond the verandah pillars.', story: 'The thinnai was built for weather like this: a deep shaded platform to sit and watch the street while the rain hammers on the tiles above.' },
  { slug: 'rameswaram-boat', title: 'Boat, Rameswaram', category: 'black-white', location: 'Rameswaram', base: 2900, digital: 1400, description: 'A fishing boat resting on still, silver water.', story: 'Before sunrise the sea near Dhanushkodi is so calm that boats seem to float in mist.' },
  { slug: 'courtyard-shadows', title: 'Courtyard Shadows', category: 'black-white', location: 'Karaikudi', base: 2600, digital: 1300, description: 'Pillar shadows striping a sunlit courtyard floor.', story: 'At noon the open courtyard, the valavu, becomes a sundial. The shadows of the pillars sweep across the floor as the day turns.' },
  { slug: 'peacock-dawn', title: 'Peacock at Dawn', category: 'wildlife', location: 'Viralimalai', base: 3800, digital: 1900, featured: true, description: 'A peacock in full display in the early light.', story: 'Viralimalai is famous for its peafowl. At dawn the males display near the temple hill, rattling their trains to the hens.' },
  { slug: 'temple-elephant', title: 'Temple Elephant', category: 'wildlife', location: 'Madurai', base: 3500, digital: 1700, description: 'A temple elephant in ceremonial cloth beneath the gopuram.', story: 'Temple elephants bless devotees with a touch of the trunk and lead the processions on festival days.' },
  { slug: 'kingfisher', title: 'White-throated Kingfisher', category: 'wildlife', location: 'Vedanthangal', base: 3200, digital: 1600, description: 'A kingfisher on a branch above the water.', story: 'Its blue flashes across the paddy channels. When it lands, it sits perfectly still, watching the water below.' },
  { slug: 'pamban-bridge', title: 'Pamban Bridge', category: 'travel', location: 'Pamban', base: 3300, digital: 1600, featured: true, description: 'A train crossing the sea to Rameswaram island.', story: 'For a century the Pamban bridge has carried trains low across the turquoise strait, so close to the water that spray reaches the carriages.' },
  { slug: 'tea-hills', title: 'Tea Gardens', category: 'travel', location: 'Valparai', base: 2900, digital: 1400, description: 'Rows of tea bushes curving over misty hills.', story: 'Valparai sits beyond forty hairpin bends. Above them the tea estates roll on into the clouds, with pickers moving slowly between the rows.' },
  { slug: 'marina-lighthouse', title: 'Lighthouse at Dawn', category: 'travel', location: 'Chennai', base: 2700, digital: 1300, description: 'A striped lighthouse on the coast at first light.', story: 'Walkers have the beach to themselves before sunrise, and the lighthouse beam fades as the sky turns pink.' },
  { slug: 'pongal-pots', title: 'Pongal Morning', category: 'festivals', location: 'Karaikudi', base: 3000, digital: 1500, featured: true, description: 'A pot of rice boiling over for Thai Pongal.', story: 'On the first day of Thai, families boil new rice with milk and jaggery until it froths over the pot, and everyone calls out "Pongalo Pongal!"' },
  { slug: 'karthigai-deepam', title: 'Karthigai Deepam', category: 'festivals', location: 'Tiruvannamalai', base: 2800, digital: 1400, description: 'Rows of clay lamps glowing in the November dark.', story: 'On Karthigai Deepam, every doorstep, wall and windowsill is lined with clay lamps, and a great beacon is lit on the Annamalai hill.' },
  { slug: 'chariot-festival', title: 'Temple Chariot', category: 'festivals', location: 'Thiruvarur', base: 3600, digital: 1800, description: 'Thousands pull the great temple chariot through the streets.', story: 'The Thiruvarur ther is among the largest temple chariots in India. On festival day the whole town takes hold of its thick ropes.' },
];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const photos: Photo[] = [];
  for (const [i, m] of meta.entries()) {
    const scene = scenes[m.slug];
    if (!scene) throw new Error(`No scene for ${m.slug}`);
    const { w, h, svg } = scene();
    const dir = path.join(OUT, m.slug);
    fs.mkdirSync(dir, { recursive: true });
    const img = sharp(Buffer.from(svg), { density: 72 });
    const preview = await img.clone().resize({ width: w >= h ? 1600 : undefined, height: h > w ? 1600 : undefined }).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toBuffer();
    fs.writeFileSync(path.join(dir, 'preview.jpg'), preview);
    const thumb = await sharp(preview).resize({ width: w >= h ? 480 : undefined, height: h > w ? 480 : undefined }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
    fs.writeFileSync(path.join(dir, 'thumb.jpg'), thumb);
    photos.push({
      id: `sample-${String(i + 1).padStart(2, '0')}`,
      slug: m.slug,
      title: m.title,
      photographer: 'Sample Collection',
      photographer_bio: 'Illustrative sample artwork shown until the gallery’s own photographs are uploaded.',
      description: m.description,
      story: m.story,
      category: m.category,
      location: m.location,
      year: 2026,
      base_price_paise: m.base * 100,
      digital_price_paise: m.digital * 100,
      formats: ['digital', 'print', 'framed'],
      width: w,
      height: h,
      thumb_url: `/samples/${m.slug}/thumb.jpg`,
      preview_url: `/samples/${m.slug}/preview.jpg`,
      is_featured: Boolean(m.featured),
      is_sample: true,
      is_published: true,
    });
    process.stdout.write(`✓ ${m.slug}\n`);
  }
  const catalog: Catalog = { photos, sizes: DEFAULT_SIZES, frames: DEFAULT_FRAMES, sample_mode: true };
  fs.writeFileSync(path.join(OUT, 'catalog.json'), JSON.stringify(catalog, null, 2));
  console.log(`Wrote ${photos.length} sample photographs to ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
