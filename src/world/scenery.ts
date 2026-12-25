import * as THREE from 'three';
import { worldHeight } from './terrain';
import type { Season } from './atmosphere';

export const POND_LEVEL = -0.52;

export interface SceneryHandle {
  update(time: number, px: number, pz: number, season: Season, darkMix: number, biome?: number): void;
}

/**
 * Storybook diorama depth layers:
 * 1. Continuous shimmering pastel jelly-water / glowing volcanic lava plane filling terrain hollows.
 * 2. Swaying wind-grass tufts rippling softly around the player's rolling hills.
 * 3. One giant hazy floating sky-island + sleepy moon-arch silhouette drifting far on the horizon.
 */
export function createStorybookScenery(scene: THREE.Scene, season: Season): SceneryHandle {
  // 1. Pastel reflective jelly-pond / glowing lava plane following player XZ
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: season === 'winter' ? 0xd9efff : 0x89d6eb,
    roughness: season === 'winter' ? 0.14 : 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.78,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  });
  const waterGeo = new THREE.PlaneGeometry(170, 170, 1, 1);
  waterGeo.rotateX(-Math.PI * 0.5);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = POND_LEVEL;
  scene.add(water);

  // 2. Swaying wind-grass / petal tuft field (single GPU-friendly InstancedMesh!)
  const grassCount = 180;
  const bladeGeo = new THREE.ConeGeometry(0.06, 0.42, 4);
  bladeGeo.translate(0, 0.21, 0);
  const grassColor =
    season === 'winter' ? 0xebf4ff : season === 'autumn' ? 0xe6ad70 : season === 'spring' ? 0x8fd4ae : 0x7fd1a3;
  const grassMat = new THREE.MeshStandardMaterial({ color: grassColor, roughness: 0.7 });
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const grassOffsets: { ox: number; oz: number; phase: number; sc: number }[] = [];
  for (let i = 0; i < grassCount; i++) {
    grassOffsets.push({
      ox: (Math.random() - 0.5) * 48,
      oz: (Math.random() - 0.5) * 48,
      phase: Math.random() * Math.PI * 2,
      sc: 0.75 + Math.random() * 0.85
    });
  }
  scene.add(grass);
  const dummy = new THREE.Object3D();

  // 3. Distant hazy Floating Sky Island + Sleepy Moon-Arch Silhouette!
  const skyIsland = new THREE.Group();
  const islandMat = new THREE.MeshStandardMaterial({ color: 0xc2b0d4, roughness: 0.85, fog: false, transparent: true, opacity: 0.72 });
  const baseCone = new THREE.Mesh(new THREE.ConeGeometry(16, 18, 12), islandMat);
  baseCone.rotation.x = Math.PI;
  baseCone.position.y = -9;
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(16, 15.6, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0x8dc9b2, roughness: 0.8, fog: false, transparent: true, opacity: 0.76 }));
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(8.5, 1.35, 8, 28, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffeef8, fog: false, transparent: true, opacity: 0.65 })
  );
  arch.position.y = 1.0;
  skyIsland.add(baseCone, topCap, arch);
  scene.add(skyIsland);

  return {
    update(time: number, px: number, pz: number, curSeason: Season, darkMix: number, biome = 0) {
      water.position.set(px, POND_LEVEL + Math.sin(time * 0.85) * 0.035, pz);
      const isLava = biome === 4;
      const isIce = biome === 5;
      if (isLava) {
        const pulse = 0.8 + Math.sin(time * 2.2) * 0.2;
        waterMat.color.setHex(0xff5214);
        waterMat.emissive.setHex(0xff3800);
        waterMat.emissiveIntensity = 0.75 * pulse;
        waterMat.opacity = 0.94;
        grassMat.color.setHex(0x47282e);
      } else if (isIce) {
        waterMat.color.setHex(0xa8dcfa);
        waterMat.emissive.setHex(0x000000);
        waterMat.emissiveIntensity = 0;
        waterMat.opacity = 0.86;
        grassMat.color.setHex(0xd6ebfa);
      } else {
        waterMat.color.setHex(darkMix > 0.5 ? 0x524894 : biome === 1 ? 0x99cbd9 : 0x84d9ec);
        waterMat.emissive.setHex(0x000000);
        waterMat.emissiveIntensity = 0;
        waterMat.opacity = 0.74;
        grassMat.color.setHex(
          curSeason === 'winter' ? 0xdbe8f5 : biome === 1 ? 0xd9a86c : biome === 2 ? 0x62ab87 : 0x7fd1a3
        );
      }

      // Wrap grass tufts smoothly onto rolling hills around the player
      const baseCellX = Math.floor(px / 48) * 48;
      const baseCellZ = Math.floor(pz / 48) * 48;
      for (let i = 0; i < grassCount; i++) {
        const g = grassOffsets[i];
        let wx = baseCellX + g.ox;
        let wz = baseCellZ + g.oz;
        while (wx - px > 24) wx -= 48;
        while (wx - px < -24) wx += 48;
        while (wz - pz > 24) wz -= 48;
        while (wz - pz < -24) wz += 48;
        const gy = worldHeight(wx, wz);
        if (gy < POND_LEVEL + 0.06) {
          dummy.scale.setScalar(0);
        } else {
          dummy.position.set(wx, gy - 0.02, wz);
          dummy.rotation.set(
            Math.sin(time * 1.4 + g.phase + wx * 0.2) * 0.22,
            g.phase,
            Math.cos(time * 1.2 + g.phase + wz * 0.2) * 0.16
          );
          dummy.scale.setScalar(g.sc);
        }
        dummy.updateMatrix();
        grass.setMatrixAt(i, dummy.matrix);
      }
      grass.instanceMatrix.needsUpdate = true;

      // Distant sky-island slowly drifts high across the horizon
      const ia = time * 0.018 + 0.6;
      skyIsland.position.set(px + Math.sin(ia) * 86, 26 + Math.sin(time * 0.35) * 1.6, pz - Math.cos(ia) * 86);
      skyIsland.rotation.y = ia + 0.4;
      islandMat.color.setHex(isLava ? 0x3b1f26 : darkMix > 0.5 ? 0x4c3f75 : 0xcfbce0);
    }
  };
}
