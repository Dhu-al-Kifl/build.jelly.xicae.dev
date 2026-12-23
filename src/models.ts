import * as THREE from 'three';
import type { ToyTheme3D } from './themes';

export type PetSpecies = 'bunny' | 'kitty' | 'bear' | 'axolotl' | 'octo' | 'duck' | 'sheep';
export type PetMood = 'chill' | 'happy' | 'boop' | 'sleepy' | 'chomp';
export type TreatKind = 'strawberry' | 'macaron' | 'star_cookie';

export interface PetRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  normalEyes: THREE.Group;
  happyEyes: THREE.Group;
  sleepyEyes: THREE.Group;
  boopEyes: THREE.Group;
  openMouth: THREE.Group;
  smileMouth: THREE.Group;
  ears: THREE.Object3D[];
  tail: THREE.Object3D | null;
  wings: THREE.Object3D[];
  tentacles: THREE.Object3D[];
  gills: THREE.Object3D[];
  dreamBubble: THREE.Mesh;
  dizzyRing: THREE.Group;
}

const OUTLINE_COLOR = 0x52345e;

function makeVinylMat(color: number, roughness = 0.24, clearcoat = 0.92, opacity = 1): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    clearcoat,
    clearcoatRoughness: 0.14,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffffff),
    transparent: opacity < 1,
    opacity
  });
}

function makeMatteMat(color: number, roughness = 0.45): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.04
  });
}

function buildFace(zFront: number, eyeSep = 0.34, eyeY = 0.06, eyeR = 0.145, withNose = true) {
  const darkMat = makeVinylMat(OUTLINE_COLOR, 0.12, 1.0);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff82ae, transparent: true, opacity: 0.62 });
  const tongueMat = makeVinylMat(0xff7ca6, 0.28, 0.5);

  const faceGroup = new THREE.Group();
  const normalEyes = new THREE.Group();
  const happyEyes = new THREE.Group();
  const sleepyEyes = new THREE.Group();
  const boopEyes = new THREE.Group();

  [-1, 1].forEach((side) => {
    const ex = side * eyeSep;

    // 1. Normal glossy Nendoroid-style 3D eye + dual catchlights!
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 18, 16), darkMat);
    eye.scale.set(0.95, 1.12, 0.62);
    eye.position.set(ex, eyeY, zFront);
    normalEyes.add(eye);

    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.38, 12, 10), whiteMat);
    catchBig.position.set(ex - eyeR * 0.28, eyeY + eyeR * 0.34, zFront + eyeR * 0.56);
    normalEyes.add(catchBig);

    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.17, 10, 8), whiteMat);
    catchSmall.position.set(ex + eyeR * 0.28, eyeY - eyeR * 0.24, zFront + eyeR * 0.55);
    normalEyes.add(catchSmall);

    // 2. Happy upturned squint ∩
    const hArc = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.82, eyeR * 0.22, 10, 18, Math.PI * 0.82), darkMat);
    hArc.position.set(ex, eyeY - eyeR * 0.16, zFront + eyeR * 0.25);
    hArc.rotation.z = Math.PI * 0.09;
    happyEyes.add(hArc);

    // 3. Sleepy peaceful arc ∪
    const sArc = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.8, eyeR * 0.19, 10, 18, Math.PI * 0.8), darkMat);
    sArc.position.set(ex, eyeY + eyeR * 0.22, zFront + eyeR * 0.25);
    sArc.rotation.z = Math.PI * 1.1;
    sleepyEyes.add(sArc);

    // 4. Wide surprised boop eye
    const bEye = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.16, 18, 16), darkMat);
    bEye.scale.set(1.0, 1.08, 0.6);
    bEye.position.set(ex, eyeY, zFront);
    boopEyes.add(bEye);
    const bStar = new THREE.Mesh(new THREE.OctahedronGeometry(eyeR * 0.48, 0), whiteMat);
    bStar.scale.set(1, 1, 0.4);
    bStar.position.set(ex - eyeR * 0.14, eyeY + eyeR * 0.18, zFront + eyeR * 0.65);
    boopEyes.add(bStar);

    // Soft rosy 3D cheek blush!
    const blush = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.12, 14, 12), blushMat);
    blush.scale.set(1.18, 0.64, 0.22);
    blush.position.set(side * (eyeSep + eyeR * 1.18), eyeY - eyeR * 1.12, zFront - 0.03);
    faceGroup.add(blush);
  });

  // Smile "w" mouth
  const smileMouth = new THREE.Group();
  [-1, 1].forEach((side) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.48, eyeR * 0.14, 8, 14, Math.PI * 0.9), darkMat);
    m.position.set(side * eyeR * 0.44, eyeY - eyeR * 0.92, zFront + 0.05);
    m.rotation.z = Math.PI * 1.05;
    smileMouth.add(m);
  });

  if (withNose) {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.34, 12, 10), darkMat);
    nose.scale.set(1.2, 0.85, 0.7);
    nose.position.set(0, eyeY - eyeR * 0.64, zFront + 0.09);
    faceGroup.add(nose);
  }

  // Open happy chomp / surprised mouth with tiny pink tongue!
  const openMouth = new THREE.Group();
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.68, 14, 12), makeMatteMat(0x7c2d4a, 0.5));
  mouthCavity.scale.set(1.0, 0.95, 0.4);
  mouthCavity.position.set(0, eyeY - eyeR * 1.1, zFront + 0.04);
  openMouth.add(mouthCavity);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.44, 12, 10), tongueMat);
  tongue.scale.set(1.1, 0.75, 0.45);
  tongue.position.set(0, eyeY - eyeR * 1.32, zFront + 0.09);
  openMouth.add(tongue);

  happyEyes.visible = false;
  sleepyEyes.visible = false;
  boopEyes.visible = false;
  openMouth.visible = false;

  faceGroup.add(normalEyes, happyEyes, sleepyEyes, boopEyes, smileMouth, openMouth);
  return { faceGroup, normalEyes, happyEyes, sleepyEyes, boopEyes, smileMouth, openMouth };
}

