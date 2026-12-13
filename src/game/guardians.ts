export type GuardianId = 'ku' | 'kimu' | 'doinu' | 'bira';
export type BiomeKind = 'tech_city' | 'eco_city' | 'music_city' | 'basque_world';

export interface GuardianPalette {
  body: number;
  hood: number;
  accent: number;
  face: number;
  glow: number;
  cssPrimary: string;
  cssAccent: string;
  cssSurface: string;
  // Vibrant Subway Surfers City-style daylight / golden-hour palette
  skyZenith: number;
  skyHorizon: number;
  fogHex: number;
  groundTint: number;
  roadHex: number;
  curbHex: number;
  buildingPrimary: number;
  buildingSecondary: number;
  roofHex: number;
  foliageHex: number;
  sunHex: number;
  skyHex: number; // alias kept for compatibility
  snowTint: number; // alias kept for compatibility
  cottageWall: number; // alias kept for compatibility
  cottageRoof: number; // alias kept for compatibility
  treeHex: number; // alias kept for compatibility
}

export interface GuardianConfig {
  id: GuardianId;
  name: string;
  world: string;
  biome: BiomeKind;
  zoneLabel: string;
  subject: string;
  bonusTitle: string;
  bonusDescription: string;
  palette: GuardianPalette;
  startingShields: number;
  coinMagnetRadius: number;
  streakMultiplierStep: number;
  gateSlowdownFactor: number;
}

