import type { GameMode } from './types';

export interface BiomeSky {
  top: string;
  mid: string;
  haze: string;
  bottom: string;
  fog: string;
  cloud: string;
  sun: string;
}

export interface BiomeLight {
  ambient: string;
  dir: string;
  hemiSky: string;
  hemiGround: string;
}

export interface Biome {
  id: 'coast' | 'forest' | 'alps' | 'city' | 'storm';
  name: string;
  /** Ocean on one shoulder. Only the Day 1 overhaul adds coastal geometry. */
  coast: boolean;
  /** +1 = water on the right-hand shoulder. */
  coastSide: 1 | -1;
  ground: string;
  sand: string;
  water: string;
  waterDeep: string;
  foam: string;
  road: string;
  /** Back, mid and front hill layers. */
  hills: [string, string, string];
  trees: string[];
  rocks: string;
  sky: BiomeSky;
  light: BiomeLight;
  palms: boolean;
  hillSide: 'both' | 'inland';
}

const COAST: Biome = {
  id: 'coast',
  name: 'Costa Azul',
  coast: true,
  coastSide: 1,
  ground: '#4F9B4A',
  sand: '#E9D7A6',
  water: '#2D93B5',
  waterDeep: '#155E7D',
  foam: '#EEFBFF',
  road: '#4C545E',
  hills: ['#83C48B', '#4E9E5C', '#2F7A46'],
  trees: ['#2F7D45', '#3E9B4F', '#57B062', '#2A6B3D', '#4A9F58'],
  rocks: '#8C8A7B',
  sky: {
    top: '#2C86D8',
    mid: '#7CC4EE',
    haze: '#C8E9F4',
    bottom: '#E4F6FF',
    fog: '#CBE9F7',
    cloud: '#FFFFFF',
    sun: '#FFF2CF',
  },
  light: {
    ambient: '#FFF4E4',
    dir: '#FFF0D2',
    hemiSky: '#C5E9FF',
    hemiGround: '#3E6B3A',
  },
  palms: true,
  hillSide: 'inland',
};

const FOREST: Biome = {
  id: 'forest',
  name: 'Serra Verde',
  coast: false,
  coastSide: -1,
  ground: '#3F7F45',
  sand: '#CDB98A',
  water: '#276F8A',
  waterDeep: '#164B60',
  foam: '#E8F7FB',
  road: '#4A5059',
  hills: ['#7FB08A', '#4F8A5A', '#2F6B40'],
  trees: ['#2A6B3D', '#357A46', '#245C36', '#4B8F55', '#3E8650'],
  rocks: '#79808A',
  sky: {
    top: '#3B89C9',
    mid: '#8CC3E6',
    haze: '#C6DDEA',
    bottom: '#DCEBF4',
    fog: '#C7DDEA',
    cloud: '#FAFCFF',
    sun: '#FFF0CF',
  },
  light: {
    ambient: '#FBF2E2',
    dir: '#FFF0D6',
    hemiSky: '#C4DEF2',
    hemiGround: '#2E5734',
  },
  palms: false,
  hillSide: 'both',
};

const ALPS: Biome = {
  id: 'alps',
  name: 'Alpes Nevados',
  coast: false,
  coastSide: -1,
  ground: '#DCE8EE',
  sand: '#D8D2BC',
  water: '#3F7F96',
  waterDeep: '#24566A',
  foam: '#F2FBFF',
  road: '#59606A',
  hills: ['#EAF3F7', '#CBDEE7', '#A9C3D1'],
  trees: ['#2C5A46', '#356B52', '#244A3A', '#3F7358'],
  rocks: '#9AA4AE',
  sky: {
    top: '#5AA6D8',
    mid: '#A9D2EA',
    haze: '#DCEEF7',
    bottom: '#EDF8FC',
    fog: '#E1EFF6',
    cloud: '#FFFFFF',
    sun: '#FFF8E8',
  },
  light: {
    ambient: '#F4FAFF',
    dir: '#FFFFFF',
    hemiSky: '#DCEEF8',
    hemiGround: '#8A9AA0',
  },
  palms: false,
  hillSide: 'both',
};

const CITY: Biome = {
  id: 'city',
  name: 'Cidade',
  coast: false,
  coastSide: -1,
  ground: '#23262E',
  sand: '#8A8272',
  water: '#2A4A5A',
  waterDeep: '#142A36',
  foam: '#D9EEF5',
  road: '#3B3F47',
  hills: ['#2A3342', '#232A38', '#1A202C'],
  trees: ['#24382B', '#2C4634', '#1E2E24'],
  rocks: '#5E6570',
  sky: {
    top: '#356CA6',
    mid: '#86A6C4',
    haze: '#C3D2DF',
    bottom: '#D9E1E8',
    fog: '#C4D2DE',
    cloud: '#E9EEF4',
    sun: '#FFEFCF',
  },
  light: {
    ambient: '#E8EEF6',
    dir: '#FFF2DA',
    hemiSky: '#BFD4E8',
    hemiGround: '#2A2C33',
  },
  palms: false,
  hillSide: 'both',
};

const STORM: Biome = {
  id: 'storm',
  name: 'Tempestade',
  coast: false,
  coastSide: -1,
  ground: '#3A5A3A',
  sand: '#A99A72',
  water: '#1B4E66',
  waterDeep: '#10323F',
  foam: '#D8EEF5',
  road: '#40464E',
  hills: ['#5A7A6A', '#3E5A4A', '#2A4036'],
  trees: ['#2A4A36', '#365C42', '#1F3A2A', '#40644A'],
  rocks: '#6E7670',
  sky: {
    top: '#48596A',
    mid: '#7A8A96',
    haze: '#AEBAC2',
    bottom: '#C1C9CF',
    fog: '#AEBAC2',
    cloud: '#C8D0D6',
    sun: '#E8E0D0',
  },
  light: {
    ambient: '#E4E8EA',
    dir: '#E9E4D8',
    hemiSky: '#AEBEC8',
    hemiGround: '#2A3A2E',
  },
  palms: false,
  hillSide: 'both',
};

const TABLE: Biome[] = [COAST, FOREST, ALPS, CITY, STORM];

/** Biome for a campaign day. Endless reuses the storm palette. */
export function biomeFor(day: number, mode: GameMode = 'campaign'): Biome {
  if (mode === 'endless') return STORM;
  const index = Math.max(1, Math.min(5, Math.round(day))) - 1;
  return TABLE[index];
}
