import * as THREE from 'three';
import { worldHeight } from './terrain';

const MEM_KEY = 'jelly.memory.v1';

export interface MemorySprout {
  x: number;
  z: number;
  color: number;
  bornAt: number; // ms timestamp
}

export interface PersistentMemory {
  visits: number;
  returningAfterLongAway: boolean;
  sprouts: MemorySprout[];
  plantSprout(x: number, z: number, color?: number): void;
}

export const HOME_TREE_X = 0;
export const HOME_TREE_Z = -13.5;

const SPROUT_COLORS = [0xff8ec2, 0xffe066, 0x8ef5dc, 0xc3a8ff, 0xffb380];

export function loadMemory(): PersistentMemory {
  let visits = 1;
  let lastDay = '';
  let lastVisitMs = Date.now();
  let returningAfterLongAway = false;
  const sprouts: MemorySprout[] = [];

  try {
    const raw = JSON.parse(localStorage.getItem(MEM_KEY) || 'null');
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    if (raw && typeof raw === 'object') {
      visits = typeof raw.visits === 'number' && raw.visits > 0 ? Math.floor(raw.visits) : 1;
      lastDay = typeof raw.lastDay === 'string' ? raw.lastDay : '';
      lastVisitMs = typeof raw.lastVisitMs === 'number' ? raw.lastVisitMs : now;
      if (now - lastVisitMs > 1000 * 60 * 60 * 4) {
        // Away >= 4 hours → happy joyful reunion greeting (never guilt!)
        returningAfterLongAway = true;
      }
      if (lastDay !== today) {
        visits++;
      }
      if (Array.isArray(raw.sprouts)) {
        for (const s of raw.sprouts.slice(-48)) {
          if (typeof s?.x === 'number' && typeof s?.z === 'number') {
            sprouts.push({
              x: s.x,
              z: s.z,
              color: typeof s.color === 'number' ? s.color : SPROUT_COLORS[0],
              bornAt: typeof s.bornAt === 'number' ? s.bornAt : now
            });
          }
        }
      }
    }
    localStorage.setItem(
      MEM_KEY,
      JSON.stringify({ visits, lastDay: new Date(now).toISOString().slice(0, 10), lastVisitMs: now, sprouts })
    );
  } catch {
    /* Private browsing may disable localStorage. */
  }

  function save() {
    try {
      const now = Date.now();
      localStorage.setItem(
        MEM_KEY,
        JSON.stringify({
          visits,
          lastDay: new Date(now).toISOString().slice(0, 10),
          lastVisitMs: now,
          sprouts: sprouts.slice(-48)
        })
      );
    } catch {}
  }

  return {
    get visits() {
      return visits;
    },
    get returningAfterLongAway() {
      return returningAfterLongAway;
    },
    sprouts,
    plantSprout(x: number, z: number, color?: number) {
      // Avoid stacking sprouts on the exact same pixel
      if (sprouts.some((s) => Math.hypot(s.x - x, s.z - z) < 3.2)) return;
      sprouts.push({
        x,
        z,
        color: color ?? SPROUT_COLORS[sprouts.length % SPROUT_COLORS.length],
        bornAt: Date.now()
      });
      if (sprouts.length > 48) sprouts.shift();
      save();
    }
  };
}

export interface HomeTreeHandle {
  group: THREE.Group;
  update(time: number): void;
  addSproutMesh(sp: MemorySprout): void;
}

/**
 * The unforgettable Home Tree near spawn (0, -13.5).
 * Every real visit leaves a permanent glowing lantern/crystal charm around its roots!
 */
