import * as THREE from 'three';
import { worldHeight } from './terrain';

import {
  BIOME_RING_COLORS,
  WORLD_EVENTS,
  createEventDirector,
  type EventDirector,
  type WorldEventKind
} from './eventScheduler';

export { BIOME_RING_COLORS, WORLD_EVENTS, createEventDirector, type EventDirector, type WorldEventKind };

export interface PortalChoice {
  group: THREE.Group;
  leftRing: THREE.Mesh;
  rightRing: THREE.Mesh;
  leftMat: THREE.MeshBasicMaterial;
  rightMat: THREE.MeshBasicMaterial;
  leftBiome: number;
  rightBiome: number;
  leftPos: THREE.Vector3;
  rightPos: THREE.Vector3;
  active: boolean;
  used: boolean;
}

export interface ShrineChoice {
  group: THREE.Group;
  peaceOrb: THREE.Mesh;
  impOrb: THREE.Mesh;
  peacePos: THREE.Vector3;
  impPos: THREE.Vector3;
  active: boolean;
  used: boolean;
}

export interface CampfireProp {
  group: THREE.Group;
  flame: THREE.Mesh;
  ring: THREE.Mesh;
  active: boolean;
  x: number;
  z: number;
}

export interface WishOrb {
  mesh: THREE.Mesh;
  active: boolean;
  x: number;
  z: number;
  y: number;
  vy: number;
}

/**
 * Twin color-coded Biome Portal Rings rising ahead on the meadow.
 * Zero text: walk/steer through left or right to leap straight into that biome, or pass by!
 */
export function createPortalChoice(scene: THREE.Scene): PortalChoice {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x453b4f, roughness: 0.72 });
  const leftMat = new THREE.MeshBasicMaterial({ color: BIOME_RING_COLORS[4], transparent: true, opacity: 0.92 });
  const rightMat = new THREE.MeshBasicMaterial({ color: BIOME_RING_COLORS[5], transparent: true, opacity: 0.92 });

  const makeGate = (mat: THREE.MeshBasicMaterial, xOffset: number) => {
    const sub = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.22, 12, 36), mat);
    ring.position.y = 2.45;
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 28),
      new THREE.MeshBasicMaterial({ color: mat.color.getHex(), transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    inner.position.y = 2.45;
    inner.name = 'veil';
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.85, 0.42, 12), baseMat);
    plinth.position.y = 0.21;
    sub.add(plinth, ring, inner);
    sub.position.x = xOffset;
    group.add(sub);
    return ring;
  };

  const leftRing = makeGate(leftMat, -3.5);
  const rightRing = makeGate(rightMat, 3.5);
  group.visible = false;
  scene.add(group);

  return {
    group,
    leftRing,
    rightRing,
    leftMat,
    rightMat,
    leftBiome: 4,
    rightBiome: 5,
    leftPos: new THREE.Vector3(),
    rightPos: new THREE.Vector3(),
    active: false,
    used: false
  };
}

export function placePortalChoice(
  p: PortalChoice,
  px: number,
  pz: number,
  heading: number,
  currentBiome: number
): void {
  const candidates = [0, 1, 2, 3, 4, 5].filter((b) => b !== currentBiome);
  const a = candidates[Math.floor(Math.random() * candidates.length)];
  const rest = candidates.filter((b) => b !== a);
  const b = rest[Math.floor(Math.random() * rest.length)];

  p.leftBiome = a;
  p.rightBiome = b;
  p.leftMat.color.setHex(BIOME_RING_COLORS[a]);
  p.rightMat.color.setHex(BIOME_RING_COLORS[b]);
  const updateVeil = (ring: THREE.Mesh, hex: number) => {
    const veil = ring.parent?.getObjectByName('veil');
    if (veil instanceof THREE.Mesh && veil.material instanceof THREE.MeshBasicMaterial) {
      veil.material.color.setHex(hex);
    }
  };
  updateVeil(p.leftRing, BIOME_RING_COLORS[a]);
  updateVeil(p.rightRing, BIOME_RING_COLORS[b]);

  const fx = -Math.sin(heading);
  const fz = -Math.cos(heading);
  const cx = px + fx * 15;
  const cz = pz + fz * 15;
  const gy = worldHeight(cx, cz);

  p.group.position.set(cx, gy, cz);
  p.group.rotation.y = heading;
  p.group.updateMatrixWorld(true);
  p.leftPos.set(-3.5, 1.8, 0).applyMatrix4(p.group.matrixWorld);
  p.rightPos.set(3.5, 1.8, 0).applyMatrix4(p.group.matrixWorld);

  p.active = true;
  p.used = false;
  p.group.visible = true;
}

