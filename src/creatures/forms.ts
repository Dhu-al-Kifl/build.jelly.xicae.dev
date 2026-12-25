import * as THREE from 'three';

export const TRANSFORM_FORMS = ['wolf', 'bear', 'dragon', 'shark', 'dino', 'raccoon'] as const;
export type TransformForm = (typeof TRANSFORM_FORMS)[number];

export interface FormAvatar {
  kind: TransformForm;
  root: THREE.Group;
  ears: THREE.Object3D[];
  wings: THREE.Object3D[];
  tail: THREE.Object3D | null;
}

function vinyl(color: number, roughness = 0.24, clearcoat = 0.9): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.04,
    clearcoat,
    clearcoatRoughness: 0.14,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffffff)
  });
}

const PALETTE: Record<TransformForm, { main: number; accent: number; belly: number; eyeGlow: number }> = {
  wolf: { main: 0x525a82, accent: 0x2f3554, belly: 0xdfe4f7, eyeGlow: 0xffe066 },
  bear: { main: 0x6b3f36, accent: 0x3f211c, belly: 0xe6c3a8, eyeGlow: 0xffd166 },
  dragon: { main: 0x7e3788, accent: 0x3b1a4d, belly: 0xff9ec8, eyeGlow: 0xfff078 },
  shark: { main: 0x4b779e, accent: 0x284763, belly: 0xeaf6ff, eyeGlow: 0x8ef5ff },
  dino: { main: 0x3ca385, accent: 0xffc847, belly: 0xe8ffd6, eyeGlow: 0xfff078 },
  raccoon: { main: 0x746d7a, accent: 0x2a2433, belly: 0xefeaf2, eyeGlow: 0xffe066 }
};

/**
 * Playable mischievous "bad animal" 3rd-person vinyl toy transformation avatars!
 * Faces -Z by default so camera sits behind looking down the meadow.
 */
export function buildFormAvatar(kind: TransformForm): FormAvatar {
  const pal = PALETTE[kind];
  const root = new THREE.Group();
  const mainMat = vinyl(pal.main);
  const accentMat = vinyl(pal.accent, 0.28, 0.72);
  const bellyMat = vinyl(pal.belly, 0.34, 0.6);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fangMat = vinyl(0xfffdf2, 0.14, 1.0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: pal.eyeGlow });

  const ears: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let tail: THREE.Object3D | null = null;

  // Chubby heroic-mischievous body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 22, 18), mainMat);
  body.scale.set(1.04, 0.96, 1.12);
  root.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bellyMat);
  belly.scale.set(1.0, 0.85, 0.45);
  belly.position.set(0, -0.22, -0.78);
  root.add(belly);

  // Cute chunky paws / feet
  [-1, 1].forEach((side) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), accentMat);
    foot.scale.set(1.05, 0.65, 1.35);
    foot.position.set(side * 0.44, -0.82, -0.05);
    root.add(foot);
  });

  // Mischievous glowing eyes & little fangs facing -Z!
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), accentMat);
    eye.scale.set(0.95, 1.1, 0.6);
    eye.position.set(side * 0.36, 0.24, -0.94);
    root.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
    glint.position.set(side * 0.33, 0.27, -1.03);
    root.add(glint);
    // Cheeky furrowed brow!
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), accentMat);
    brow.rotation.z = side * 0.42 + Math.PI * 0.5;
    brow.position.set(side * 0.35, 0.46, -0.92);
    root.add(brow);
    // Cute tiny fang poking down
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(side * 0.18, -0.1, -1.02);
    root.add(fang);
  });

  // Snout
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bellyMat);
  snout.scale.set(1.22, 0.78, 0.85);
  snout.position.set(0, -0.02, -0.98);
  root.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
  nose.position.set(0, 0.08, -1.16);
  root.add(nose);

  if (kind === 'wolf' || kind === 'raccoon') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 8), mainMat);
      ear.position.set(side * 0.52, 0.94, -0.08);
      ear.rotation.z = -side * 0.22;
      root.add(ear);
      ears.push(ear);
    });
    if (kind === 'raccoon') {
      const mask = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.82, 6, 10), accentMat);
      mask.rotation.z = Math.PI * 0.5;
      mask.scale.set(1, 1, 0.4);
      mask.position.set(0, 0.24, -0.9);
      root.add(mask);
    }
    const tGroup = new THREE.Group();
    const baseTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 8, 12), mainMat);
    baseTail.rotation.x = -Math.PI * 0.35;
    baseTail.position.set(0, 0.18, 0.5);
    tGroup.add(baseTail);
    if (kind === 'raccoon') {
      [0.25, 0.58].forEach((zOff) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 8, 16), accentMat);
        ring.position.set(0, 0.12 + zOff * 0.4, zOff);
        tGroup.add(ring);
      });
    } else {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), whiteMat);
      tip.position.set(0, 0.42, 0.84);
      tGroup.add(tip);
    }
    tGroup.position.set(0, -0.18, 0.86);
    root.add(tGroup);
    tail = tGroup;
  } else if (kind === 'bear') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mainMat);
      ear.position.set(side * 0.62, 0.82, -0.05);
      root.add(ear);
      ears.push(ear);
    });
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), accentMat);
    nub.position.set(0, -0.22, 1.02);
    root.add(nub);
    tail = nub;
  } else if (kind === 'dragon') {
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 8), vinyl(0xffcc4d, 0.16, 1.0));
      horn.position.set(side * 0.4, 0.96, 0.04);
      horn.rotation.set(0.25, 0, -side * 0.3);
      root.add(horn);
      ears.push(horn);

      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.56), accentMat);
      wing.position.set(side * 1.15, 0.25, 0.25);
      wing.rotation.z = side * 0.25;
      root.add(wing);
      wings.push(wing);
    });
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.18, 8), mainMat);
    dTail.rotation.x = Math.PI * 0.42;
    dTail.position.set(0, -0.25, 1.24);
    root.add(dTail);
    tail = dTail;
  } else if (kind === 'shark') {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 6), accentMat);
    fin.scale.set(0.36, 1.0, 1.25);
    fin.position.set(0, 1.06, 0.18);
    fin.rotation.x = -0.35;
    root.add(fin);
    [-1, 1].forEach((side) => {
      const flipper = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), mainMat);
      flipper.scale.set(0.38, 1.0, 1.0);
      flipper.rotation.z = side * 1.2;
      flipper.position.set(side * 0.96, -0.1, 0.1);
      root.add(flipper);
      wings.push(flipper);
    });
    const sTail = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 6), accentMat);
    sTail.scale.set(0.32, 1.0, 1.3);
    sTail.rotation.x = Math.PI * 0.45;
    sTail.position.set(0, -0.04, 1.28);
    root.add(sTail);
    tail = sTail;
  } else if (kind === 'dino') {
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 6), accentMat);
      sp.position.set(0, 0.96 - k * 0.22, -0.15 + k * 0.34);
      sp.rotation.x = 0.25 + k * 0.2;
      root.add(sp);
    }
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.25, 10), mainMat);
    dTail.rotation.x = Math.PI * 0.42;
    dTail.position.set(0, -0.22, 1.22);
    root.add(dTail);
    tail = dTail;
  }

  return { kind, root, ears, wings, tail };
}