function buildBow(color = 0xff77b0): THREE.Group {
  const g = new THREE.Group();
  const mat = makeVinylMat(color, 0.25, 0.85);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat);
  l.scale.set(1.2, 0.82, 0.55);
  l.position.set(-0.16, 0, 0);
  l.rotation.z = 0.25;
  const r = l.clone();
  r.position.x = 0.16;
  r.rotation.z = -0.25;
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), makeVinylMat(0xffc9e0, 0.25, 0.85));
  g.add(l, r, k);
  return g;
}

function buildSprout(): THREE.Group {
  const g = new THREE.Group();
  const leafMat = makeVinylMat(0x7be89c, 0.3, 0.75);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.28, 10), leafMat);
  stem.position.y = 0.14;
  const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), leafMat);
  l1.scale.set(1.3, 0.45, 0.75);
  l1.position.set(-0.14, 0.28, 0);
  l1.rotation.z = 0.5;
  const l2 = l1.clone();
  l2.position.x = 0.14;
  l2.rotation.z = -0.45;
  g.add(stem, l1, l2);
  return g;
}

const STAR_SHAPE = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const rad = i % 2 === 0 ? 0.22 : 0.1;
  const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const sx = Math.cos(ang) * rad;
  const sy = Math.sin(ang) * rad;
  if (i === 0) STAR_SHAPE.moveTo(sx, sy);
  else STAR_SHAPE.lineTo(sx, sy);
}
STAR_SHAPE.closePath();
const EXTRUDED_STAR_GEO = new THREE.ExtrudeGeometry(STAR_SHAPE, {
  depth: 0.08,
  bevelEnabled: true,
  bevelThickness: 0.025,
  bevelSize: 0.02,
  bevelSegments: 2
});
EXTRUDED_STAR_GEO.center();

function buildStarClip(color = 0xffdf5e): THREE.Group {
  const g = new THREE.Group();
  const mat = makeVinylMat(color, 0.18, 0.95);
  const star = new THREE.Mesh(EXTRUDED_STAR_GEO, mat);
  g.add(star);
  return g;
}

