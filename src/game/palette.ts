import type { Biome } from './biomes';

type Stop = { light: number; color: string };

const HEX = (hex: string): [number, number, number] => {
  const value = hex.replace('#', '');
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
};

const toHex = (rgb: [number, number, number]): string =>
  `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;

function sample(stops: Stop[], light: number): string {
  const l = Math.max(0, Math.min(2, light));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (l >= a.light && l <= b.light) {
      const t = (l - a.light) / Math.max(0.0001, b.light - a.light);
      const ca = HEX(a.color);
      const cb = HEX(b.color);
      return toHex([
        ca[0] + (cb[0] - ca[0]) * t,
        ca[1] + (cb[1] - ca[1]) * t,
        ca[2] + (cb[2] - ca[2]) * t,
      ]);
    }
  }
  return stops[stops.length - 1].color;
}

const STOPS = {
  skyTop: [
    { light: 0, color: '#3AA0FF' },
    { light: 1, color: '#2E1B45' },
    { light: 2, color: '#050A14' },
  ],
  skyMid: [
    { light: 0, color: '#9AD8FF' },
    { light: 1, color: '#8A3A4E' },
    { light: 2, color: '#0B1A2E' },
  ],
  skyBottom: [
    { light: 0, color: '#D6EEFF' },
    { light: 1, color: '#FFB06A' },
    { light: 2, color: '#0B1A2E' },
  ],
  skyHaze: [
    { light: 0, color: '#C6E8F6' },
    { light: 1, color: '#F4A46E' },
    { light: 2, color: '#0B1A2E' },
  ],
  road: [
    { light: 0, color: '#5A6068' },
    { light: 1, color: '#3A3542' },
    { light: 2, color: '#1B202B' },
  ],
  roadLine: [
    { light: 0, color: '#F8FAFC' },
    { light: 1, color: '#FFE1B0' },
    { light: 2, color: '#8A93A0' },
  ],
  grass: [
    { light: 0, color: '#3E9B4F' },
    { light: 1, color: '#4A3A46' },
    { light: 2, color: '#0A1420' },
  ],
  hillBack: [
    { light: 0, color: '#6FCB7A' },
    { light: 1, color: '#6B3E5A' },
    { light: 2, color: '#0A1220' },
  ],
  hillMid: [
    { light: 0, color: '#4FAE5C' },
    { light: 1, color: '#4A2C44' },
    { light: 2, color: '#08101C' },
  ],
  hillFront: [
    { light: 0, color: '#2F7D45' },
    { light: 1, color: '#3A2436' },
    { light: 2, color: '#060C16' },
  ],
  fog: [
    { light: 0, color: '#BFE6FF' },
    { light: 1, color: '#F2A56B' },
    { light: 2, color: '#0B1A2E' },
  ],
  cloud: [
    { light: 0, color: '#F7FBFF' },
    { light: 1, color: '#FFD9AE' },
    { light: 2, color: '#22304A' },
  ],
  sun: [
    { light: 0, color: '#FFF6D8' },
    { light: 1, color: '#FF9B5A' },
    { light: 2, color: '#DCE7FF' },
  ],
  building: [
    { light: 0, color: '#7C879B' },
    { light: 1, color: '#4A3E56' },
    { light: 2, color: '#141C2C' },
  ],
  window: [
    { light: 0, color: '#BFD4E8' },
    { light: 1, color: '#FFB45C' },
    { light: 2, color: '#FFC46B' },
  ],
  prop: [
    { light: 0, color: '#2F7D45' },
    { light: 1, color: '#3A2436' },
    { light: 2, color: '#0A1420' },
  ],
};

export interface Palette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  skyHaze: string;
  road: string;
  roadLine: string;
  grass: string;
  hillBack: string;
  hillMid: string;
  hillFront: string;
  fog: string;
  cloud: string;
  sun: string;
  building: string;
  window: string;
  prop: string;
}

function mixHex(a: string, b: string, t: number): string {
  const ca = HEX(a);
  const cb = HEX(b);
  return toHex([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  ]);
}

export function paletteFor(light: number, biome?: Biome | null): Palette {
  const base: Palette = {
    skyTop: sample(STOPS.skyTop, light),
    skyMid: sample(STOPS.skyMid, light),
    skyBottom: sample(STOPS.skyBottom, light),
    skyHaze: sample(STOPS.skyHaze, light),
    road: sample(STOPS.road, light),
    roadLine: sample(STOPS.roadLine, light),
    grass: sample(STOPS.grass, light),
    hillBack: sample(STOPS.hillBack, light),
    hillMid: sample(STOPS.hillMid, light),
    hillFront: sample(STOPS.hillFront, light),
    fog: sample(STOPS.fog, light),
    cloud: sample(STOPS.cloud, light),
    sun: sample(STOPS.sun, light),
    building: sample(STOPS.building, light),
    window: sample(STOPS.window, light),
    prop: sample(STOPS.prop, light),
  };
  if (!biome) return base;

  // Biome colours describe the daytime look. They fade out through sunset so
  // the shared dusk/night arc still reads the same on every stage.
  const w = 1 - Math.max(0, Math.min(1, light));
  return {
    ...base,
    skyTop: mixHex(base.skyTop, biome.sky.top, w),
    skyMid: mixHex(base.skyMid, biome.sky.mid, w),
    skyBottom: mixHex(base.skyBottom, biome.sky.bottom, w),
    skyHaze: mixHex(base.skyHaze, biome.sky.haze, w),
    road: mixHex(base.road, biome.road, w),
    grass: mixHex(base.grass, biome.ground, w),
    hillBack: mixHex(base.hillBack, biome.hills[0], w),
    hillMid: mixHex(base.hillMid, biome.hills[1], w),
    hillFront: mixHex(base.hillFront, biome.hills[2], w),
    fog: mixHex(base.fog, biome.sky.fog, w),
    cloud: mixHex(base.cloud, biome.sky.cloud, w),
    sun: mixHex(base.sun, biome.sky.sun, w),
  };
}

/** 1 = full daylight sprite tint, 0.62 = deep night. */
export function opponentTint(light: number): number {
  if (light <= 1) return 1 - light * 0.1;
  return 0.9 - (light - 1) * 0.28;
}

/** The player sprite has baked headlight beams: never tint it too dark. */
export function playerTint(light: number): number {
  if (light <= 1) return 1 - light * 0.08;
  return 0.92 - (light - 1) * 0.14;
}
