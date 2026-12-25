import * as THREE from 'three';
import {
  buildEggPickup,
  buildFrostingArch,
  buildJellySpring,
  buildSlipPeel,
  buildStarBead
} from '../props';
import { buildContactShadowMat } from '../creatures/quirks';
import { buildStructure, type StructureKind } from './structures';
import { CHUNK_SIZE, chunkPlan, worldBiomeBlend, worldHeight, type ChunkPlan } from './terrain';
import { createSoccerHub, hideSoccerHub, placeSoccerHub, type SoccerHub } from './soccer';
import type { PointOfInterest } from './director';

const GRID_RADIUS = 2; // 5x5 recycled chunks (~140m x 140m around player!)
const SEGMENTS = 14;

const ALL_STRUCTURES: StructureKind[] = ['torii', 'obelisk', 'ruin_arch', 'monolith', 'crystal', 'brazier'];

const BIOME_PALETTES = [
  [0xf2d9e4, 0xde97b4, 0x7d587c, 0x7dbda8, 0xb88ec4], // Sakura Meadow (refined dusty rose & sage!)
  [0xedd3b0, 0xcf7c54, 0x7d4c3b, 0xd4a45e, 0xc76d72], // Amber Canyon (golden sandstone & terracotta!)
  [0xb8d9c4, 0x5c9e87, 0x3b5952, 0x4f8c73, 0x8db063], // Moss Sanctuary (serene Kyoto jade forest!)
  [0x3c345e, 0x7a69c4, 0x2c2240, 0x5168a8, 0x9970c4], // Twilight Nebula (deep indigo sanctuary!)
  [0x2b1e24, 0xff5a1f, 0x1a1116, 0x6b2622, 0x4a232b], // Obsidian Nether (volcanic basalt + glowing lava!)
  [0xcce0f0, 0x82b8de, 0x4f6885, 0x93d4e8, 0xadc2e0]  // Crystal Tundra (slate-blue alpine valley!)
];

export interface ChunkInstance {
  key: string;
  cx: number;
  cz: number;
  plan: ChunkPlan;
  group: THREE.Group;
  groundGeo: THREE.PlaneGeometry;
  inst: THREE.InstancedMesh;
  shadows: THREE.InstancedMesh;
  structures: Record<StructureKind, THREE.Group>;
  spring: THREE.Group;
  arch: THREE.Group;
  egg: THREE.Group;
  transformEgg: THREE.Group;
  peel: THREE.Group;
  beads: THREE.Mesh[];
  beadUsed: boolean[];
  eggUsed: boolean;
  peelUsed: boolean;
  structureChimed: boolean;
  soccer: SoccerHub;
  worldLX: number;
  worldLZ: number;
  beadWX: number[];
  beadWZ: number[];
  beadBY: number[];
}

export interface ChunkWorld {
  chunks: ChunkInstance[];
  update(px: number, pz: number, time: number): void;
  refresh(): void;
  getPOIs(): PointOfInterest[];
  getActiveSoccerHubs(): SoccerHub[];
}

