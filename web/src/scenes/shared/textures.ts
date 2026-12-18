/**
 * Procedural textures painted on <canvas>. Everything is generated at load time, so the
 * world needs no texture downloads. Colour maps are tinted per-surface with vertex colours.
 */
import * as THREE from 'three';

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function canvasTexture(key: string, w: number, h: number, paint: Paint, opts: { repeat?: boolean; srgb?: boolean } = {}) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  paint(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  cache.set(key, t);
  return t;
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, colors: string[], maxR: number, alpha: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * (0.3 + r() * 0.7);
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, 0.4 + r() * maxR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function blotches(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, color: string, alpha: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 60 + r() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha * r();
    ctx.fillStyle = g;
    // Draw at every wrap offset so the texture tiles without seams.
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

/** Lime plaster (kumminam), near-white so vertex colours set the wall tint. */
export const plasterTex = () =>
  canvasTexture('plaster', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, 14, 'rgba(150,120,90,0.35)', 0.14, 11);
    blotches(ctx, w, h, 10, 'rgba(255,255,255,0.7)', 0.18, 12);
    speckle(ctx, w, h, 9000, ['#d9ccb6', '#fffaf0', '#c4b296'], 0.8, 0.28, 13);
  });

export const woodTex = () =>
  canvasTexture('wood', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7a5032';
    ctx.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let i = 0; i < 140; i++) {
      const x = r() * w;
      ctx.strokeStyle = r() > 0.5 ? 'rgba(60,32,16,0.45)' : 'rgba(150,100,60,0.35)';
      ctx.lineWidth = 0.6 + r() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) ctx.lineTo(x + Math.sin(y * 0.02 + i) * 4 + Math.sin(y * 0.07 + i * 3) * 1.5, y);
      ctx.stroke();
    }

  });

export const ceilingTex = () =>
  canvasTexture('ceiling', 512, 512, (ctx, w, h) => {
    ctx.drawImage(woodTex().image as HTMLCanvasElement, 0, 0);
    ctx.fillStyle = 'rgba(40,20,10,0.35)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = 'rgba(20,10,5,0.7)';
      ctx.fillRect(i * (w / 8), 0, 3, h);
    }
    ctx.fillStyle = 'rgba(25,12,6,0.85)';
    ctx.fillRect(0, h / 2 - 22, w, 44);
    ctx.fillStyle = 'rgba(200,150,80,0.25)';
    ctx.fillRect(0, h / 2 - 22, w, 4);
  });

/** Mangalore-style terracotta roof tiles. */
export const roofTex = () =>
  canvasTexture('roof', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9b4a2a';
    ctx.fillRect(0, 0, w, h);
    const r = rng(31);
    const rows = 8, cols = 6;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = i * (w / cols) + ((j % 2) * w) / cols / 2, y = j * (h / rows);
        const tw = w / cols, th = h / rows;
        const g = ctx.createLinearGradient(x, 0, x + tw, 0);
        const base = 120 + r() * 40;
        g.addColorStop(0, `rgb(${base * 0.7},${base * 0.3},${base * 0.18})`);
        g.addColorStop(0.5, `rgb(${base + 40},${base * 0.5},${base * 0.3})`);
        g.addColorStop(1, `rgb(${base * 0.6},${base * 0.26},${base * 0.15})`);
        ctx.fillStyle = g;
        for (const dx of [0, -w]) {
          ctx.beginPath();
          ctx.roundRect(x + dx + 2, y + 2, tw - 4, th - 2, [0, 0, tw / 2, tw / 2]);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(20,8,4,0.45)';
        ctx.fillRect(x, y + th - 5, tw, 5);
      }
    speckle(ctx, w, h, 1600, ['#3a2a20', '#d8b090'], 1.4, 0.25, 32);
  });

export const earthTex = () =>
  canvasTexture('earth', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b89470';
    ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, 30, 'rgba(120,85,55,0.8)', 0.25, 41);
    blotches(ctx, w, h, 20, 'rgba(230,205,170,0.8)', 0.25, 42);
    speckle(ctx, w, h, 7000, ['#8a6a4a', '#e0c8a8', '#6a4a30', '#a08060'], 1.6, 0.45, 43);
    const r = rng(44);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = ['#9a8a7a', '#c8b8a0', '#7a6a5a'][i % 3];
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, 2 + r() * 4, 1.5 + r() * 3, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

