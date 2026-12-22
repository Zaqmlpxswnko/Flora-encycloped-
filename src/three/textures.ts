import * as THREE from 'three';
import { PlantMorphology } from '../data/types';
import { mulberry32, rgba } from './rng';

export interface BotanicalTextureSet {
  leafMap: THREE.CanvasTexture;
  leafBump: THREE.CanvasTexture;
  leafAlpha?: THREE.CanvasTexture;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createLeafTextureSet(
  morph: PlantMorphology,
  maxAnisotropy: number,
  includeFenestrations = false,
): BotanicalTextureSet {
  const size = 512;
  const rand = mulberry32(morph.seed * 31 + 7);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich saturated organic base gradient (no harsh white blowout)
  const baseGrad = ctx.createLinearGradient(0, size, 0, 0);
  if (morph.type === 'pitcher' && morph.pattern === 'spotted') {
    baseGrad.addColorStop(0, morph.primaryColor);
    baseGrad.addColorStop(0.55, morph.primaryColor);
    baseGrad.addColorStop(0.92, rgba(morph.secondaryColor, 0.55));
    baseGrad.addColorStop(1, morph.secondaryColor);
  } else {
    baseGrad.addColorStop(0, morph.primaryColor);
    baseGrad.addColorStop(0.75, morph.primaryColor);
    baseGrad.addColorStop(1, rgba(morph.secondaryColor, 0.16));
  }
  ctx.fillStyle = morph.primaryColor;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Smooth layered botanical mottling
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 72;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tint = rand() > 0.55 ? '#ffffff' : '#000000';
    g.addColorStop(0, rgba(tint, rand() > 0.55 ? 0.035 : 0.065));
    g.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft bump foundation
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Pattern variations
  if (morph.pattern === 'variegated') {
    for (let i = 0; i < 24; i++) {
      const side = rand() > 0.4 ? 1 : -1;
      const cx = size * 0.5 + side * (36 + rand() * 160);
      const cy = rand() * size;
      const rx = 32 + rand() * 96;
      const ry = 18 + rand() * 64;
      const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, rgba(morph.secondaryColor, 0.72));
      g.addColorStop(0.75, rgba(morph.secondaryColor, 0.42));
      g.addColorStop(1, rgba(morph.secondaryColor, 0));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rand() - 0.5) * 0.9);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (morph.pattern === 'spotted') {
    // Organic feathered marbled blotches (replaces flat polka-dots)
    for (let i = 0; i < 140; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 8 + rand() * 34;
      const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      const alpha = 0.25 + rand() * 0.42;
      g.addColorStop(0, rgba(morph.secondaryColor, alpha));
      g.addColorStop(0.55, rgba(morph.secondaryColor, alpha * 0.55));
      g.addColorStop(1, rgba(morph.secondaryColor, 0));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rand() * Math.PI);
      ctx.scale(0.6 + rand() * 0.7, 1.0 + rand() * 0.9);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bg = bCtx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.65);
      bg.addColorStop(0, 'rgba(180,180,180,0.4)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (morph.pattern === 'striped') {
    for (let i = 0; i < 18; i++) {
      const x = (i / 17) * size;
      ctx.strokeStyle = rgba(morph.secondaryColor, i % 2 === 0 ? 0.52 : 0.18);
      ctx.lineWidth = i % 2 === 0 ? 10 : 4;
      ctx.beginPath();
      ctx.moveTo(x + (rand() - 0.5) * 14, size);
      ctx.quadraticCurveTo(
        size * 0.5 + (x - size * 0.5) * 0.72,
        size * 0.45,
        size * 0.5 + (x - size * 0.5) * 0.16,
        0,
      );
      ctx.stroke();
    }
  }

