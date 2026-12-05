import * as THREE from 'three';
import { MaterialSettings, ProceduralTextureType } from '../types';

export interface GeneratedTextureSet {
  map: THREE.Texture | null;
  bumpMap: THREE.Texture | null;
}

const textureCache = new Map<string, GeneratedTextureSet>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function configureTex(
  tex: THREE.Texture,
  repeat: number,
  rotationDeg: number,
  isColor: boolean
) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.center.set(0.5, 0.5);
  tex.rotation = (rotationDeg * Math.PI) / 180;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
}

/**
 * Generate procedural Albedo + Bump CanvasTextures for any MaterialSettings.
 */
export function getMaterialTextures(mat: MaterialSettings): GeneratedTextureSet {
  const repeat = mat.textureRepeat ?? 3;
  const rotation = mat.textureRotation ?? 0;

  // Custom uploaded image texture takes priority
  if (mat.customTextureUrl) {
    const key = `custom__${mat.customTextureUrl}__${repeat}__${rotation}`;
    const cached = textureCache.get(key);
    if (cached) return cached;

    const loader = new THREE.TextureLoader();
    const map = loader.load(mat.customTextureUrl);
    configureTex(map, repeat, rotation, true);
    const set: GeneratedTextureSet = { map, bumpMap: map };
    textureCache.set(key, set);
    return set;
  }

  const type: ProceduralTextureType = mat.textureType ?? 'none';
  if (type === 'none') {
    return { map: null, bumpMap: null };
  }

  const primary = mat.color || '#7c8ba1';
  const secondary = mat.textureSecondaryColor || '#263042';
  const key = `${type}__${primary}__${secondary}__${repeat}__${rotation}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const [r1, g1, b1] = hexToRgb(primary);
  const [r2, g2, b2] = hexToRgb(secondary);

  if (type === 'checker') {
    const cells = 8;
    const step = size / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const even = (x + y) % 2 === 0;
        cCtx.fillStyle = even ? primary : secondary;
        cCtx.fillRect(x * step, y * step, step, step);
        bCtx.fillStyle = even ? '#d8d8d8' : '#707070';
        bCtx.fillRect(x * step, y * step, step, step);
      }
    }
  } else if (type === 'brick') {
    cCtx.fillStyle = secondary;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);

    const rows = 4;
    const cols = 2;
    const rh = size / rows;
    const cw = size / cols;
    const mortar = 5;
    for (let row = 0; row < rows; row++) {
      const offset = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const jitter = (hash2D(col + row * 7, row) - 0.5) * 24;
        const rr = Math.max(0, Math.min(255, Math.round(r1 + jitter)));
        const gg = Math.max(0, Math.min(255, Math.round(g1 + jitter * 0.7)));
        const bb = Math.max(0, Math.min(255, Math.round(b1 + jitter * 0.5)));
        cCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
        cCtx.fillRect(col * cw + offset + mortar, row * rh + mortar, cw - mortar * 2, rh - mortar * 2);
        bCtx.fillStyle = '#e6e6e6';
        bCtx.fillRect(col * cw + offset + mortar, row * rh + mortar, cw - mortar * 2, rh - mortar * 2);
      }
    }
  } else if (type === 'wood') {
    const imgC = cCtx.createImageData(size, size);
    const imgB = bCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const ring = Math.sin((u * 14 + Math.sin(v * Math.PI * 2) * 0.7) * Math.PI * 2) * 0.5 + 0.5;
        const grain = hash2D(x * 0.5, y * 0.08) * 0.16;
        const t = Math.max(0, Math.min(1, ring * 0.85 + grain));
        const idx = (y * size + x) * 4;
        imgC.data[idx] = r1 * (1 - t) + r2 * t;
        imgC.data[idx + 1] = g1 * (1 - t) + g2 * t;
        imgC.data[idx + 2] = b1 * (1 - t) + b2 * t;
        imgC.data[idx + 3] = 255;
        const bv = Math.round(t * 255);
        imgB.data[idx] = bv;
        imgB.data[idx + 1] = bv;
        imgB.data[idx + 2] = bv;
        imgB.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  } else if (type === 'marble') {
    const imgC = cCtx.createImageData(size, size);
    const imgB = bCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        const turb =
          Math.sin(u * 2 + Math.cos(v * 3)) * 0.5 +
          Math.sin(u * 5 - v * 4) * 0.25 +
          Math.cos(u * 9 + v * 7) * 0.125;
        const vein = Math.pow(Math.abs(Math.sin(u * 2 + v * 2 + turb * 3.2)), 0.45);
        const idx = (y * size + x) * 4;
        imgC.data[idx] = r2 * (1 - vein) + r1 * vein;
        imgC.data[idx + 1] = g2 * (1 - vein) + g1 * vein;
        imgC.data[idx + 2] = b2 * (1 - vein) + b1 * vein;
        imgC.data[idx + 3] = 255;
        const bv = Math.round(vein * 255);
        imgB.data[idx] = bv;
        imgB.data[idx + 1] = bv;
        imgB.data[idx + 2] = bv;
        imgB.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  } else if (type === 'metal') {
    const imgC = cCtx.createImageData(size, size);
    const imgB = bCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const streak = hash2D(0, y) * 0.22;
      for (let x = 0; x < size; x++) {
        const fine = hash2D(x * 0.15, y) * 0.12;
        const t = Math.min(1, streak + fine);
        const idx = (y * size + x) * 4;
        imgC.data[idx] = r1 * (1 - t) + r2 * t;
        imgC.data[idx + 1] = g1 * (1 - t) + g2 * t;
        imgC.data[idx + 2] = b1 * (1 - t) + b2 * t;
        imgC.data[idx + 3] = 255;
        const bv = Math.round((0.5 + (t - 0.15) * 1.4) * 255);
        imgB.data[idx] = bv;
        imgB.data[idx + 1] = bv;
        imgB.data[idx + 2] = bv;
        imgB.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  } else if (type === 'carbon') {
    const cell = 16;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const alt = ((x / cell) + (y / cell)) % 2 === 0;
        const grad = cCtx.createLinearGradient(x, y, x + cell, y + cell);
        grad.addColorStop(0, alt ? primary : secondary);
        grad.addColorStop(1, alt ? secondary : primary);
        cCtx.fillStyle = grad;
        cCtx.fillRect(x, y, cell, cell);
        bCtx.fillStyle = alt ? '#d0d0d0' : '#656565';
        bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  } else if (type === 'hex') {
    cCtx.fillStyle = secondary;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, 0, size, size);
    const r = 20;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    const drawHex = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rad: number, fill: string) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    for (let row = -1; row < size / dy + 2; row++) {
      for (let col = -1; col < size / dx + 2; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        drawHex(cCtx, cx, cy, r - 2.5, primary);
        drawHex(bCtx, cx, cy, r - 2.5, '#e8e8e8');
      }
    }
  } else if (type === 'fabric') {
    cCtx.fillStyle = secondary;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const horiz = ((x / step) + (y / step)) % 2 === 0;
        cCtx.fillStyle = primary;
        bCtx.fillStyle = '#d8d8d8';
        if (horiz) {
          cCtx.fillRect(x, y + 1, step, step - 3);
          bCtx.fillRect(x, y + 1, step, step - 3);
        } else {
          cCtx.fillRect(x + 1, y, step - 3, step);
          bCtx.fillRect(x + 1, y, step - 3, step);
        }
      }
    }
  } else {
    // Organic concrete / noise
    const imgC = cCtx.createImageData(size, size);
    const imgB = bCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n1 = hash2D(Math.floor(x / 4), Math.floor(y / 4));
        const n2 = hash2D(x, y);
        const t = n1 * 0.65 + n2 * 0.35;
        const idx = (y * size + x) * 4;
        imgC.data[idx] = r1 * (1 - t) + r2 * t;
        imgC.data[idx + 1] = g1 * (1 - t) + g2 * t;
        imgC.data[idx + 2] = b1 * (1 - t) + b2 * t;
        imgC.data[idx + 3] = 255;
        const bv = Math.round(t * 255);
        imgB.data[idx] = bv;
        imgB.data[idx + 1] = bv;
        imgB.data[idx + 2] = bv;
        imgB.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  configureTex(map, repeat, rotation, true);
  configureTex(bumpMap, repeat, rotation, false);

  const set: GeneratedTextureSet = { map, bumpMap };
  textureCache.set(key, set);
  return set;
}