export function buildHomeTree(scene: THREE.Scene, mem: PersistentMemory): HomeTreeHandle {
  const group = new THREE.Group();
  const gy = worldHeight(HOME_TREE_X, HOME_TREE_Z);
  group.position.set(HOME_TREE_X, gy, HOME_TREE_Z);

  const vinyl = (c: number, r = 0.34, clear = 0.72) =>
    new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: clear, clearcoatRoughness: 0.2 });

  // Cozy grounded contact ring / sanctuary hearth glow
  const hearth = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 5.2, 40),
    new THREE.MeshBasicMaterial({ color: 0xffeef8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  hearth.rotation.x = -Math.PI * 0.5;
  hearth.position.y = 0.08;
  group.add(hearth);

  // Sculpted pastel trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.18, 5.2, 14), vinyl(0x9b6fa8, 0.52, 0.35));
  trunk.position.y = 2.4;
  group.add(trunk);

  // Giant plush multi-lobe blossoming canopy
  const canopy = new THREE.Group();
  canopy.position.y = 5.4;
  const lobes: [number, number, number, number, number][] = [
    [0, 0.4, 0, 3.1, 0xffb3d9],
    [-2.2, -0.3, 0.8, 2.2, 0xd8a8ff],
    [2.3, -0.2, 0.6, 2.15, 0x99ecd9],
    [0.1, -0.5, -2.1, 2.25, 0xffc6e3],
    [-0.2, 1.7, 0.2, 1.9, 0xffe8f4]
  ];
  for (const [lx, ly, lz, rad, col] of lobes) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(rad, 18, 14), vinyl(col, 0.38, 0.65));
    puff.position.set(lx, ly, lz);
    canopy.add(puff);
  }
  group.add(canopy);

  // Permanent glowing lanterns & pebbles accumulated from real visits!
  const lanterns: THREE.Mesh[] = [];
  const charmCount = Math.min(24, Math.max(2, mem.visits));
  for (let i = 0; i < charmCount; i++) {
    const a = (i / charmCount) * Math.PI * 2;
    const isHanging = i % 2 === 0;
    const lMat = new THREE.MeshBasicMaterial({ color: SPROUT_COLORS[i % SPROUT_COLORS.length] });
    const charm = new THREE.Mesh(new THREE.SphereGeometry(isHanging ? 0.24 : 0.22, 12, 10), lMat);
    if (isHanging) {
      charm.position.set(Math.cos(a) * 2.9, 3.9 + (i % 3) * 0.25, Math.sin(a) * 2.9);
      lanterns.push(charm);
    } else {
      charm.position.set(Math.cos(a) * 3.1, 0.2, Math.sin(a) * 3.1);
      charm.scale.set(1.2, 0.65, 1.2);
    }
    group.add(charm);
  }

  scene.add(group);

  // Render permanent Memory Flowers planted across previous sessions!
  const sproutGroup = new THREE.Group();
  scene.add(sproutGroup);

  function addSproutMesh(sp: MemorySprout) {
    const ageHours = Math.max(0, (Date.now() - sp.bornAt) / 3600000);
    const growth = Math.min(1.65, 0.55 + Math.log1p(ageHours) * 0.28);
    const f = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9 * growth, 8), vinyl(0x7be0a5, 0.45, 0.4));
    stem.position.y = 0.45 * growth;
    f.add(stem);
    const blossomMat = new THREE.MeshBasicMaterial({ color: sp.color });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.2 * growth, 10, 8), blossomMat);
      p.position.set(Math.cos(a) * 0.22 * growth, 0.92 * growth, Math.sin(a) * 0.22 * growth);
      p.scale.set(1, 0.65, 1);
      f.add(p);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16 * growth, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3a3 }));
    core.position.y = 0.98 * growth;
    f.add(core);
    f.position.set(sp.x, worldHeight(sp.x, sp.z), sp.z);
    sproutGroup.add(f);
  }

  for (const sp of mem.sprouts) addSproutMesh(sp);

  return {
    group,
    addSproutMesh,
    update(time: number) {
      canopy.rotation.z = Math.sin(time * 0.45) * 0.025;
      hearth.scale.setScalar(1 + Math.sin(time * 1.1) * 0.03);
      lanterns.forEach((l, i) => {
        l.position.y = 3.9 + (i % 3) * 0.25 + Math.sin(time * 1.6 + i) * 0.14;
      });
    }
  };
}
