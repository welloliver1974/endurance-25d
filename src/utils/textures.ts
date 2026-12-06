import * as THREE from 'three';
import { mulberry32 } from '@/game/random';

export interface SkyTexture {
  texture: THREE.CanvasTexture;
  draw(stops: Array<{ offset: number; color: string }>): void;
  dispose(): void;
}

export function createSkyTexture(): SkyTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const draw = (stops: Array<{ offset: number; color: string }>) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    for (const stop of stops) gradient.addColorStop(Math.max(0, Math.min(1, stop.offset)), stop.color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2, 256);
    texture.needsUpdate = true;
  };

  return {
    texture,
    draw,
    dispose: () => texture.dispose(),
  };
}

export function createGlowTexture(inner = '#FFF6DC', outer = 'rgba(255,196,107,0)'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.35, inner);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSoftRadial(color = 'rgba(0,0,0,0.55)'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCloudTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  const puffs: Array<[number, number, number]> = [
    [128, 150, 52],
    [88, 162, 38],
    [170, 160, 42],
    [112, 128, 38],
    [152, 132, 34],
  ];
  for (const [x, y, r] of puffs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Distant city skyline silhouette with lit windows (Dia 4). */
export function createSkylineTexture(rand: () => number): THREE.CanvasTexture {
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  ctx.clearRect(0, 0, w, h);

  let x = 0;
  while (x < w) {
    const bw = 40 + rand() * 90;
    const bh = 90 + rand() * 300;
    const top = h - bh;
    ctx.fillStyle = '#0D1424';
    ctx.fillRect(x, top, bw - 4, bh);
    // roof detail
    if (rand() < 0.35) {
      ctx.fillStyle = '#0A101C';
      ctx.fillRect(x + bw * 0.3, top - 16 - rand() * 20, 6, 20);
    }
    // windows
    for (let wy = top + 16; wy < h - 12; wy += 18) {
      for (let wx = x + 10; wx < x + bw - 14; wx += 14) {
        if (rand() < 0.34) {
          ctx.fillStyle = rand() < 0.8 ? 'rgba(255,196,107,0.85)' : 'rgba(255,225,176,0.9)';
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    x += bw;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

export function disposeTexture(texture: THREE.Texture | null | undefined): void {
  texture?.dispose();
}

/* ---------------------------------------------------------- track / coast */

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return { canvas, ctx };
}

function finishTexture(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

/** Light, tileable asphalt grain. Multiplied by the day's road colour. */
export function createAsphaltTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#E9EBEF';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(101);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const shade = rand();
    ctx.fillStyle =
      shade < 0.45
        ? `rgba(120,128,140,${0.06 + rand() * 0.12})`
        : `rgba(255,255,255,${0.05 + rand() * 0.16})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
  }
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = `rgba(110,118,130,${0.04 + rand() * 0.05})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const y = rand() * 256;
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (rand() - 0.5) * 8);
    ctx.stroke();
  }
  return finishTexture(canvas);
}

/** Soft ground noise for grass and snow stages. */
export function createGroundTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#F3F5EC';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(202);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const light = rand() < 0.5;
    ctx.fillStyle = light
      ? `rgba(255,255,255,${0.06 + rand() * 0.14})`
      : `rgba(150,165,140,${0.05 + rand() * 0.12})`;
    ctx.fillRect(x, y, 1 + rand() * 3, 1 + rand() * 2);
  }
  return finishTexture(canvas);
}

/** Warm sand grain for the Costa Azul beach. */
export function createSandTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#F6F0DE';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(303);
  for (let i = 0; i < 2200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle =
      rand() < 0.5
        ? `rgba(210,190,150,${0.08 + rand() * 0.12})`
        : `rgba(255,255,255,${0.06 + rand() * 0.14})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
  }
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = `rgba(214,196,158,${0.1 + rand() * 0.1})`;
    ctx.lineWidth = 2 + rand() * 3;
    ctx.beginPath();
    const y = rand() * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(70, y + 8, 170, y - 8, 256, y);
    ctx.stroke();
  }
  return finishTexture(canvas);
}

/** Stylised, tileable ocean with soft wave bands and whitecaps. */
export function createWaterTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, '#2F8FAE');
  base.addColorStop(0.5, '#2A82A1');
  base.addColorStop(1, '#2F8FAE');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const rand = mulberry32(404);
  for (let i = 0; i < 34; i++) {
    const y0 = (i / 34) * 512;
    const amp = 2 + rand() * 5;
    const phase = rand() * Math.PI * 2;
    const speed = 2 + Math.floor(rand() * 4);
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = y0 + Math.sin((x / 512) * Math.PI * 2 * speed + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(190,240,255,0.18)' : 'rgba(10,54,74,0.13)';
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.stroke();
  }

  for (let i = 0; i < 110; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 6 + rand() * 22;
    ctx.strokeStyle = `rgba(255,255,255,${0.12 + rand() * 0.28})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 2, x + w, y);
    ctx.stroke();
  }
  return finishTexture(canvas);
}

/** White, transparent foam strip used at the shoreline. */
export function createFoamTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const rand = mulberry32(505);
  for (let i = 0; i < 70; i++) {
    const x = rand() * 256;
    const y = 30 + rand() * 70;
    const r = 2 + rand() * 10;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.5 + rand() * 0.4})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + rand() * 0.35})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const y = 30 + rand() * 70;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(70, y + 5, 170, y - 5, 256, y);
    ctx.stroke();
  }
  return finishTexture(canvas);
}