/**
 * Diegetic Peace vs. Mischief Shrine:
 * Two contrasting glowing orbs on mossy stone pedestals — walk through or tap your mood!
 */
export function createShrineChoice(scene: THREE.Scene): ShrineChoice {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5363, roughness: 0.78 });
  const makePedestal = (xOffset: number, color: number) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.78, 1.15, 8), stoneMat);
    ped.position.set(xOffset, 0.58, 0);
    group.add(ped);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 1),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
    );
    orb.position.set(xOffset, 1.85, 0);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    halo.rotation.x = Math.PI * 0.5;
    orb.add(halo);
    group.add(orb);
    return orb;
  };
  const peaceOrb = makePedestal(-2.3, 0xffd970); // Warm Sun/Peace gold
  const impOrb = makePedestal(2.3, 0xc84fff);   // Mischievous Imp plum-magenta
  group.visible = false;
  scene.add(group);
  return {
    group,
    peaceOrb,
    impOrb,
    peacePos: new THREE.Vector3(),
    impPos: new THREE.Vector3(),
    active: false,
    used: false
  };
}

export function placeShrineChoice(s: ShrineChoice, px: number, pz: number, heading: number): void {
  const cx = px - Math.sin(heading) * 12;
  const cz = pz - Math.cos(heading) * 12;
  s.group.position.set(cx, worldHeight(cx, cz), cz);
  s.group.rotation.y = heading;
  s.group.updateMatrixWorld(true);
  s.peacePos.set(-2.3, 1.85, 0).applyMatrix4(s.group.matrixWorld);
  s.impPos.set(2.3, 1.85, 0).applyMatrix4(s.group.matrixWorld);
  s.active = true;
  s.used = false;
  s.group.visible = true;
}

/** Cozy glowing campfire circle where mobs gather calmly in twilight/storyteller events. */
export function createCampfire(scene: THREE.Scene): CampfireProp {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4f4654, roughness: 0.8 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), stoneMat);
    st.scale.set(1.2, 0.72, 1.0);
    st.position.set(Math.cos(a) * 1.15, 0.16, Math.sin(a) * 1.15);
    group.add(st);
  }
  const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4530, roughness: 0.85 });
  for (let i = 0; i < 2; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.5, 8), logMat);
    log.rotation.z = Math.PI * 0.48;
    log.rotation.y = i * Math.PI * 0.5 + 0.3;
    log.position.y = 0.18;
    group.add(log);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.35, 7),
    new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.92 })
  );
  flame.position.y = 0.78;
  group.add(flame);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 5.4, 36),
    new THREE.MeshBasicMaterial({ color: 0xffc680, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.08;
  group.add(ring);
  group.visible = false;
  scene.add(group);
  return { group, flame, ring, active: false, x: 0, z: 0 };
}

/** Pooled falling golden Wish Orbs for the shooting_shower event. */
export function createWishOrbs(scene: THREE.Scene, count = 6): WishOrb[] {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffe478 });
  const geo = new THREE.OctahedronGeometry(0.46, 0);
  return Array.from({ length: count }, () => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, active: false, x: 0, z: 0, y: 0, vy: 0 };
  });
}