  // Soft velvet epidermal micro-sheen
  if (morph.pattern === 'velvet') {
    for (let i = 0; i < 3200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rgba('#ffffff', rand() * 0.035);
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Organic midrib and curved lateral veins (suppressed slightly on spotted pitchers)
  const isPitcherSpotted = morph.type === 'pitcher' && morph.pattern === 'spotted';
  const veinColor =
    morph.pattern === 'veined' || morph.pattern === 'velvet'
      ? rgba(morph.secondaryColor, isPitcherSpotted ? 0.35 : 0.8)
      : rgba(morph.accentColor, isPitcherSpotted ? 0.2 : 0.36);

  if (!isPitcherSpotted) {
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = morph.pattern === 'veined' ? 8 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.lineTo(size * 0.5, size * 0.04);
    ctx.stroke();

    bCtx.strokeStyle = '#c8c8c8';
    bCtx.lineWidth = 8;
    bCtx.beginPath();
    bCtx.moveTo(size * 0.5, size);
    bCtx.lineTo(size * 0.5, size * 0.04);
    bCtx.stroke();

    const veinPairs = 8;
    for (let i = 1; i <= veinPairs; i++) {
      const t = i / (veinPairs + 1);
      const yStart = size * (1 - t * 0.88);
      const span = size * (0.45 - Math.abs(t - 0.45) * 0.28);
      const lift = size * (0.1 + (1 - t) * 0.05);

      for (const dir of [-1, 1]) {
        ctx.strokeStyle = veinColor;
        ctx.lineWidth = morph.pattern === 'veined' ? 5.2 - t * 2.2 : 2.8 - t * 1.0;
        ctx.beginPath();
        ctx.moveTo(size * 0.5, yStart);
        ctx.quadraticCurveTo(
          size * 0.5 + dir * span * 0.55,
          yStart - lift * 0.35,
          size * 0.5 + dir * span,
          yStart - lift,
        );
        ctx.stroke();

        bCtx.strokeStyle = '#b4b4b4';
        bCtx.lineWidth = 4;
        bCtx.beginPath();
        bCtx.moveTo(size * 0.5, yStart);
        bCtx.quadraticCurveTo(
          size * 0.5 + dir * span * 0.55,
          yStart - lift * 0.35,
          size * 0.5 + dir * span,
          yStart - lift,
        );
        bCtx.stroke();
      }
    }
  } else {
    // Subtle vertical vascular striations typical of Nepenthes urns
    for (let i = 0; i < 24; i++) {
      const x = (i / 23) * size;
      ctx.strokeStyle = rgba(morph.secondaryColor, 0.16);
      ctx.lineWidth = 2 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(x, size);
      ctx.bezierCurveTo(x + (rand() - 0.5) * 18, size * 0.65, x + (rand() - 0.5) * 18, size * 0.35, x, 0);
      ctx.stroke();
    }
  }

  let leafAlpha: THREE.CanvasTexture | undefined;
  if (includeFenestrations && morph.fenestrations && morph.fenestrations > 0) {
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = size;
    alphaCanvas.height = size;
    const aCtx = alphaCanvas.getContext('2d')!;
    aCtx.fillStyle = '#ffffff';
    aCtx.fillRect(0, 0, size, size);

    const holes = Math.min(7, morph.fenestrations);
    aCtx.fillStyle = '#000000';
    for (let i = 0; i < holes; i++) {
      const y = size * (0.22 + (i / holes) * 0.58);
      for (const dir of [-1, 1]) {
        const cx = size * 0.5 + dir * (88 + (i % 2) * 24 + rand() * 22);
        const rx = 38 + rand() * 24;
        const ry = 18 + rand() * 14;
        aCtx.save();
        aCtx.translate(cx, y);
        aCtx.rotate(dir * -0.35);
        aCtx.beginPath();
        aCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        aCtx.fill();
        aCtx.restore();

        ctx.save();
        ctx.translate(cx, y);
        ctx.rotate(dir * -0.35);
        ctx.strokeStyle = rgba('#0d1f14', 0.55);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + 2, ry + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    leafAlpha = configureTexture(alphaCanvas, false, maxAnisotropy);
  }

  return {
    leafMap: configureTexture(colorCanvas, true, maxAnisotropy),
    leafBump: configureTexture(bumpCanvas, false, maxAnisotropy),
    leafAlpha,
  };
}

export function createBarkTexture(
  baseHex: string,
  crackHex: string,
  seed: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const rand = mulberry32(seed * 97 + 13);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, size, size);

  // Organic layered vertical bark fibers and weathered plates (zero hard cartoon outlines)
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 6 + rand() * 20;
    const h = 45 + rand() * 140;
    const isDark = rand() > 0.42;

    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, rgba(crackHex, 0));
    g.addColorStop(0.5, isDark ? rgba(crackHex, 0.24 + rand() * 0.22) : rgba('#ffffff', 0.08));
    g.addColorStop(1, rgba(crackHex, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    const bg = bCtx.createLinearGradient(x, y, x + w, y);
    bg.addColorStop(0, 'rgba(128,128,128,0)');
    bg.addColorStop(0.5, isDark ? 'rgba(60,60,60,0.45)' : 'rgba(205,205,205,0.4)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle tapered longitudinal fissures
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y0 = rand() * size * 0.6;
    const len = 80 + rand() * 180;
    ctx.strokeStyle = rgba(crackHex, 0.34);
    ctx.lineWidth = 1.5 + rand() * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 28,
      y0 + len * 0.35,
      x + (rand() - 0.5) * 28,
      y0 + len * 0.68,
      x + (rand() - 0.5) * 16,
      y0 + len,
    );
    ctx.stroke();

    bCtx.strokeStyle = '#363636';
    bCtx.lineWidth = 3 + rand() * 3;
    bCtx.lineCap = 'round';
    bCtx.beginPath();
    bCtx.moveTo(x, y0);
    bCtx.bezierCurveTo(
      x + (rand() - 0.5) * 28,
      y0 + len * 0.35,
      x + (rand() - 0.5) * 28,
      y0 + len * 0.68,
      x + (rand() - 0.5) * 16,
      y0 + len,
    );
    bCtx.stroke();
  }

  return {
    map: configureTexture(c, true, maxAnisotropy, true),
    bump: configureTexture(b, false, maxAnisotropy, true),
  };
}

export function createStoneTexture(
  baseHex: string,
  grainHex: string,
  seed: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const rand = mulberry32(seed * 17 + 3);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy mineral mottling (eliminates pixelated square artifacts)
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 68;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = rand() > 0.48 ? grainHex : '#ffffff';
    g.addColorStop(0, rgba(col, rand() > 0.48 ? 0.08 : 0.05));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bCtx.createRadialGradient(x, y, 0, x, y, r * 0.7);
    bg.addColorStop(0, rand() > 0.5 ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine tactile mineral speckle
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.4;
    ctx.fillStyle = rgba(rand() > 0.5 ? grainHex : '#ffffff', 0.06 + rand() * 0.06);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle horizontal travertine banding
  for (let i = 0; i < 22; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rgba(grainHex, 0.065);
    ctx.lineWidth = 3 + rand() * 10;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + (rand() - 0.5) * 16, size * 0.66, y + (rand() - 0.5) * 16, size, y);
    ctx.stroke();
  }

  return {
    map: configureTexture(c, true, maxAnisotropy, true),
    bump: configureTexture(b, false, maxAnisotropy, true),
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(30, 34, 28, 0.46)');
  g.addColorStop(0.55, 'rgba(30, 34, 28, 0.16)');
  g.addColorStop(1, 'rgba(30, 34, 28, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWaterLilyTexture(
  padColor: string,
  rimColor: string,
  veinColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.5);
  grad.addColorStop(0, padColor);
  grad.addColorStop(0.84, padColor);
  grad.addColorStop(1, rimColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = rgba(veinColor, 0.42);
  ctx.lineWidth = 3;
  const spokes = 24;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * size * 0.48, cy + Math.sin(a) * size * 0.48);
    ctx.stroke();
  }

  for (let r = 48; r < size * 0.46; r += 46) {
    ctx.strokeStyle = rgba(veinColor, 0.25);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return configureTexture(canvas, true, maxAnisotropy);
}