export const stoneTex = () =>
  canvasTexture('stone', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9a9086';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, 4000, ['#5a524a', '#d8d0c4', '#3a3430', '#b0a090'], 1.2, 0.6, 51);
    ctx.strokeStyle = 'rgba(40,30,20,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  });

/** Hand-poured Athangudi tiles; four tiles per texture repeat. */
export const tileTex = (variant = 0) =>
  canvasTexture(`tile${variant}`, 512, 512, (ctx, w, h) => {
    const palettes = [
      ['#ddd0b2', '#7e3328', '#3c6862', '#c49a48'],
      ['#d9cfb6', '#3a5a72', '#7e3328', '#c8a04a'],
      ['#dfd3b6', '#4a6440', '#8c4630', '#c49a48'],
      ['#dcd0bc', '#5e3448', '#3c6862', '#caa250'],
    ];
    const [bg, a, b, c] = palettes[variant % palettes.length];
    const T = w / 2;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = i * T, y = j * T, cx = x + T / 2, cy = y + T / 2;
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = a;
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.27, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b;
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          ctx.save();
          ctx.translate(cx + Math.cos(ang) * T * 0.15, cy + Math.sin(ang) * T * 0.15);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, 0, T * 0.08, T * 0.035, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b;
        for (const [qx, qy] of [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]) {
          ctx.beginPath();
          ctx.moveTo(qx, qy - T * 0.16);
          ctx.lineTo(qx + T * 0.16, qy);
          ctx.lineTo(qx, qy + T * 0.16);
          ctx.lineTo(qx - T * 0.16, qy);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(80,60,40,0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
      }
    // Wear: per-tile tone shifts, grime in the joints and fine pitting.
    const wr = rng(90 + variant);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = wr() > 0.5 ? `rgba(255,250,235,${0.04 + wr() * 0.06})` : `rgba(60,40,20,${0.04 + wr() * 0.06})`;
      ctx.fillRect(i * T, j * T, T, T);
    }
    blotches(ctx, w, h, 8, 'rgba(90,70,45,0.6)', 0.12, 70 + variant);
    speckle(ctx, w, h, 4000, ['#ffffff', '#6a5a4a', '#3a2a1a'], 0.9, 0.16, 60 + variant);
  });

/** White rice-flour kolam on transparent ground. */
export const kolamTex = (seed = 1) =>
  canvasTexture(`kolam${seed}`, 1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const n = seed % 2 ? 7 : 5;
    const sp = w / (n + 3);
    const cx = w / 2, cy = h / 2;
    const off = ((n - 1) * sp) / 2;
    ctx.strokeStyle = 'rgba(255,253,245,0.95)';
    ctx.fillStyle = 'rgba(255,253,245,0.95)';
    ctx.lineWidth = w / 150;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (Math.abs(i - (n - 1) / 2) + Math.abs(j - (n - 1) / 2) > (n - 1) / 2 + 0.01) continue;
        const x = cx - off + i * sp, y = cy - off + j * sp;
        ctx.beginPath();
        ctx.arc(x, y, w / 160, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - sp / 2, y);
        ctx.quadraticCurveTo(x, y - sp * 0.75, x + sp / 2, y);
        ctx.quadraticCurveTo(x, y + sp * 0.75, x - sp / 2, y);
        ctx.stroke();
      }
    const R = off + sp * 0.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx + R, cy);
    ctx.lineTo(cx, cy + R);
    ctx.lineTo(cx - R, cy);
    ctx.closePath();
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const d = R + sp * (k % 2 ? 0.35 : 0.7);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, sp * (k % 2 ? 0.18 : 0.36), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, R + sp * 1.2, 0, Math.PI * 2);
    ctx.setLineDash([w / 90, w / 70]);
    ctx.stroke();
    ctx.setLineDash([]);
  }, { repeat: false });