export const GUARDIANS: Record<GuardianId, GuardianConfig> = {
  ku: {
    id: 'ku',
    name: 'Ku',
    world: 'Tecno-Ciudad de Ku',
    biome: 'tech_city',
    zoneLabel: 'Avenida de los Circuitos',
    subject: 'Matemáticas',
    bonusTitle: 'Escudo de Cuántico',
    bonusDescription: 'Empieza cada carrera con 1 escudo protector frente a obstáculos físicos.',
    palette: {
      body: 0x5c73d6,
      hood: 0x3b4d9e,
      accent: 0x38e2ff,
      face: 0xe8efff,
      glow: 0x45e5ff,
      cssPrimary: '#5c73d6',
      cssAccent: '#38e2ff',
      cssSurface: 'rgba(18, 33, 66, 0.92)',
      // Vibrant sunlit cyan-azure metropolitan sky & bright urban steel/coral/amber accents
      skyZenith: 0x1d78d8,
      skyHorizon: 0x9ce2ff,
      fogHex: 0x96daf8,
      groundTint: 0xdbe8f5,
      roadHex: 0x384664,
      curbHex: 0xf4f8ff,
      buildingPrimary: 0xf2f6fc,
      buildingSecondary: 0x395894,
      roofHex: 0xff7043,
      foliageHex: 0x2ec47c,
      sunHex: 0xfff4c2,
      skyHex: 0x1d78d8,
      snowTint: 0xdbe8f5,
      cottageWall: 0xf2f6fc,
      cottageRoof: 0xff7043,
      treeHex: 0x2ec47c,
    },
    startingShields: 1,
    coinMagnetRadius: 1.6,
    streakMultiplierStep: 3,
    gateSlowdownFactor: 0.96,
  },
  doinu: {
    id: 'doinu',
    name: 'Doinu',
    world: 'Ciudad Musical de Doinu',
    biome: 'music_city',
    zoneLabel: 'Bulevar de los Auditorios',
    subject: 'Música',
    bonusTitle: 'Compás Veloz',
    bonusDescription: 'Sube el multiplicador cada 2 retos musicales y da tiempo extra para escuchar.',
    palette: {
      body: 0xf09d32,
      hood: 0xc97018,
      accent: 0xffe46b,
      face: 0xfff5db,
      glow: 0xffcf4a,
      cssPrimary: '#eb9528',
      cssAccent: '#ffe066',
      cssSurface: 'rgba(54, 28, 52, 0.92)',
      // Golden-hour festival sunset sky over warm coral, violet & brass musical city
      skyZenith: 0x5c369c,
      skyHorizon: 0xffb36b,
      fogHex: 0xf5ad78,
      groundTint: 0xf7e4d4,
      roadHex: 0x4b3f6b,
      curbHex: 0xffe8c2,
      buildingPrimary: 0xfff2e3,
      buildingSecondary: 0x7648a8,
      roofHex: 0xff5e7e,
      foliageHex: 0x3bc28c,
      sunHex: 0xffe08a,
      skyHex: 0x5c369c,
      snowTint: 0xf7e4d4,
      cottageWall: 0xfff2e3,
      cottageRoof: 0xff5e7e,
      treeHex: 0x3bc28c,
    },
    startingShields: 0,
    coinMagnetRadius: 1.6,
    streakMultiplierStep: 2,
    gateSlowdownFactor: 0.85,
  },
  bira: {
    id: 'bira',
    name: 'Bira',
    world: 'Harana de Bira · Euskara',
    biome: 'basque_world',
    zoneLabel: 'Puente del Río y Baserris',
    subject: 'Euskara',
    bonusTitle: 'Brisa del Cantábrico',
    bonusDescription: 'Ralentiza con suavidad al acercarte a cada reto de euskera para leer mejor.',
    palette: {
      body: 0x26b5a9,
      hood: 0x16807b,
      accent: 0x8ef7ea,
      face: 0xeafffd,
      glow: 0x52f2df,
      cssPrimary: '#24aba0',
      cssAccent: '#6ef2e2',
      cssSurface: 'rgba(18, 52, 62, 0.92)',
      // Crisp bright Basque coastal morning sky, lush emerald hills, whitewash & terracotta baserris
      skyZenith: 0x1c8bd1,
      skyHorizon: 0xbef0fa,
      fogHex: 0xb7eaf7,
      groundTint: 0x52b862,
      roadHex: 0x5e6978,
      curbHex: 0xf2ece1,
      buildingPrimary: 0xfbf7ee,
      buildingSecondary: 0xa63232,
      roofHex: 0xc94f34,
      foliageHex: 0x2ca34f,
      sunHex: 0xfff6d1,
      skyHex: 0x1c8bd1,
      snowTint: 0x52b862,
      cottageWall: 0xfbf7ee,
      cottageRoof: 0xc94f34,
      treeHex: 0x2ca34f,
    },
    startingShields: 0,
    coinMagnetRadius: 1.7,
    streakMultiplierStep: 3,
    gateSlowdownFactor: 0.82,
  },
  kimu: {
    id: 'kimu',
    name: 'Kimu',
    world: 'Ecoparque de Kimu · Mix',
    biome: 'eco_city',
    zoneLabel: 'Paseo de las Tres Materias',
    subject: 'Mix (Todas)',
    bonusTitle: 'Imán Botánico',
    bonusDescription: 'Combina Matemáticas, Música y Euskara · atrae monedas desde mucho más lejos.',
    palette: {
      body: 0x6ab33e,
      hood: 0x458025,
      accent: 0xcdf564,
      face: 0xf7f3de,
      glow: 0x9ef054,
      cssPrimary: '#63a839',
      cssAccent: '#bef059',
      cssSurface: 'rgba(20, 52, 34, 0.92)',
      // Radiant emerald botanical eco-city under bright spring daylight
      skyZenith: 0x1b96c4,
      skyHorizon: 0xbef7df,
      fogHex: 0xb4f0db,
      groundTint: 0x64c76b,
      roadHex: 0x465c61,
      curbHex: 0xf2f7eb,
      buildingPrimary: 0xf4f7ec,
      buildingSecondary: 0x3b8a6b,
      roofHex: 0x49a84f,
      foliageHex: 0x2eb85c,
      sunHex: 0xfff7c7,
      skyHex: 0x1b96c4,
      snowTint: 0x64c76b,
      cottageWall: 0xf4f7ec,
      cottageRoof: 0x49a84f,
      treeHex: 0x2eb85c,
    },
    startingShields: 0,
    coinMagnetRadius: 3.1,
    streakMultiplierStep: 3,
    gateSlowdownFactor: 0.92,
  },
};

export const GUARDIAN_LIST: GuardianConfig[] = [
  GUARDIANS.ku,
  GUARDIANS.doinu,
  GUARDIANS.bira,
  GUARDIANS.kimu,
];
