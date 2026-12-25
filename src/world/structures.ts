import * as THREE from 'three';

export type StructureKind = 'torii' | 'obelisk' | 'ruin_arch' | 'monolith' | 'crystal' | 'brazier';

/**
 * Monumental, tasteful architectural structures inspired by Journey, Ghibli & Monument Valley.
 * Pooled per chunk to give the open world awe-inspiring silhouettes adults love exploring.
 */
export function buildStructure(kind: StructureKind): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'torii') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb83b43, roughness: 0.56, metalness: 0.05 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x262129, roughness: 0.45, metalness: 0.15 });
    [-2.4, 2.4].forEach((x) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 12), woodMat);
      pillar.position.set(x, 3.1, 0);
      g.add(pillar);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.6, 12), capMat);
      base.position.set(x, 0.3, 0);
      g.add(base);
    });
    const crossLow = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 0.46), woodMat);
    crossLow.position.y = 4.9;
    const crossHigh = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.55, 0.68), capMat);
    crossHigh.position.y = 6.15;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.2), capMat);
    plaque.position.y = 5.45;
    g.add(crossLow, crossHigh, plaque);
  } else if (kind === 'obelisk') {
    // Volcanic Nether obsidian spire with glowing molten magma rune ring!
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x1e1624, roughness: 0.32, metalness: 0.35 });
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5e1a });
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.55, 9.2, 6), rockMat);
    spire.position.y = 4.6;
    g.add(spire);
    [2.1, 4.4, 6.6].forEach((y, i) => {
      const rune = new THREE.Mesh(new THREE.TorusGeometry(1.3 - i * 0.28, 0.085, 6, 6), lavaMat);
      rune.rotation.x = Math.PI * 0.5;
      rune.position.y = y;
      g.add(rune);
    });
    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xffae34 }));
    ember.position.y = 10.2;
    ember.name = 'ember';
    g.add(ember);
  } else if (kind === 'ruin_arch') {
    // Weathered mossy stone sanctuary colonnade arch
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a96, roughness: 0.82, metalness: 0.02 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x5d8c73, roughness: 0.88 });
    [-2.8, 2.8].forEach((x, idx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.4, 1.0), stoneMat);
      col.position.set(x, 2.7, 0);
      g.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.35), mossMat);
      cap.position.set(x, idx === 0 ? 5.55 : 5.4, 0);
      g.add(cap);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 1.2), stoneMat);
    lintel.position.y = 5.8;
    const broken = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 1.1), mossMat);
    broken.position.set(-1.6, 6.45, 0.1);
    broken.rotation.z = -0.06;
    g.add(lintel, broken);
  } else if (kind === 'monolith') {
    // Mysterious hovering Monument-Valley halo monolith
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b3552, roughness: 0.42, metalness: 0.25 });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd584 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 1.1, 8), slateMat);
    base.position.y = 0.55;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.8, 0.72), slateMat);
    slab.position.y = 4.6;
    slab.name = 'slab';
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.12, 8, 36), goldMat);
    halo.position.y = 5.1;
    halo.name = 'halo';
    g.add(base, slab, halo);
  } else if (kind === 'crystal') {
    // Translucent alpine quartz spire cluster
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0x99e6ff,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84
    });
    const specs: [number, number, number, number, number][] = [
      [0, 3.2, 0, 0.88, 6.4],
      [-1.1, 1.9, 0.5, 0.62, 3.8],
      [1.0, 2.2, -0.4, 0.66, 4.4],
      [0.3, 1.3, 1.0, 0.5, 2.6]
    ];
    specs.forEach(([x, y, z, r, h], i) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), iceMat);
      shard.position.set(x, y, z);
      shard.rotation.z = (i - 1.5) * 0.14;
      if (i === 0) shard.name = 'crystalCore';
      g.add(shard);
    });
  } else {
    // Warm glowing stone brazier lantern beacon
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b4252, roughness: 0.72 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 2.1, 8), stoneMat);
    stand.position.y = 1.05;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.58, 0.65, 8), stoneMat);
    bowl.position.y = 2.3;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), glowMat);
    flame.position.y = 3.15;
    flame.name = 'flame';
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.9, 6), stoneMat);
    roof.position.y = 4.25;
    g.add(stand, bowl, flame, roof);
  }

  return g;
}
