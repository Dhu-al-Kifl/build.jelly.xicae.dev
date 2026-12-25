import * as THREE from 'three';
import type { PetRig3D } from '../models';

export const EXTRA_SPECIES = [
  'frog',
  'penguin',
  'hamster',
  'fox',
  'panda',
  'bee',
  'dino',
  'ghost'
] as const;

export type ExtraSpecies = (typeof EXTRA_SPECIES)[number];

const OUTLINE = 0x4b2f58;

function vinyl(color: number, roughness = 0.24, clearcoat = 0.92, opacity = 1): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    clearcoat,
    clearcoatRoughness: 0.14,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffffff),
    transparent: opacity < 1,
    opacity
  });
}

function buildMiniFace(zFront: number, eyeSep = 0.34, eyeY = 0.08, eyeR = 0.14, withNose = true) {
  const darkMat = vinyl(OUTLINE, 0.12, 1.0);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff82ae, transparent: true, opacity: 0.64 });
  const tongueMat = vinyl(0xff7ca6, 0.28, 0.5);

  const faceGroup = new THREE.Group();
  const normalEyes = new THREE.Group();
  const happyEyes = new THREE.Group();
  const sleepyEyes = new THREE.Group();
  const boopEyes = new THREE.Group();

  [-1, 1].forEach((side) => {
    const ex = side * eyeSep;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 14, 12), darkMat);
    eye.scale.set(0.95, 1.12, 0.62);
    eye.position.set(ex, eyeY, zFront);
    normalEyes.add(eye);
    const cb = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.38, 10, 8), whiteMat);
    cb.position.set(ex - eyeR * 0.28, eyeY + eyeR * 0.34, zFront + eyeR * 0.56);
    normalEyes.add(cb);

    const hArc = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.82, eyeR * 0.22, 8, 14, Math.PI * 0.82), darkMat);
    hArc.position.set(ex, eyeY - eyeR * 0.16, zFront + eyeR * 0.25);
    hArc.rotation.z = Math.PI * 0.09;
    happyEyes.add(hArc);

    const sArc = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.8, eyeR * 0.19, 8, 14, Math.PI * 0.8), darkMat);
    sArc.position.set(ex, eyeY + eyeR * 0.22, zFront + eyeR * 0.25);
    sArc.rotation.z = Math.PI * 1.1;
    sleepyEyes.add(sArc);

    const bEye = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.16, 14, 12), darkMat);
    bEye.scale.set(1, 1.08, 0.6);
    bEye.position.set(ex, eyeY, zFront);
    boopEyes.add(bEye);
    const bStar = new THREE.Mesh(new THREE.OctahedronGeometry(eyeR * 0.48, 0), whiteMat);
    bStar.scale.set(1, 1, 0.4);
    bStar.position.set(ex - eyeR * 0.14, eyeY + eyeR * 0.18, zFront + eyeR * 0.65);
    boopEyes.add(bStar);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.05, 12, 10), blushMat);
    blush.scale.set(1.18, 0.62, 0.22);
    blush.position.set(side * (eyeSep + eyeR * 1.12), eyeY - eyeR * 1.1, zFront - 0.03);
    faceGroup.add(blush);
  });

  const smileMouth = new THREE.Group();
  [-1, 1].forEach((side) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.46, eyeR * 0.14, 8, 12, Math.PI * 0.9), darkMat);
    m.position.set(side * eyeR * 0.42, eyeY - eyeR * 0.92, zFront + 0.05);
    m.rotation.z = Math.PI * 1.05;
    smileMouth.add(m);
  });

  if (withNose) {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.34, 10, 8), darkMat);
    nose.scale.set(1.2, 0.85, 0.7);
    nose.position.set(0, eyeY - eyeR * 0.62, zFront + 0.08);
    faceGroup.add(nose);
  }

  const openMouth = new THREE.Group();
  const cav = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.65, 10, 8), new THREE.MeshStandardMaterial({ color: 0x7c2d4a }));
  cav.scale.set(1, 0.95, 0.4);
  cav.position.set(0, eyeY - eyeR * 1.08, zFront + 0.04);
  const tng = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.42, 10, 8), tongueMat);
  tng.scale.set(1.1, 0.72, 0.45);
  tng.position.set(0, eyeY - eyeR * 1.3, zFront + 0.08);
  openMouth.add(cav, tng);

  happyEyes.visible = sleepyEyes.visible = boopEyes.visible = openMouth.visible = false;
  faceGroup.add(normalEyes, happyEyes, sleepyEyes, boopEyes, smileMouth, openMouth);
  return { faceGroup, normalEyes, happyEyes, sleepyEyes, boopEyes, smileMouth, openMouth };
}