export function createCheckerTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  const squares = 8;
  const size = 128 / squares;
  for (let y = 0; y < squares; y++) {
    for (let x = 0; x < squares; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#F7F8FA' : '#15181D';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  return finishTexture(canvas, false);
}

/** Start/finish gantry banner. */
export function createGantryTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 256);
  ctx.fillStyle = '#0B1320';
  ctx.fillRect(0, 0, 1024, 256);

  const square = 32;
  for (let x = 0; x < 1024; x += square) {
    for (const y of [0, 224]) {
      const on = (x / square + y / square) % 2 === 0;
      ctx.fillStyle = on ? '#F4F6F8' : '#141A22';
      ctx.fillRect(x, y, square, square);
    }
  }
  ctx.fillStyle = '#FFC21A';
  ctx.fillRect(0, 32, 1024, 6);
  ctx.fillRect(0, 218, 1024, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 96px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('ENDURANCE 25D', 512, 116);
  ctx.fillStyle = '#FFC21A';
  ctx.font = '700 38px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('COSTA AZUL  ·  LARGADA', 512, 182);

  return finishTexture(canvas, false);
}

export type SignKind = 'coast' | 'curve' | 'speed' | 'endurance';

/** Roadside sign faces, all procedural. */
export function createSignTexture(kind: SignKind): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  const rounded = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (kind === 'coast') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0F6F8F');
    g.addColorStop(1, '#0A4E68');
    ctx.fillStyle = g;
    rounded(6, 6, 500, 244, 22);
    ctx.fill();
    ctx.strokeStyle = '#F4F8FA';
    ctx.lineWidth = 6;
    rounded(20, 20, 472, 216, 14);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 76px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('COSTA AZUL', 256, 104);
    ctx.fillStyle = '#BFEAF4';
    ctx.font = '600 34px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('PRAIA  ·  2 km', 256, 176);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(150, 208);
    ctx.quadraticCurveTo(180, 190, 210, 208);
    ctx.quadraticCurveTo(240, 226, 270, 208);
    ctx.quadraticCurveTo(300, 190, 330, 208);
    ctx.stroke();
  } else if (kind === 'curve') {
    ctx.fillStyle = '#F2C41C';
    rounded(6, 6, 500, 244, 18);
    ctx.fill();
    ctx.strokeStyle = '#171A1F';
    ctx.lineWidth = 10;
    rounded(18, 18, 476, 220, 12);
    ctx.stroke();
    ctx.strokeStyle = '#171A1F';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(180, 196);
    ctx.quadraticCurveTo(170, 120, 256, 120);
    ctx.quadraticCurveTo(342, 120, 332, 72);
    ctx.stroke();
    ctx.fillStyle = '#171A1F';
    ctx.beginPath();
    ctx.moveTo(332, 54);
    ctx.lineTo(364, 84);
    ctx.lineTo(300, 90);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#171A1F';
    ctx.font = '800 40px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('CURVA', 256, 222);
  } else if (kind === 'speed') {
    ctx.fillStyle = '#F6F7F9';
    rounded(6, 6, 500, 244, 18);
    ctx.fill();
    ctx.strokeStyle = '#C8281E';
    ctx.lineWidth = 18;
    rounded(18, 18, 476, 220, 12);
    ctx.stroke();
    ctx.fillStyle = '#171A1F';
    ctx.font = '900 120px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('200', 256, 120);
    ctx.font = '700 36px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('km/h', 256, 205);
  } else {
    ctx.fillStyle = '#101722';
    rounded(6, 6, 500, 244, 18);
    ctx.fill();
    ctx.strokeStyle = '#FFC21A';
    ctx.lineWidth = 8;
    rounded(18, 18, 476, 220, 12);
    ctx.stroke();
    ctx.fillStyle = '#FFC21A';
    ctx.font = '900 58px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('ENDURANCE', 256, 100);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 60px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('25D', 256, 176);
  }

  return finishTexture(canvas, false);
}

/** White triangular sail with a transparent background, for coastal boats. */
export function createSailTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 256);
  ctx.clearRect(0, 0, 128, 256);
  ctx.beginPath();
  ctx.moveTo(18, 232);
  ctx.quadraticCurveTo(20, 70, 110, 24);
  ctx.quadraticCurveTo(112, 130, 104, 232);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 0, 0, 256);
  fill.addColorStop(0, '#FFFFFF');
  fill.addColorStop(0.7, '#F1F5F7');
  fill.addColorStop(1, '#DCE4E8');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,155,165,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150,165,175,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(62, 220);
  ctx.lineTo(108, 30);
  ctx.stroke();
  return finishTexture(canvas, false);
}

/** Vertical sun glitter used over the water. */
export function createSunPathTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 256);
  ctx.clearRect(0, 0, 64, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,250,230,0)');
  g.addColorStop(0.25, 'rgba(255,244,205,0.65)');
  g.addColorStop(0.65, 'rgba(255,224,150,0.35)');
  g.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = g;
  ctx.fillRect(16, 0, 32, 256);
  const rand = mulberry32(606);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,248,224,${0.2 + rand() * 0.5})`;
    ctx.fillRect(8 + rand() * 48, rand() * 256, 2 + rand() * 8, 1 + rand() * 2);
  }
  return finishTexture(canvas, false);
}

