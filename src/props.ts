import * as THREE from 'three';
import { createCapsuleEgg3D, createCloud3D, createPuddingDome3D, createTreat3D } from './models';

export const KEEPSAKES = ['bow', 'star', 'halo', 'crown'] as const;
export type Keepsake = typeof KEEPSAKES[number];

const STAR_SHAPE = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const rad = i % 2 === 0 ? 0.22 : 0.1;
  const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const x = Math.cos(ang) * rad;
  const y = Math.sin(ang) * rad;
  if (i === 0) STAR_SHAPE.moveTo(x, y);
  else STAR_SHAPE.lineTo(x, y);
}
STAR_SHAPE.closePath();
const STAR_GEO = new THREE.ExtrudeGeometry(STAR_SHAPE, {
  depth: 0.08,
  bevelEnabled: true,
  bevelThickness: 0.02,
  bevelSize: 0.02,
  bevelSegments: 2
});
STAR_GEO.center();

function vinyl(color: number, roughness = 0.22, clearcoat = 0.92): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0.02, clearcoat, clearcoatRoughness: 0.14 });
}

export function buildJellySpring(): THREE.Group {
  const dome = createPuddingDome3D(0xff7fb8);
  dome.group.scale.set(0.42, 0.38, 0.38);
  dome.group.position.y = 0.21;
  return dome.group;
}

export function buildFrostingArch(): THREE.Group {
  const g = new THREE.Group();
  const postMat = vinyl(0xfff5fa, 0.32, 0.55);
  const stripeMat = vinyl(0xff8ec2, 0.24, 0.85);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.55, 14), postMat);
    post.position.set(side * 1.02, 0.78, 0);
    g.add(post);
    // Candy stripe bands
    for (let k = 0; k < 3; k++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.045, 8, 16), stripeMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(side * 1.02, 0.35 + k * 0.42, 0);
      g.add(band);
    }
  });
  // Rounded plush frosting crossbar
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.85, 10, 16), vinyl(0x9b72d6, 0.22, 0.9));
  bar.rotation.z = Math.PI * 0.5;
  bar.position.y = 1.48;
  g.add(bar);

  // 3 dangling golden 5-point star charms
  const starMat = vinyl(0xffe066, 0.15, 1.0);
  [-0.55, 0, 0.55].forEach((sx, i) => {
    const charm = new THREE.Mesh(STAR_GEO, starMat);
    charm.position.set(sx, 1.12 - (i === 1 ? 0.1 : 0), 0.18);
    charm.scale.setScalar(0.85);
    g.add(charm);
  });
  return g;
}

export function buildSnackCluster(): THREE.Group {
  const g = new THREE.Group();
  const berry = createTreat3D('macaron');
  berry.scale.setScalar(1.18);
  berry.rotation.z = 0.28;
  const star = new THREE.Mesh(STAR_GEO, vinyl(0xffe46b, 0.14, 1.0));
  star.position.set(0.45, 0.48, 0.12);
  star.scale.setScalar(0.75);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = Math.PI * 0.4;
  g.add(berry, star, ring);
  return g;
}

export function buildEggPickup(): THREE.Group {
  const egg = createCapsuleEgg3D();
  egg.group.scale.setScalar(0.85);
  return egg.group;
}

export function buildKeepsakeMesh(kind: Keepsake): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'halo') {
    const h = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.055, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe56b })
    );
    h.rotation.x = Math.PI * 0.5;
    h.position.y = 1.48;
    g.add(h);
  } else if (kind === 'crown') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.24, 12), vinyl(0xffd94a, 0.16, 1.0));
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), vinyl(0xffd94a, 0.16, 1.0));
      spike.position.set(Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24);
      g.add(spike);
    }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), vinyl(0xff66a3, 0.1, 1.0));
    gem.position.set(0, 0.02, 0.28);
    g.add(gem);
    g.position.set(0, 1.08, 0.06);
    g.rotation.z = -0.16;
  } else if (kind === 'bow') {
    const mat = vinyl(0xff72b0, 0.22, 0.88);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat);
    l.scale.set(1.2, 0.82, 0.55);
    l.position.set(-0.17, 0, 0);
    l.rotation.z = 0.25;
    const r = l.clone();
    r.position.x = 0.17;
    r.rotation.z = -0.25;
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), vinyl(0xffcde3, 0.25, 0.8));
    g.add(l, r, k);
    g.position.set(-0.32, 0.96, 0.34);
    g.rotation.z = 0.32;
  } else {
    const st = new THREE.Mesh(STAR_GEO, vinyl(0xffe066, 0.15, 1.0));
    st.scale.setScalar(1.08);
    g.add(st);
    g.position.set(0.32, 0.98, 0.42);
    g.rotation.z = -0.28;
  }
  return g;
}