function makeDizzyRing(): THREE.Group {
  const g = new THREE.Group();
  g.position.y = 1.48;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe066 : 0xff8ec2 }));
    st.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
    g.add(st);
  }
  g.visible = false;
  return g;
}

export function createExtraMob(species: ExtraSpecies, colorHex: number): PetRig3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const ears: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const tentacles: THREE.Object3D[] = [];
  const gills: THREE.Object3D[] = [];
  let tail: THREE.Object3D | null = null;

  const isGhost = species === 'ghost';
  const bodyMat = vinyl(colorHex, 0.24, 0.92, isGhost ? 0.88 : 1);
  const creamMat = vinyl(0xfff9f0, 0.3, 0.7);
  const darkMat = vinyl(OUTLINE, 0.22, 0.8);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.86, 20, 16), bodyMat);
  if (species === 'frog') core.scale.set(1.12, 0.84, 0.98);
  else if (species === 'penguin') core.scale.set(0.92, 1.12, 0.9);
  else if (species === 'hamster') core.scale.set(1.14, 0.98, 1.04);
  else if (species === 'bee') core.scale.set(0.96, 0.9, 1.14);
  else if (species === 'dino') core.scale.set(0.94, 1.08, 1.04);
  else if (species === 'ghost') core.scale.set(0.92, 1.1, 0.92);
  bodyGroup.add(core);

  if (species !== 'bee' && species !== 'ghost') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), creamMat);
    belly.scale.set(1.05, 0.85, 0.38);
    belly.position.set(0, -0.22, 0.72);
    bodyGroup.add(belly);
  }

  // Little bouncy stubby feet for ground critters
  if (species !== 'bee' && species !== 'ghost') {
    const footMat = species === 'penguin' || species === 'frog' ? vinyl(0xffb84d, 0.28, 0.75) : creamMat;
    [-1, 1].forEach((side) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), footMat);
      foot.scale.set(1.1, 0.65, 1.35);
      foot.position.set(side * 0.36, -0.78, 0.16);
      bodyGroup.add(foot);
    });
  }

  if (species === 'frog') {
    [-1, 1].forEach((side) => {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bodyMat);
      bump.position.set(side * 0.44, 0.56, 0.26);
      bodyGroup.add(bump);
      ears.push(bump);
    });
  } else if (species === 'penguin') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 10), vinyl(0xffb347, 0.22, 0.9));
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.02, 0.9);
    bodyGroup.add(beak);
    [-1, 1].forEach((side) => {
      const flipper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), darkMat);
      flipper.scale.set(0.55, 1.85, 0.9);
      flipper.position.set(side * 0.84, -0.05, 0);
      bodyGroup.add(flipper);
      wings.push(flipper);
    });
  } else if (species === 'hamster') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bodyMat);
      ear.scale.set(1, 0.95, 0.65);
      ear.position.set(side * 0.56, 0.72, 0.08);
      bodyGroup.add(ear);
      ears.push(ear);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), creamMat);
      cheek.position.set(side * 0.68, -0.14, 0.52);
      bodyGroup.add(cheek);
    });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), creamMat);
    puff.position.set(0, -0.3, -0.92);
    bodyGroup.add(puff);
    tail = puff;
  } else if (species === 'fox') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 10), bodyMat);
      ear.position.set(side * 0.48, 0.86, 0.06);
      ear.rotation.z = -side * 0.22;
      bodyGroup.add(ear);
      ears.push(ear);
    });
    const foxTail = new THREE.Group();
    const tBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.65, 8, 12), bodyMat);
    tBody.rotation.x = Math.PI * 0.35;
    tBody.position.set(0, 0.14, -0.38);
    const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), creamMat);
    tTip.position.set(0, 0.32, -0.68);
    foxTail.add(tBody, tTip);
    foxTail.position.set(0, -0.22, -0.78);
    bodyGroup.add(foxTail);
    tail = foxTail;
  } else if (species === 'panda') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), darkMat);
      ear.position.set(side * 0.58, 0.72, 0.05);
      bodyGroup.add(ear);
      ears.push(ear);
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), darkMat);
      patch.scale.set(1.05, 0.9, 0.32);
      patch.position.set(side * 0.35, 0.09, 0.76);
      bodyGroup.add(patch);
    });
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), vinyl(0x70de8d, 0.3, 0.7));
    leaf.scale.set(1.4, 0.4, 0.75);
    leaf.position.set(0.16, 0.94, 0.12);
    leaf.rotation.z = 0.4;
    bodyGroup.add(leaf);
  } else if (species === 'bee') {
    const stripeMat = vinyl(0x3a263f, 0.35, 0.5);
    [-0.18, 0.36].forEach((zPos) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 8, 24), stripeMat);
      band.position.z = -zPos;
      bodyGroup.add(band);
    });
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), vinyl(0xffffff, 0.1, 1.0, 0.78));
      wing.scale.set(1.3, 0.25, 0.9);
      wing.position.set(side * 0.68, 0.62, -0.05);
      bodyGroup.add(wing);
      wings.push(wing);
    });
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 8), stripeMat);
    stinger.rotation.x = -Math.PI * 0.5;
    stinger.position.set(0, -0.08, -1.04);
    bodyGroup.add(stinger);
    tail = stinger;
  } else if (species === 'dino') {
    const plateMat = vinyl(0xffe066, 0.24, 0.85);
    for (let k = 0; k < 4; k++) {
      const plate = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 6), plateMat);
      plate.position.set(0, 0.88 - k * 0.24, -0.05 - k * 0.32);
      plate.rotation.x = -0.35 - k * 0.25;
      bodyGroup.add(plate);
    }
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 10), bodyMat);
    dTail.rotation.x = -Math.PI * 0.42;
    dTail.position.set(0, -0.26, -1.04);
    bodyGroup.add(dTail);
    tail = dTail;
  } else if (species === 'ghost') {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const frill = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bodyMat);
      frill.position.set(Math.cos(a) * 0.54, -0.78, Math.sin(a) * 0.54);
      bodyGroup.add(frill);
      tentacles.push(frill);
    }
    [-1, 1].forEach((side) => {
      const stub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bodyMat);
      stub.scale.set(1.2, 0.72, 0.72);
      stub.position.set(side * 0.86, 0.05, 0.2);
      bodyGroup.add(stub);
      wings.push(stub);
    });
  }

  const face = buildMiniFace(species === 'bee' ? 0.95 : 0.82, 0.32, species === 'frog' ? 0.24 : 0.09, 0.135, species !== 'frog' && species !== 'penguin');
  bodyGroup.add(face.faceGroup);

  const dreamBubble = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), vinyl(0xe3f6ff, 0.1, 1, 0.65));
  dreamBubble.position.set(0.55, 0.75, 0.55);
  dreamBubble.visible = false;
  const dizzyRing = makeDizzyRing();
  root.add(dreamBubble, dizzyRing);

  return {
    root,
    bodyGroup,
    bodyMat,
    normalEyes: face.normalEyes,
    happyEyes: face.happyEyes,
    sleepyEyes: face.sleepyEyes,
    boopEyes: face.boopEyes,
    openMouth: face.openMouth,
    smileMouth: face.smileMouth,
    ears,
    tail,
    wings,
    tentacles,
    gills,
    dreamBubble,
    dizzyRing
  };
}