/** One leaf of the carved entrance door: raised panels, rosettes and brass studs. */
export const doorTex = () =>
  canvasTexture('door', 512, 1024, (ctx, w, h) => {
    ctx.drawImage(woodTex().image as HTMLCanvasElement, 0, 0, w, h / 2);
    ctx.drawImage(woodTex().image as HTMLCanvasElement, 0, h / 2, w, h / 2);
    ctx.fillStyle = 'rgba(40,18,8,0.45)';
    ctx.fillRect(0, 0, w, h);
    const rows = 5;
    const ph = (h - 80) / rows;
    for (let i = 0; i < rows; i++) {
      const x = 40, y = 40 + i * ph, pw = w - 80, hh = ph - 24;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x, y, pw, hh);
      ctx.fillStyle = 'rgba(150,95,55,0.35)';
      ctx.fillRect(x + 8, y + 8, pw - 16, hh - 16);
      ctx.strokeStyle = 'rgba(230,180,110,0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 8, y + 8, pw - 16, hh - 16);
      // carved lotus rosette
      const cx = x + pw / 2, cy = y + hh / 2;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = k % 2 ? 'rgba(60,28,12,0.8)' : 'rgba(170,110,60,0.55)';
        ctx.beginPath();
        ctx.ellipse(0, -hh * 0.2, hh * 0.07, hh * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#c9a24a';
      ctx.beginPath();
      ctx.arc(cx, cy, hh * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    // brass studs
    for (let i = 0; i <= rows; i++)
      for (let k = 0; k < 4; k++) {
        const x = 20 + k * ((w - 40) / 3), y = 26 + i * ph;
        const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
        g.addColorStop(0, '#fff2c0');
        g.addColorStop(0.4, '#d4a64a');
        g.addColorStop(1, '#5a3a10');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
  }, { repeat: false });

/** Vertical carved vine used on the door frame and pillars. */
export const carvingTex = () =>
  canvasTexture('carving', 256, 1024, (ctx, w, h) => {
    ctx.drawImage(woodTex().image as HTMLCanvasElement, 0, 0, w, h);
    ctx.fillStyle = 'rgba(45,20,8,0.5)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(210,160,95,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 8) ctx.lineTo(w / 2 + Math.sin(y / 40) * w * 0.22, y);
    ctx.stroke();
    for (let y = 20; y < h; y += 80) {
      const s = Math.sin(y / 40) > 0 ? -1 : 1;
      const x = w / 2 + Math.sin(y / 40) * w * 0.22;
      ctx.fillStyle = 'rgba(200,150,85,0.6)';
      ctx.beginPath();
      ctx.ellipse(x + s * 28, y, 26, 11, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,12,4,0.7)';
      ctx.beginPath();
      ctx.arc(x + s * 28, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,8,2,0.7)';
    ctx.fillRect(0, 0, 10, h);
    ctx.fillRect(w - 10, 0, 10, h);
  }, { repeat: false });

/** Gaja-Lakshmi lintel panel: a lotus flanked by two elephants. */
export const lintelTex = () =>
  canvasTexture('lintel', 1024, 256, (ctx, w, h) => {
    ctx.drawImage(woodTex().image as HTMLCanvasElement, 0, 0, w, h);
    ctx.fillStyle = 'rgba(40,18,6,0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(220,170,100,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    const cx = w / 2, cy = h / 2 + 14;
    ctx.fillStyle = 'rgba(210,160,90,0.75)';
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + (k / 8) * Math.PI;
      ctx.save();
      ctx.translate(cx, cy + 30);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -55, 14, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#d4a64a';
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 22, 0, Math.PI * 2);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + s * 230, cy + 10);
      ctx.scale(s, 1);
      ctx.fillStyle = 'rgba(205,155,90,0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 95, 55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-80, -30, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 20;
      ctx.strokeStyle = 'rgba(205,155,90,0.8)';
      ctx.beginPath();
      ctx.moveTo(-110, -20);
      ctx.quadraticCurveTo(-150, 30, -120, 75);
      ctx.stroke();
      for (const lx of [-50, 50]) ctx.fillRect(lx - 14, 30, 28, 60);
      ctx.restore();
    }
    for (let x = 30; x < w - 20; x += 34) {
      ctx.fillStyle = 'rgba(215,165,95,0.6)';
      ctx.beginPath();
      ctx.arc(x, 28, 7, 0, Math.PI * 2);
      ctx.arc(x, h - 28, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: false });

/** Leaf with midrib on transparent background; banana when wide, mango when narrow. */
function leafPaint(base: string, edge: string, widthFrac: number, tears: boolean, seed: number): Paint {
  return (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const r = rng(seed);
    const half = (w / 2) * widthFrac;
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, edge);
    grad.addColorStop(0.5, base);
    grad.addColorStop(1, edge);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.bezierCurveTo(w / 2 + half * 1.25, h * 0.18, w / 2 + half, h * 0.8, w / 2, h);
    ctx.bezierCurveTo(w / 2 - half, h * 0.8, w / 2 - half * 1.25, h * 0.18, w / 2, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,220,0.25)';
    ctx.lineWidth = 1;
    for (let y = h * 0.04; y < h; y += tears ? 7 : 10) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.lineTo(w / 2 + half, y + half * 0.5);
      ctx.moveTo(w / 2, y);
      ctx.lineTo(w / 2 - half, y + half * 0.5);
      ctx.stroke();
    }
    if (tears) {
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 9; i++) {
        const y = h * (0.15 + r() * 0.75);
        const side = r() > 0.5 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(w / 2 + side * half * 1.3, y);
        ctx.lineTo(w / 2 + side * half * (0.2 + r() * 0.4), y + 4);
        ctx.lineTo(w / 2 + side * half * 1.3, y + 9);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.strokeStyle = 'rgba(220,230,170,0.9)';
    ctx.lineWidth = tears ? w * 0.035 : w * 0.05;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
  };
}
/** A cut banana-leaf serving leaf: midrib along the far edge, tip on the diner's left. */
export const servingLeafTex = () =>
  canvasTexture('serving-leaf', 512, 320, (ctx, w, h) => {
    const r = rng(311);
    ctx.clearRect(0, 0, w, h);
    const top = h * 0.1, bot = h * 0.97;
    ctx.beginPath();
    ctx.moveTo(4, top + 6);
    ctx.bezierCurveTo(w * 0.12, top - 4, w * 0.6, top - 2, w - 2, top);
    ctx.lineTo(w - 4, bot - 8);
    ctx.bezierCurveTo(w * 0.7, bot + 2, w * 0.3, bot, w * 0.16, bot - 20);
    ctx.bezierCurveTo(w * 0.07, bot - 60, w * 0.02, h * 0.45, 4, top + 6);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, '#33641c');
    g.addColorStop(0.35, '#4c8428');
    g.addColorStop(1, '#3d7120');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Fine parallel veins running from the midrib to the edge.
    for (let x = -h; x < w + h; x += 3 + r() * 2) {
      ctx.strokeStyle = `rgba(${r() > 0.5 ? '230,245,190' : '30,60,15'},${0.08 + r() * 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + h * 0.35, bot);
      ctx.stroke();
    }
    // Gloss and a few bruised patches.
    for (let i = 0; i < 6; i++) {
      const rg = ctx.createRadialGradient(r() * w, top + r() * (bot - top), 2, r() * w, top + r() * (bot - top), 40 + r() * 60);
      rg.addColorStop(0, i % 2 ? 'rgba(200,230,140,0.25)' : 'rgba(40,70,20,0.2)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(214,228,160,0.95)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(0, top + 4);
    ctx.bezierCurveTo(w * 0.15, top - 2, w * 0.6, top, w, top + 2);
    ctx.stroke();
  }, { repeat: false });

/** Woven cane: honey strands with the open octagonal holes of a Chettinad easy chair. */
export const caneTex = () =>
  canvasTexture('cane', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d9b77a';
    ctx.fillRect(0, 0, w, h);
    const cell = 16;
    for (let y = 0; y < h; y += cell)
      for (let x = 0; x < w; x += cell) {
        ctx.fillStyle = '#3a2614';
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,80,30,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cell, y + cell);
        ctx.moveTo(x + cell, y);
        ctx.lineTo(x, y + cell);
        ctx.stroke();
      }
  });

export const bananaLeafTex = () => canvasTexture('banana', 256, 1024, leafPaint('#5f9a2e', '#3f7420', 0.95, true, 71), { repeat: false });
export const mangoLeafTex = () => canvasTexture('mango', 64, 256, leafPaint('#2f6a1e', '#1e4a12', 0.8, false, 72), { repeat: false });

export const frondTex = () =>
  canvasTexture('frond', 256, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#6a7a30';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    for (let y = 30; y < h - 10; y += 14) {
      const len = (w / 2) * Math.sin((y / h) * Math.PI) * 0.95;
      for (const s of [-1, 1]) {
        ctx.strokeStyle = y % 28 ? '#3f6a22' : '#4f7a2a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(w / 2, y);
        ctx.quadraticCurveTo(w / 2 + s * len * 0.6, y + 10, w / 2 + s * len, y + 40);
        ctx.stroke();
      }
    }
  }, { repeat: false });

export const bananaTrunkTex = () =>
  canvasTexture('bananaTrunk', 256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#9aa858');
    g.addColorStop(0.5, '#c8d07a');
    g.addColorStop(1, '#8a9a48');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = rng(81);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = r() > 0.5 ? 'rgba(90,70,30,0.35)' : 'rgba(240,240,190,0.3)';
      ctx.lineWidth = 1 + r() * 3;
      const x = r() * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (r() - 0.5) * 10, h);
      ctx.stroke();
    }
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = 'rgba(110,70,30,0.35)';
      ctx.fillRect(r() * w, r() * h, 3 + r() * 10, 20 + r() * 50);
    }
  });

/** Brass plate with engraved text: room plaques and museum labels. */
export function textPlate(key: string, w: number, h: number, lines: { text: string; font: string; color?: string; y: number }[], bg: 'brass' | 'ivory' | 'teak' = 'brass') {
  return canvasTexture(key, w, h, (ctx) => {
    if (bg === 'brass') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#e9cf86');
      g.addColorStop(0.5, '#c9a24a');
      g.addColorStop(1, '#8a6420');
      ctx.fillStyle = g;
    } else if (bg === 'ivory') ctx.fillStyle = '#f4ecdc';
    else ctx.fillStyle = '#2a1710';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = bg === 'teak' ? 'rgba(201,162,74,0.8)' : 'rgba(90,50,10,0.55)';
    ctx.lineWidth = Math.max(2, h / 60);
    ctx.strokeRect(h / 20, h / 20, w - h / 10, h - h / 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of lines) {
      ctx.font = l.font;
      ctx.fillStyle = l.color ?? (bg === 'teak' ? '#e3c77d' : '#3a200c');
      let text = l.text;
      while (ctx.measureText(text).width > w * 0.9 && text.length > 4) text = text.slice(0, -2) + '…';
      ctx.fillText(text, w / 2, l.y);
    }
  }, { repeat: false });
}

/**
 * Derives a tangent-space normal map from a colour texture's luminance (Sobel filter), so
 * painted grout, grain and carving catch the light as relief.
 */
export function normalFrom(src: THREE.CanvasTexture, key: string, strength = 2, invert = false) {
  const hit = cache.get(`n:${key}`);
  if (hit) return hit;
  const img = src.image as HTMLCanvasElement;
  const w = img.width, h = img.height;
  const data = img.getContext('2d')!.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    lum[i] = ((data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) / 255) * a;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const out = ctx.createImageData(w, h);
  const at = (x: number, y: number) => lum[((y + h) % h) * w + ((x + w) % w)];
  const s = invert ? -strength : strength;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) * s;
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) * s;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = src.wrapS;
  t.wrapT = src.wrapT;
  t.repeat.copy(src.repeat);
  t.anisotropy = 4;
  cache.set(`n:${key}`, t);
  return t;
}

/** Plain-woven cotton, near-white so vertex colours dye it. */
export const clothTex = () =>
  canvasTexture('cloth', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(0, 0, w, h);
    const r = rng(611);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(90,80,60,${0.05 + r() * 0.06})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 2) {
      ctx.fillStyle = `rgba(90,80,60,${0.04 + r() * 0.05})`;
      ctx.fillRect(x, 0, 1, h);
    }
    speckle(ctx, w, h, 160, ['#d8d2c4', '#ffffff'], 1.2, 0.5, 612);
  });