export function createCapsuleEgg3D(): { group: THREE.Group; topHalf: THREE.Mesh; botHalf: THREE.Mesh } {
  const group = new THREE.Group();
  const topHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    makeVinylMat(0xff94c2, 0.1, 1.0, 0.9)
  );
  topHalf.castShadow = true;
  const botHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 18, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    makeVinylMat(0xfff9e6, 0.14, 0.95)
  );
  botHalf.castShadow = true;
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.67, 0.065, 12, 32),
    makeVinylMat(0xffdf5e, 0.14, 1.0)
  );
  band.rotation.x = Math.PI * 0.5;
  group.add(botHalf, topHalf, band);
  return { group, topHalf, botHalf };
}

export function createPet3D(species: PetSpecies, colorHex: number): PetRig3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyMat = makeVinylMat(colorHex, 0.24, 0.92);
  const creamMat = makeVinylMat(0xfff5ec, 0.34, 0.65);
  const pinkMat = makeVinylMat(0xff9ec8, 0.28, 0.75);
  const ears: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const tentacles: THREE.Object3D[] = [];
  const gills: THREE.Object3D[] = [];
  let tail: THREE.Object3D | null = null;
  let face = buildFace(0.86, 0.33, 0.08, 0.145, true);

  if (species === 'bunny') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), bodyMat);
    body.scale.set(1.04, 0.94, 0.96);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), creamMat);
    belly.scale.set(1, 0.78, 0.48);
    belly.position.set(0, -0.28, 0.62);
    bodyGroup.add(belly);

    // Floppy tapered mochi ears!
    [-1, 1].forEach((side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.4, 0.76, 0.0);
      earPivot.rotation.z = side * -0.28;
      const outer = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 10, 16), bodyMat);
      outer.position.y = 0.42;
      outer.scale.set(1, 1, 0.62);
      outer.castShadow = true;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 12), pinkMat);
      inner.position.set(0, 0.4, 0.1);
      inner.scale.set(1, 1, 0.32);
      earPivot.add(outer, inner);
      bodyGroup.add(earPivot);
      ears.push(earPivot);

      // Stubby paws
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), creamMat);
      paw.scale.set(1, 0.78, 1.15);
      paw.position.set(side * 0.38, -0.66, 0.56);
      bodyGroup.add(paw);
    });

    // Fluffy pom-pom tail
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), makeVinylMat(0xffffff, 0.45, 0.3));
    pom.position.set(0, -0.26, -0.88);
    bodyGroup.add(pom);
    tail = pom;

    const bow = buildBow();
    bow.position.set(0.32, 0.88, 0.32);
    bow.rotation.z = -0.35;
    bodyGroup.add(bow);

    face = buildFace(0.86, 0.33, 0.08, 0.145, true);
    bodyGroup.add(face.faceGroup);
  } else if (species === 'kitty') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), bodyMat);
    body.scale.set(1.12, 0.9, 0.94);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    [-1, 1].forEach((side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.54, 0.62, 0.04);
      earPivot.rotation.z = side * -0.34;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 16), bodyMat);
      outer.position.y = 0.24;
      outer.scale.set(1, 1, 0.62);
      outer.castShadow = true;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 12), pinkMat);
      inner.position.set(0, 0.2, 0.12);
      inner.scale.set(1, 1, 0.35);
      earPivot.add(outer, inner);
      bodyGroup.add(earPivot);
      ears.push(earPivot);
    });

    // Cute red collar + gleaming golden bell!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.09, 12, 24), makeVinylMat(0xff6b9d, 0.25, 0.85));
    collar.rotation.x = Math.PI * 0.52;
    collar.position.set(0, -0.52, 0.16);
    bodyGroup.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), makeVinylMat(0xffe066, 0.16, 1.0));
    bell.position.set(0, -0.54, 0.72);
    bodyGroup.add(bell);

    // Curled swaying tail
    const tPivot = new THREE.Group();
    tPivot.position.set(0, -0.22, -0.8);
    const tSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.68, 8, 12), bodyMat);
    tSeg.rotation.x = -0.65;
    tSeg.position.set(0, 0.24, -0.26);
    tPivot.add(tSeg);
    bodyGroup.add(tPivot);
    tail = tPivot;

    const spr = buildSprout();
    spr.position.set(-0.22, 0.8, 0.18);
    bodyGroup.add(spr);

    face = buildFace(0.84, 0.35, 0.08, 0.145, true);
    bodyGroup.add(face.faceGroup);
  } else if (species === 'bear') {
    bodyMat.color.setHex(0xffe896); // warm custard flan!
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), bodyMat);
    body.scale.set(1.06, 0.94, 0.98);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    // Glossy caramel syrup cap + cute syrup drips!
    const syrupMat = makeVinylMat(0x9e5120, 0.12, 1.0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.91, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.44), syrupMat);
    cap.scale.set(1.08, 0.98, 1.0);
    cap.position.y = 0.02;
    bodyGroup.add(cap);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 2) * 0.06, 12, 10), syrupMat);
      drip.scale.set(1, 1.35, 0.72);
      drip.position.set(Math.cos(a) * 0.88, 0.18 - (i % 2) * 0.08, Math.sin(a) * 0.82);
      bodyGroup.add(drip);
    }

    // Glossy red 3D cherry + curved green stem!
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), makeVinylMat(0xff426e, 0.1, 1.0));
    cherry.position.set(0, 1.0, 0.08);
    cherry.castShadow = true;
    bodyGroup.add(cherry);
    const stem = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 14, Math.PI * 0.65), makeVinylMat(0x469952, 0.3, 0.7));
    stem.position.set(0.18, 1.18, 0.08);
    stem.rotation.z = Math.PI * 0.3;
    bodyGroup.add(stem);

    // Round bear ears + waving arms
    [-1, 1].forEach((side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.66, 0.66, -0.05);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), syrupMat);
      ear.castShadow = true;
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), creamMat);
      inner.position.set(0, 0, 0.16);
      earPivot.add(ear, inner);
      bodyGroup.add(earPivot);
      ears.push(earPivot);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 8, 12), bodyMat);
      arm.position.set(side * 0.94, -0.1, 0.18);
      arm.rotation.z = side * 0.8;
      bodyGroup.add(arm);
      wings.push(arm);
    });

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), creamMat);
    muzzle.scale.set(1.18, 0.82, 0.45);
    muzzle.position.set(0, -0.12, 0.82);
    bodyGroup.add(muzzle);

    face = buildFace(0.88, 0.33, 0.06, 0.135, true);
    bodyGroup.add(face.faceGroup);
  } else if (species === 'axolotl') {
    bodyMat.color.setHex(0xffb3d6); // warm strawberry milk!
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), bodyMat);
    body.scale.set(1.14, 0.82, 0.92);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    const gillMat = makeVinylMat(0xff6da6, 0.28, 0.85);
    [-1, 1].forEach((side) => {
      [-0.36, 0, 0.36].forEach((ang, idx) => {
        const gp = new THREE.Group();
        gp.position.set(side * 0.92, (1 - idx) * 0.22, -0.02);
        gp.rotation.z = side * (-0.35 + ang);
        const frill = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.4, 8, 12), gillMat);
        frill.rotation.z = side * (Math.PI * 0.5);
        frill.position.x = side * 0.25;
        gp.add(frill);
        bodyGroup.add(gp);
        gills.push(gp);
      });
    });

    // Cute swimming tadpole tail
    const tPivot = new THREE.Group();
    tPivot.position.set(0, -0.1, -0.78);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), pinkMat);
    fin.scale.set(0.32, 0.78, 1.55);
    fin.position.z = -0.36;
    tPivot.add(fin);
    bodyGroup.add(tPivot);
    tail = tPivot;

    const st = buildStarClip();
    st.position.set(0, 0.78, 0.24);
    bodyGroup.add(st);

    face = buildFace(0.84, 0.38, 0.05, 0.14, false);
    bodyGroup.add(face.faceGroup);
  } else if (species === 'octo') {
    bodyMat.transparent = true;
    bodyMat.opacity = 0.92;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.88, 28, 22), bodyMat);
    dome.scale.set(1.02, 0.92, 1.0);
    dome.position.y = 0.16;
    dome.castShadow = true;
    dome.receiveShadow = true;
    bodyGroup.add(dome);

    // 6 curled wavy 3D ribbon tentacles!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tp = new THREE.Group();
      tp.position.set(Math.cos(a) * 0.54, -0.35, Math.sin(a) * 0.5);
      const tent = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.48, 8, 12), i % 2 === 0 ? bodyMat : pinkMat);
      tent.position.y = -0.26;
      tent.castShadow = true;
      tp.add(tent);
      bodyGroup.add(tp);
      tentacles.push(tp);
    }

    // Tilted golden 3D crown with glowing pink gem!
    const crown = new THREE.Group();
    crown.position.set(0.08, 0.95, 0.08);
    crown.rotation.z = -0.18;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.26, 12), makeVinylMat(0xffd94a, 0.16, 1.0));
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const ca = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 8), makeVinylMat(0xffd94a, 0.16, 1.0));
      spike.position.set(Math.cos(ca) * 0.24, 0.2, Math.sin(ca) * 0.24);
      crown.add(spike);
    }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), makeVinylMat(0xff66a3, 0.1, 1.0));
    gem.position.set(0, 0.02, 0.3);
    crown.add(gem);
    bodyGroup.add(crown);

    face = buildFace(0.84, 0.32, 0.18, 0.14, false);
    bodyGroup.add(face.faceGroup);
  } else if (species === 'duck') {
    bodyMat.color.setHex(0xffe98f);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), bodyMat);
    body.scale.set(1.0, 0.94, 0.98);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    // 3 curly head tuft puffs!
    [-0.14, 0, 0.14].forEach((tx, idx) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.16 : 0.12, 12, 10), bodyMat);
      puff.scale.set(0.85, 1.35, 0.85);
      puff.position.set(tx, 0.94 + (idx === 1 ? 0.08 : 0), 0.08);
      puff.rotation.z = -tx * 2;
      bodyGroup.add(puff);
    });

    // Plump orange 3D cartoon duck bill!
    const billMat = makeVinylMat(0xff9c4a, 0.24, 0.88);
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), billMat);
    upper.scale.set(1.22, 0.56, 0.9);
    upper.position.set(0, -0.06, 0.88);
    const lower = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), makeVinylMat(0xff8038, 0.28, 0.8));
    lower.scale.set(1.12, 0.45, 0.8);
    lower.position.set(0, -0.17, 0.84);
    bodyGroup.add(upper, lower);

    // Flapping stubby wings + webbed orange feet!
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyMat);
      wing.scale.set(1.2, 0.72, 0.85);
      wing.position.set(side * 0.88, -0.04, 0);
      wing.castShadow = true;
      bodyGroup.add(wing);
      wings.push(wing);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), billMat);
      foot.scale.set(1.0, 0.46, 1.4);
      foot.position.set(side * 0.34, -0.84, 0.24);
      bodyGroup.add(foot);
    });

    face = buildFace(0.84, 0.34, 0.14, 0.14, false);
    face.smileMouth.visible = false;
    bodyGroup.add(face.faceGroup);
  } else {
    // COTTON CLOUD SHEEP!
    const woolMat = makeVinylMat(0xfff9fc, 0.62, 0.2);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 18), woolMat);
    core.castShadow = true;
    bodyGroup.add(core);

    for (let i = 0; i < 10; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 10);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), woolMat);
      puff.position.set(
        Math.sin(phi) * Math.cos(theta) * 0.62,
        Math.cos(phi) * 0.52,
        Math.sin(phi) * Math.sin(theta) * 0.52 - 0.12
      );
      puff.castShadow = true;
      bodyGroup.add(puff);
    }

    // Warm peeking cream face oval
    const faceOval = new THREE.Mesh(new THREE.SphereGeometry(0.58, 22, 18), makeVinylMat(0xffeedb, 0.35, 0.5));
    faceOval.scale.set(1.08, 0.9, 0.68);
    faceOval.position.set(0, -0.02, 0.56);
    bodyGroup.add(faceOval);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 10), makeVinylMat(0xd9b3a3, 0.4, 0.4));
      ear.rotation.z = side * 1.15;
      ear.position.set(side * 0.68, 0.04, 0.42);
      bodyGroup.add(ear);
      ears.push(ear);
    });

    // 4 stubby cocoa hooves
    const hoofMat = makeMatteMat(0x7c5a67, 0.6);
    [[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.28], [0.36, 0.28]].forEach(([hx, hz]) => {
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.38, 10), hoofMat);
      hoof.position.set(hx, -0.78, hz);
      bodyGroup.add(hoof);
    });

    const st = buildStarClip();
    st.position.set(0.38, 0.86, 0.3);
    bodyGroup.add(st);

    face = buildFace(0.88, 0.26, 0.06, 0.115, true);
    bodyGroup.add(face.faceGroup);
  }

  // Sleepy floating translucent dream bubble (no text letters!)
  const dreamBubble = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 14),
    makeVinylMat(0xccefff, 0.08, 1.0, 0.65)
  );
  dreamBubble.position.set(0.26, -0.05, 0.98);
  dreamBubble.visible = false;
  bodyGroup.add(dreamBubble);

  // Orbiting 3D dizzy stars ring!
  const dizzyRing = new THREE.Group();
  dizzyRing.position.y = 1.24;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), makeVinylMat(i % 2 === 0 ? 0xffdf5e : 0xff8dc4, 0.15, 1.0));
    star.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
    dizzyRing.add(star);
  }
  dizzyRing.visible = false;
  root.add(dizzyRing);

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

