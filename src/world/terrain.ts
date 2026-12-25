export const CHUNK_SIZE = 28;
export const BIOME_COUNT = 6;

export interface ChunkPropSpec {
  x: number;
  z: number;
  scale: number;
  kind: 'tree' | 'bush' | 'balloon' | 'flower';
  tintIdx: number;
  height: number;
}

export type LandmarkKind = 'none' | 'spring' | 'arch' | 'soccer' | 'egg' | 'peel' | 'transform_egg' | 'structure';
export type StructureTag = 'torii' | 'obelisk' | 'ruin_arch' | 'monolith' | 'crystal' | 'brazier';

export interface ChunkPlan {
  cx: number;
  cz: number;
  biome: number;
  landmark: LandmarkKind;
  structure: StructureTag;
  landmarkX: number;
  landmarkZ: number;
  landmarkAngle: number;
  props: ChunkPropSpec[];
  starArcAngle: number;
}

export function hash2D(cx: number, cz: number, salt = 0): () => number {
  let state =
    (Math.imul(cx, 374761393) ^
      Math.imul(cz, 668265263) ^
      Math.imul(salt, 1442695041)) >>>
    0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Continuous, gentle rolling pastel hills across infinite 360° space.
 * Bounded roughly [-0.85, +1.85] so sightlines stay joyful and chunk seams are exact.
 */
export function worldHeight(x: number, z: number): number {
  const a = Math.sin(x * 0.048) * Math.cos(z * 0.044) * 0.9;
  const b = Math.sin((x + z) * 0.025 + 1.1) * 0.55;
  const c = Math.cos(x * 0.095 - z * 0.072) * 0.22;
  return a + b + c;
}

/**
 * Smooth scalar biome field sweeping across all 6 distinct themes (~120m waves).
 * Spawn (0,0) opens in soft Cotton Candy / Sakura daylight; wandering reveals Canyon,
 * Moss Sanctuary, Starlight, volcanic Nether lava, and Crystal Tundra!
 */
let biomeShiftX = 0;
let biomeShiftZ = 0;

export function setBiomeShift(x: number, z: number): void {
  biomeShiftX = x;
  biomeShiftZ = z;
}

export function findBiomeOffset(targetBiome: number): { x: number; z: number } {
  for (let r = 0; r <= 320; r += 16) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sx = Math.cos(a) * r;
      const sz = Math.sin(a) * r;
      const raw =
        Math.sin(sx * 0.011 - 1.1) * 0.5 +
        Math.cos(sz * 0.0105 + Math.PI * 0.78) * 0.5 +
        Math.sin((sx - sz) * 0.0065 - 0.6) * 0.35;
      const idx = Math.floor(Math.max(0, Math.min(0.9999, (raw + 1.35) / 2.7)) * BIOME_COUNT);
      if (idx === targetBiome) return { x: sx, z: sz };
    }
  }
  return { x: 0, z: 0 };
}

export function worldBiomeScalar(x: number, z: number): number {
  const bx = x + biomeShiftX;
  const bz = z + biomeShiftZ;
  const wave =
    Math.sin(bx * 0.011 - 1.1) * 0.5 +
    Math.cos(bz * 0.0105 + Math.PI * 0.78) * 0.5 +
    Math.sin((bx - bz) * 0.0065 - 0.6) * 0.35;
  const normalized = Math.max(0, Math.min(0.9999, (wave + 1.35) / 2.7));
  return normalized * BIOME_COUNT;
}

export function worldBiomeBlend(x: number, z: number): { a: number; b: number; mix: number } {
  const s = worldBiomeScalar(x, z);
  const a = Math.floor(s) % BIOME_COUNT;
  const b = (a + 1) % BIOME_COUNT;
  const raw = s - Math.floor(s);
  const mix = raw * raw * (3 - 2 * raw);
  return { a, b, mix };
}

function structureForBiome(biome: number, rng: () => number): StructureTag {
  if (biome === 4) return rng() < 0.7 ? 'obelisk' : 'brazier'; // Volcanic Nether
  if (biome === 5) return rng() < 0.7 ? 'crystal' : 'monolith'; // Crystal Tundra
  if (biome === 2) return rng() < 0.6 ? 'torii' : 'ruin_arch'; // Moss Sanctuary
  if (biome === 1) return rng() < 0.55 ? 'ruin_arch' : 'brazier'; // Amber Canyon
  if (biome === 3) return rng() < 0.6 ? 'monolith' : 'torii'; // Starlight Nebula
  return rng() < 0.5 ? 'torii' : 'brazier'; // Cotton Candy / Sakura
}

export function chunkPlan(cx: number, cz: number, seed = 7): ChunkPlan {
  const rng = hash2D(cx, cz, seed);
  const centerX = cx * CHUNK_SIZE;
  const centerZ = cz * CHUNK_SIZE;
  const biome = Math.floor(worldBiomeScalar(centerX, centerZ)) % BIOME_COUNT;
  const structure = structureForBiome(biome, rng);

  let landmark: LandmarkKind = 'none';
  if (cx === 0 && cz === -1) {
    landmark = 'soccer';
  } else if (cx === 0 && cz === 0) {
    landmark = 'spring';
  } else if (Math.abs(cx) === 1 && cz === -1) {
    landmark = 'structure';
  } else {
    const r = rng();
    if (r < 0.34) landmark = 'structure'; // Rich architectural silhouettes everywhere!
    else if (r < 0.5) landmark = 'soccer';
    else if (r < 0.64) landmark = 'spring';
    else if (r < 0.76) landmark = 'arch';
    else if (r < 0.87) landmark = 'egg';
    else if (r < 0.94) landmark = 'peel';
    else landmark = 'transform_egg'; // Rare special transformation event (~6%)!
  }

  const landmarkX = (rng() - 0.5) * (CHUNK_SIZE * 0.32);
  const landmarkZ = (rng() - 0.5) * (CHUNK_SIZE * 0.32);
  const landmarkAngle = rng() * Math.PI * 2;

  const props: ChunkPropSpec[] = [];
  // Keep a sunny open meadow clearing in the middle of each chunk for clear sightlines & landmarks!
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const rad = 8.4 + rng() * 4.5;
    props.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      scale: 0.85 + rng() * 0.65,
      kind: 'tree',
      tintIdx: Math.floor(rng() * 5),
      height: 2.2 + rng() * 2.4
    });
  }
  for (let i = 0; i < 6; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 6.2 + rng() * 6.5;
    props.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      scale: 0.75 + rng() * 0.7,
      kind: 'bush',
      tintIdx: Math.floor(rng() * 5),
      height: 0.5 + rng() * 0.5
    });
  }
  for (let i = 0; i < 5; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 3.2 + rng() * 8.5;
    props.push({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      scale: 0.8 + rng() * 0.6,
      kind: 'flower',
      tintIdx: Math.floor(rng() * 5),
      height: 0
    });
  }
  if (rng() < 0.58) {
    const balloons = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < balloons; i++) {
      props.push({
        x: (rng() - 0.5) * 18,
        z: (rng() - 0.5) * 18,
        scale: 0.9 + rng() * 0.55,
        kind: 'balloon',
        tintIdx: Math.floor(rng() * 5),
        height: 5.8 + rng() * 4.2
      });
    }
  }

  return {
    cx,
    cz,
    biome,
    landmark,
    structure,
    landmarkX,
    landmarkZ,
    landmarkAngle,
    props,
    starArcAngle: rng() * Math.PI * 2
  };
}