export interface SkyProps {
  update: (time: number, darkMix: number, cloudHex: number, px?: number, pz?: number) => void;
}

export function buildSkyProps(scene: THREE.Scene): SkyProps {
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const clouds: { group: THREE.Group; mat: THREE.MeshStandardMaterial; angle: number; dist: number; baseY: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const c = createCloud3D(0xffffff);
    const sc = 1.4 + Math.random() * 1.1;
    c.group.scale.setScalar(sc);
    c.mat.fog = false;
    const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 54 + Math.random() * 18;
    const by = 11 + (i % 3) * 3.8;
    c.group.position.set(Math.sin(angle) * dist, by, -Math.cos(angle) * dist);
    skyGroup.add(c.group);
    clouds.push({ group: c.group, mat: c.mat, angle, dist, baseY: by, speed: 0.014 + Math.random() * 0.012, phase: i * 1.3 });
  }

  // Dreamy moon visible cleanly on twilight biome!
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-22, 22, -62);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.15, fog: false });
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 16), moonMat);
  moonGroup.add(moonDisc);
  skyGroup.add(moonGroup);

  // Twinkling 360° starfield points
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 38 + Math.random() * 34;
    starPos[i * 3] = Math.sin(ang) * rad;
    starPos[i * 3 + 1] = 10 + Math.random() * 26;
    starPos[i * 3 + 2] = -Math.cos(ang) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.48, transparent: true, opacity: 0.12, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  skyGroup.add(stars);

  // One slow dreamy shooting star!
  const shootMat = new THREE.MeshBasicMaterial({ color: 0xfff9d6, transparent: true, opacity: 0, fog: false });
  const shoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 2.5, 4, 8), shootMat);
  shoot.rotation.z = Math.PI * 0.36;
  skyGroup.add(shoot);
  let shootTimer = 4;

  return {
    update(time: number, darkMix: number, cloudHex: number, px = 0, pz = 0) {
      skyGroup.position.set(px, 0, pz);
      for (const c of clouds) {
        c.mat.color.setHex(cloudHex);
        const a = c.angle + time * c.speed;
        c.group.position.x = Math.sin(a) * c.dist;
        c.group.position.z = -Math.cos(a) * c.dist;
        c.group.position.y = c.baseY + Math.sin(time * 0.4 + c.phase) * 0.5;
      }
      moonMat.opacity = 0.08 + darkMix * 0.88;
      starMat.opacity = 0.06 + darkMix * 0.86;
      starMat.size = 0.38 + Math.sin(time * 2.5) * 0.08;

      shootTimer -= 0.016;
      if (shootTimer <= -1.2) {
        shootTimer = 6 + Math.random() * 6;
      }
      if (shootTimer < 0) {
        const p = -shootTimer / 1.2;
        shoot.position.set(-24 + p * 48, 24 - p * 11, -56);
        shootMat.opacity = Math.sin(p * Math.PI) * (0.25 + darkMix * 0.7);
      } else {
        shootMat.opacity = 0;
      }
    }
  };
}

export interface PlayerPaws {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
}