export function setPetMood3D(rig: PetRig3D, mood: PetMood, isBlinking: boolean, isDuck: boolean) {
  const closed = mood === 'sleepy' || isBlinking;
  rig.normalEyes.visible = (mood === 'chill' || mood === 'chomp') && !closed;
  rig.happyEyes.visible = mood === 'happy' && !closed;
  rig.sleepyEyes.visible = closed;
  rig.boopEyes.visible = mood === 'boop' && !closed;
  if (!isDuck) {
    rig.openMouth.visible = mood === 'chomp' || mood === 'boop';
    rig.smileMouth.visible = !rig.openMouth.visible;
  }
  rig.dreamBubble.visible = mood === 'sleepy';
}

export function createTreat3D(kind: TreatKind): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'strawberry') {
    const berry = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 18), makeVinylMat(0xff4f7b, 0.18, 0.95));
    berry.rotation.x = Math.PI;
    berry.castShadow = true;
    g.add(berry);
    const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.14, 6), makeVinylMat(0x63e091, 0.3, 0.6));
    leaf.position.y = 0.32;
    g.add(leaf);
  } else if (kind === 'macaron') {
    const shell = makeVinylMat(0xff94c2, 0.3, 0.75);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 12), shell);
    top.scale.set(1, 0.45, 1);
    top.position.y = 0.12;
    top.castShadow = true;
    const bot = top.clone();
    bot.position.y = -0.12;
    const cream = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 18), makeVinylMat(0xfff8ef, 0.45, 0.35));
    g.add(top, cream, bot);
  } else {
    const star = new THREE.Mesh(EXTRUDED_STAR_GEO, makeVinylMat(0xffe066, 0.18, 0.95));
    star.scale.setScalar(1.65);
    star.castShadow = true;
    g.add(star);
  }
  return g;
}