export function createChunkWorld(scene: THREE.Scene, seed = 7): ChunkWorld {
  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0
  });
  const propGeo = new THREE.SphereGeometry(1, 16, 12);
  const propMat = new THREE.MeshStandardMaterial({ roughness: 0.44, metalness: 0.02 });
  const shadowGeo = new THREE.CircleGeometry(1, 14);
  shadowGeo.rotateX(-Math.PI * 0.5);
  const shadowMat = buildContactShadowMat();
  const temp = new THREE.Object3D();
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const cTmp = new THREE.Color();

  const pool: ChunkInstance[] = [];
  const totalSlots = (GRID_RADIUS * 2 + 1) * (GRID_RADIUS * 2 + 1);

  for (let i = 0; i < totalSlots; i++) {
    const group = new THREE.Group();
    const groundGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, SEGMENTS, SEGMENTS);
    groundGeo.rotateX(-Math.PI * 0.5);
    const vCount = groundGeo.attributes.position.count;
    groundGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(vCount * 3), 3));
    const ground = new THREE.Mesh(groundGeo, groundMat);
    group.add(ground);

    const inst = new THREE.InstancedMesh(propGeo, propMat, 64);
    const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, 24);
    group.add(inst, shadows);

    const structures = {} as Record<StructureKind, THREE.Group>;
    for (const sk of ALL_STRUCTURES) {
      const sg = buildStructure(sk);
      sg.visible = false;
      group.add(sg);
      structures[sk] = sg;
    }

    const spring = buildJellySpring();
    const arch = buildFrostingArch();
    const egg = buildEggPickup();
    const transformEgg = buildEggPickup();
    transformEgg.scale.setScalar(1.22);
    transformEgg.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial) {
        obj.material = obj.material.clone();
        if (obj.position.y >= 0) obj.material.color.setHex(0x8838a8);
      }
    });
    const peel = buildSlipPeel();
    spring.visible = arch.visible = egg.visible = transformEgg.visible = peel.visible = false;
    group.add(spring, arch, egg, transformEgg, peel);

    const beads = [0, 1, 2].map((k) => {
      const b = buildStarBead([0xffe066, 0xff94c8, 0x7cf5d6][k]);
      b.visible = false;
      group.add(b);
      return b;
    });

    scene.add(group);
    const soccer = createSoccerHub(scene);

    pool.push({
      key: '',
      cx: 99999,
      cz: 99999,
      plan: chunkPlan(0, 0, seed),
      group,
      groundGeo,
      inst,
      shadows,
      structures,
      spring,
      arch,
      egg,
      transformEgg,
      peel,
      beads,
      beadUsed: [false, false, false],
      eggUsed: false,
      peelUsed: false,
      structureChimed: false,
      soccer,
      worldLX: 0,
      worldLZ: 0,
      beadWX: [0, 0, 0],
      beadWZ: [0, 0, 0],
      beadBY: [0.9, 0.9, 0.9]
    });
  }

  function populate(slot: ChunkInstance, cx: number, cz: number): void {
    slot.cx = cx;
    slot.cz = cz;
    slot.key = `${cx},${cz}`;
    const plan = chunkPlan(cx, cz, seed);
    slot.plan = plan;
    slot.eggUsed = false;
    slot.peelUsed = false;
    slot.structureChimed = false;

    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;
    slot.group.position.set(ox, 0, oz);

    // Sample rolling heights & silky blended biome vertex colors
    const pos = slot.groundGeo.attributes.position as THREE.BufferAttribute;
    const col = slot.groundGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = ox + lx;
      const wz = oz + lz;
      pos.setY(i, worldHeight(wx, wz));
      const { a, b, mix } = worldBiomeBlend(wx, wz);
      cA.setHex(BIOME_PALETTES[a][0]);
      cB.setHex(BIOME_PALETTES[b][0]);
      cA.lerp(cB, mix);
      // Soft meadow patch variation
      const patch = (Math.sin(wx * 0.17) * Math.cos(wz * 0.17) + 1) * 0.5;
      cA.lerp(cTmp.setHex(BIOME_PALETTES[a][3]), patch * 0.12);
      col.setXYZ(i, cA.r, cA.g, cA.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    slot.groundGeo.computeVertexNormals();
    slot.groundGeo.computeBoundingSphere();

    // Populate instanced candy trees, bushes, flowers, floating balloons, and grounded shadows
    const pal = BIOME_PALETTES[plan.biome];
    let count = 0;
    let shCount = 0;
    const addOval = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, tint: number) => {
      if (count >= 64) return;
      temp.position.set(lx, ly, lz);
      temp.scale.set(sx, sy, sz);
      temp.rotation.set(0, 0, 0);
      temp.updateMatrix();
      slot.inst.setMatrixAt(count, temp.matrix);
      slot.inst.setColorAt(count++, cTmp.setHex(tint));
    };
    const addShadow = (lx: number, ly: number, lz: number, rad: number) => {
      if (shCount >= 24) return;
      temp.position.set(lx, ly + 0.05, lz);
      temp.scale.set(rad, 1, rad);
      temp.rotation.set(0, 0, 0);
      temp.updateMatrix();
      slot.shadows.setMatrixAt(shCount++, temp.matrix);
    };

    for (const p of plan.props) {
      const gy = worldHeight(ox + p.x, oz + p.z);
      const tint = pal[p.tintIdx % pal.length];
      if (p.kind === 'tree') {
        const h = p.height;
        const sc = p.scale;
        addOval(p.x, gy + h * 0.42, p.z, 0.34, h * 0.62, 0.34, pal[2]);
        const crown = p.tintIdx % 2 === 0 ? pal[4] : pal[3];
        if (plan.biome === 5) {
          // Crystal Tundra: tall frosted alpine tiers
          addOval(p.x, gy + h * 0.85, p.z, 1.35 * sc, 0.9 * sc, 1.35 * sc, pal[3]);
          addOval(p.x, gy + h * 1.32, p.z, 0.92 * sc, 1.05 * sc, 0.92 * sc, crown);
        } else if (plan.biome === 4) {
          // Obsidian Nether: twisted volcanic ash & glowing magma cap
          addOval(p.x, gy + h * 0.98, p.z, 1.55 * sc, 0.72 * sc, 1.55 * sc, pal[4]);
          addOval(p.x + 0.55 * sc, gy + h * 1.24, p.z - 0.35 * sc, 0.74 * sc, 0.62 * sc, 0.74 * sc, pal[1]);
        } else if (plan.biome === 2) {
          // Moss Sanctuary: wide serene layered temple canopy
          addOval(p.x, gy + h * 0.95, p.z, 1.85 * sc, 0.88 * sc, 1.75 * sc, crown);
          addOval(p.x - 0.6 * sc, gy + h * 1.26, p.z + 0.3 * sc, 1.05 * sc, 0.76 * sc, 1.05 * sc, pal[1]);
        } else {
          addOval(p.x, gy + h, p.z, 1.45 * sc, 1.55 * sc, 1.45 * sc, crown);
          addOval(p.x + 1.02 * sc, gy + h - 0.28 * sc, p.z + 0.42 * sc, 0.96 * sc, 0.96 * sc, 0.96 * sc, pal[1]);
        }
        addShadow(p.x, gy, p.z, 1.85 * sc);
      } else if (p.kind === 'bush') {
        addOval(p.x, gy + 0.16, p.z, 1.15 * p.scale, 0.72 * p.scale, 1.05 * p.scale, tint);
        addShadow(p.x, gy, p.z, 1.25 * p.scale);
      } else if (p.kind === 'flower') {
        addOval(p.x, gy + 0.18, p.z, 0.24 * p.scale, 0.2 * p.scale, 0.24 * p.scale, tint);
        addOval(p.x, gy + 0.26, p.z, 0.1 * p.scale, 0.1 * p.scale, 0.1 * p.scale, 0xffe46b);
      } else if (p.kind === 'balloon') {
        const by = gy + p.height;
        addOval(p.x, by, p.z, 1.05 * p.scale, 1.28 * p.scale, 1.05 * p.scale, pal[1]);
        addOval(p.x, by - 1.28 * p.scale, p.z, 0.22, 0.16, 0.22, 0xffe8b0);
        addOval(p.x, by - 1.95 * p.scale, p.z, 0.36, 0.28, 0.36, pal[2]);
      }
    }
    slot.inst.count = count;
    slot.inst.instanceMatrix.needsUpdate = true;
    if (slot.inst.instanceColor) slot.inst.instanceColor.needsUpdate = true;
    slot.inst.computeBoundingSphere();
    slot.shadows.count = shCount;
    slot.shadows.instanceMatrix.needsUpdate = true;
    slot.shadows.computeBoundingSphere();

    // Place landmark
    slot.worldLX = ox + plan.landmarkX;
    slot.worldLZ = oz + plan.landmarkZ;
    const ly = worldHeight(slot.worldLX, slot.worldLZ);
    slot.spring.visible = plan.landmark === 'spring';
    slot.arch.visible = plan.landmark === 'arch';
    slot.egg.visible = plan.landmark === 'egg';
    slot.transformEgg.visible = plan.landmark === 'transform_egg';
    slot.peel.visible = plan.landmark === 'peel';
    for (const sk of ALL_STRUCTURES) {
      const sg = slot.structures[sk];
      sg.visible = plan.landmark === 'structure' && plan.structure === sk;
      if (sg.visible) {
        sg.position.set(plan.landmarkX, ly, plan.landmarkZ);
        sg.rotation.y = plan.landmarkAngle;
      }
    }
    hideSoccerHub(slot.soccer);

    slot.spring.position.set(plan.landmarkX, ly + 0.21, plan.landmarkZ);
    slot.arch.position.set(plan.landmarkX, ly, plan.landmarkZ);
    slot.arch.rotation.y = plan.landmarkAngle;
    slot.egg.position.set(plan.landmarkX, ly + 0.85, plan.landmarkZ);
    slot.transformEgg.position.set(plan.landmarkX, ly + 0.96, plan.landmarkZ);
    slot.peel.position.set(plan.landmarkX, ly + 0.04, plan.landmarkZ);

    if (plan.landmark === 'soccer') {
      placeSoccerHub(slot.soccer, slot.worldLX, slot.worldLZ, plan.landmarkAngle, pal[1]);
    }

    // Place 3-bead curving star arc on every chunk!
    const arcX = Math.cos(plan.starArcAngle);
    const arcZ = Math.sin(plan.starArcAngle);
    for (let k = 0; k < 3; k++) {
      slot.beadUsed[k] = false;
      const dist = (k - 1) * 2.8;
      const curveSide = Math.sin((k / 2) * Math.PI) * 1.1;
      const lx = plan.landmarkX + arcX * dist - arcZ * curveSide;
      const lz = plan.landmarkZ + arcZ * dist + arcX * curveSide;
      const wx = ox + lx;
      const wz = oz + lz;
      const by = worldHeight(wx, wz) + (plan.landmark === 'spring' ? 1.2 + (k === 1 ? 0.7 : 0) : 0.95);
      slot.beadWX[k] = wx;
      slot.beadWZ[k] = wz;
      slot.beadBY[k] = by;
      slot.beads[k].visible = true;
      slot.beads[k].position.set(lx, by, lz);
    }
  }

  // Initial seed around (0, 0)
  let ptr = 0;
  for (let dz = -GRID_RADIUS; dz <= GRID_RADIUS; dz++) {
    for (let dx = -GRID_RADIUS; dx <= GRID_RADIUS; dx++) {
      populate(pool[ptr++], dx, dz);
    }
  }

  function update(px: number, pz: number, time: number): void {
    const ccx = Math.round(px / CHUNK_SIZE);
    const ccz = Math.round(pz / CHUNK_SIZE);

    const needed = new Set<string>();
    for (let dz = -GRID_RADIUS; dz <= GRID_RADIUS; dz++) {
      for (let dx = -GRID_RADIUS; dx <= GRID_RADIUS; dx++) {
        needed.add(`${ccx + dx},${ccz + dz}`);
      }
    }

    const present = new Set<string>();
    const free: ChunkInstance[] = [];
    for (const c of pool) {
      if (needed.has(c.key)) present.add(c.key);
      else free.push(c);
    }

    for (const key of needed) {
      if (present.has(key)) continue;
      const slot = free.pop();
      if (!slot) break;
      const [xs, zs] = key.split(',');
      populate(slot, Number(xs), Number(zs));
    }

    // Gentle living animations on chunk landmarks
    for (const c of pool) {
      if (c.spring.visible) {
        const sp = 1 + 0.05 * Math.sin(time * 4.2 + c.cx);
        c.spring.scale.set(0.42 * sp, 0.38 / sp, 0.38 * sp);
      }
      if (c.egg.visible) {
        c.egg.rotation.y = time * 1.5 + c.cz;
        c.egg.position.y = worldHeight(c.worldLX, c.worldLZ) + 0.85 + 0.14 * Math.sin(time * 3.2 + c.cx);
      }
      if (c.transformEgg.visible) {
        c.transformEgg.rotation.y = time * 2.4 + c.cx;
        c.transformEgg.rotation.z = Math.sin(time * 4.5) * 0.16;
        c.transformEgg.position.y = worldHeight(c.worldLX, c.worldLZ) + 0.96 + 0.2 * Math.sin(time * 3.8);
      }
      for (let k = 0; k < 3; k++) {
        if (c.beads[k].visible) {
          c.beads[k].rotation.y = time * 2.5 + k;
        }
      }
      if (c.plan.landmark === 'structure') {
        const sg = c.structures[c.plan.structure];
        if (sg?.visible) {
          if (c.plan.structure === 'monolith') {
            const halo = sg.getObjectByName('halo');
            const slab = sg.getObjectByName('slab');
            if (halo) halo.rotation.z = time * 0.65 + c.cx;
            if (slab) slab.position.y = 4.6 + Math.sin(time * 1.4 + c.cz) * 0.32;
          } else if (c.plan.structure === 'obelisk') {
            const ember = sg.getObjectByName('ember');
            if (ember) {
              ember.rotation.y = time * 1.6;
              ember.position.y = 10.2 + Math.sin(time * 2.4 + c.cx) * 0.36;
            }
          } else if (c.plan.structure === 'brazier') {
            const flame = sg.getObjectByName('flame');
            if (flame) {
              const flicker = 1 + Math.sin(time * 12 + c.cx) * 0.14;
              flame.scale.set(flicker, 0.9 + Math.cos(time * 15 + c.cz) * 0.18, flicker);
              flame.rotation.y = time * 2.2;
            }
          } else if (c.plan.structure === 'crystal') {
            const core = sg.getObjectByName('crystalCore');
            if (core) core.rotation.y = Math.sin(time * 0.8 + c.cx) * 0.18;
          }
        }
      }
    }
  }

  function getPOIs(): PointOfInterest[] {
    const out: PointOfInterest[] = [];
    for (const c of pool) {
      if (c.transformEgg.visible && !c.eggUsed) out.push({ x: c.worldLX, z: c.worldLZ, weight: 2.0 });
      else if (c.egg.visible && !c.eggUsed) out.push({ x: c.worldLX, z: c.worldLZ, weight: 1.5 });
      else if (c.soccer.active) out.push({ x: c.soccer.ball.position.x, z: c.soccer.ball.position.z, weight: 1.8 });
      else if (c.plan.landmark === 'structure') out.push({ x: c.worldLX, z: c.worldLZ, weight: 1.65 });
      else if (c.spring.visible) out.push({ x: c.worldLX, z: c.worldLZ, weight: 1.3 });
      else if (c.arch.visible) out.push({ x: c.worldLX, z: c.worldLZ, weight: 1.1 });
    }
    return out;
  }

  function getActiveSoccerHubs(): SoccerHub[] {
    return pool.filter((c) => c.soccer.active).map((c) => c.soccer);
  }

  function refresh(): void {
    for (const c of pool) populate(c, c.cx, c.cz);
  }

  return { chunks: pool, update, refresh, getPOIs, getActiveSoccerHubs };
}