export function buildPlayerPaws(): PlayerPaws {
  const group = new THREE.Group();
  const skinMat = vinyl(0x6c3582, 0.24, 0.88);
  const darkMat = vinyl(0x3a1c4d, 0.28, 0.72);
  const padMat = vinyl(0xff4f94, 0.22, 0.9);
  const clawMat = vinyl(0xffe7c2, 0.14, 1.0);
  const goldMat = vinyl(0xffcc4d, 0.18, 1.0);
  const makePaw = (side: -1 | 1) => {
    const paw = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), skinMat);
    palm.scale.set(1.06, 0.88, 1.18);
    paw.add(palm);
    // Cute mischievous clawed fingers (4 stubby curled fingers + tiny rounded claws!)
    const offsets = [-0.068, -0.023, 0.023, 0.068];
    offsets.forEach((ox, i) => {
      const len = i === 1 || i === 2 ? 0.088 : 0.072;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, len, 6, 10), skinMat);
      finger.rotation.x = Math.PI * 0.42;
      finger.rotation.z = -ox * 2.2;
      finger.position.set(ox, 0.036 - Math.abs(ox) * 0.18, -0.092);
      paw.add(finger);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 8), clawMat);
      claw.rotation.x = -Math.PI * 0.56;
      claw.rotation.z = -ox * 1.8;
      claw.position.set(ox * 1.12, 0.026 - Math.abs(ox) * 0.18, -0.158);
      paw.add(claw);
    });
    // Cheeky side thumb claw
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.062, 6, 10), skinMat);
    thumb.rotation.set(Math.PI * 0.36, side * 0.6, side * 0.55);
    thumb.position.set(-side * 0.095, 0.008, -0.048);
    paw.add(thumb);
    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.056, 8), clawMat);
    thumbClaw.rotation.set(-Math.PI * 0.48, side * 0.55, side * 0.4);
    thumbClaw.position.set(-side * 0.132, 0.002, -0.092);
    paw.add(thumbClaw);
    // Cute neon-pink palm heart pad
    const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), padMat);
    mainPad.scale.set(1.18, 0.72, 0.45);
    mainPad.position.set(0, -0.048, -0.088);
    paw.add(mainPad);
    // Dark spiked chibi bracelet with golden studs + little pink heart charm!
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.025, 8, 20), darkMat);
    band.rotation.x = Math.PI * 0.14;
    band.position.set(0, -0.034, 0.088);
    paw.add(band);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.048, 6), goldMat);
      stud.position.set(Math.cos(a) * 0.104, -0.034 + Math.sin(a) * 0.104 * 0.92, 0.088);
      stud.rotation.z = a - Math.PI * 0.5;
      paw.add(stud);
    }
    // Rounded dark-plum demon arm capsule long enough to stay anchored off-screen during peak swats
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.62, 8, 14), skinMat);
    arm.rotation.x = Math.PI * 0.44;
    arm.position.set(0, -0.105, 0.37);
    paw.add(arm);
    // Tiny cute bat-wing wrist fin on outer edge!
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 4), darkMat);
    fin.scale.set(0.35, 1.0, 1.1);
    fin.rotation.set(-0.35, 0, -side * 0.95);
    fin.position.set(side * 0.095, 0.012, 0.16);
    paw.add(fin);
    paw.scale.setScalar(0.72);
    paw.position.set(side * 0.34, -0.36, -0.64);
    paw.rotation.set(0.28, -side * 0.24, side * 0.18);
    return paw;
  };
  const left = makePaw(-1);
  const right = makePaw(1);
  group.add(left, right);
  return { group, left, right };
}

export function buildCreamPie(): THREE.Group {
  const g = new THREE.Group();
  const pan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.28, 0.09, 18),
    vinyl(0xd99b52, 0.48, 0.25)
  );
  g.add(pan);
  const creamMat = vinyl(0xfffaf6, 0.35, 0.55);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    creamMat
  );
  dome.scale.y = 0.72;
  dome.position.y = 0.03;
  g.add(dome);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const swirl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), creamMat);
    swirl.position.set(Math.cos(a) * 0.21, 0.08, Math.sin(a) * 0.21);
    g.add(swirl);
  }
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), vinyl(0xff4d7a, 0.12, 1.0));
  cherry.position.y = 0.26;
  g.add(cherry);
  return g;
}

export function buildCreamSplat(): THREE.Group {
  const g = new THREE.Group();
  const mat = vinyl(0xfffaf6, 0.38, 0.45);
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), mat);
  base.scale.set(1.12, 0.92, 0.32);
  g.add(base);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    const r = 0.46 + (i % 2) * 0.18;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 2) * 0.05, 10, 8), mat);
    blob.scale.set(1, 1, 0.55);
    blob.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.04);
    g.add(blob);
  }
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), vinyl(0xff4d7a, 0.14, 1.0));
  cherry.position.set(0.14, 0.22, 0.18);
  g.add(cherry);
  g.position.set(0, 0.08, 0.68);
  g.visible = false;
  return g;
}

export function buildBubblePrison(): THREE.Mesh {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xd9f7ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xffb8e6),
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.16, 20, 16), mat);
  m.position.y = 0.16;
  m.visible = false;
  return m;
}

export function buildStarBead(colorHex = 0xffe066): THREE.Mesh {
  const m = new THREE.Mesh(STAR_GEO, vinyl(colorHex, 0.12, 1.0));
  m.scale.setScalar(1.25);
  return m;
}

export function buildSlipPeel(): THREE.Group {
  const g = new THREE.Group();
  const peelMat = vinyl(0xffe14a, 0.2, 0.92);
  const tipMat = vinyl(0x7c4e24, 0.55, 0.2);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const petal = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.44, 6, 10), peelMat);
    petal.rotation.z = 1.15;
    petal.rotation.y = a;
    petal.position.set(Math.cos(a) * 0.22, 0.14, -Math.sin(a) * 0.22);
    g.add(petal);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.26, 8), tipMat);
  stem.position.y = 0.36;
  g.add(stem);
  return g;
}

export function buildPawSparkles(): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xffe066, 0xff8ec2, 0x8ef5dc];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.022, 0),
      new THREE.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: 0.9 })
    );
    const a = (i / 3) * Math.PI * 2;
    sp.position.set(Math.cos(a) * 0.14, 0.08 + i * 0.02, Math.sin(a) * 0.06 - 0.04);
    g.add(sp);
  }
  g.visible = false;
  return g;
}