export function createPuddingDome3D(colorHex: number): {
  group: THREE.Group;
  mat: THREE.MeshPhysicalMaterial;
  faceEyesNormal: THREE.Group;
  faceEyesHappy: THREE.Group;
} {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffffff),
    transparent: true,
    opacity: 0.86
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  dome.scale.set(1.18, 0.78, 1.05);
  dome.castShadow = true;
  dome.receiveShadow = true;
  group.add(dome);

  // Scalloped whipped-cream ring around the bottom
  const creamMat = makeVinylMat(0xfff8fb, 0.42, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), creamMat);
    puff.position.set(Math.cos(a) * 2.28, -0.1, Math.sin(a) * 2.02);
    group.add(puff);
  }

  const face = buildFace(2.02, 0.68, 0.65, 0.24, false);
  group.add(face.faceGroup);

  return { group, mat, faceEyesNormal: face.normalEyes, faceEyesHappy: face.happyEyes };
}

export function createCloud3D(colorHex: number): { group: THREE.Group; mat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78, metalness: 0 });
  const specs = [
    [-1.1, 0, 0, 0.85],
    [-0.4, 0.45, 0.1, 1.05],
    [0.5, 0.3, -0.05, 0.95],
    [1.2, -0.05, 0, 0.78],
    [0.1, -0.15, 0.2, 0.92]
  ];
  specs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat);
    m.position.set(x, y, z);
    group.add(m);
  });
  return { group, mat };
}

export function createSkyTexture(theme: ToyTheme3D): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const gctx = c.getContext('2d')!;
  const grad = gctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.55, theme.skyMid);
  grad.addColorStop(1, theme.skyBottom);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
