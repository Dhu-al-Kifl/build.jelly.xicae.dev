import * as THREE from 'three';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface ClockAtmosphere {
  hour: number;
  season: Season;
  phase: DayPhase;
  /** Suggested real-time theme index (0=cotton, 1=peach, 2=matcha, 3=starlight). */
  themeIdx: number;
  /** How strongly to blend real-time lighting (subtle during day, vivid at night/dawn/dusk). */
  nightWeight: number;
}

export function getClockAtmosphere(date = new Date()): ClockAtmosphere {
  const hour = date.getHours() + date.getMinutes() / 60;
  const month = date.getMonth(); // 0=Jan .. 11=Dec

  let season: Season = 'spring';
  if (month >= 2 && month <= 4) season = 'spring';
  else if (month >= 5 && month <= 7) season = 'summer';
  else if (month >= 8 && month <= 10) season = 'autumn';
  else season = 'winter';

  let phase: DayPhase = 'day';
  let themeIdx = 0;
  let nightWeight = 0.25;
  if (hour >= 5 && hour < 8.5) {
    phase = 'dawn';
    themeIdx = 2; // misty matcha morning
    nightWeight = 0.45;
  } else if (hour >= 8.5 && hour < 16.5) {
    phase = 'day';
    themeIdx = 0; // bright cotton candy
    nightWeight = 0.15;
  } else if (hour >= 16.5 && hour < 20) {
    phase = 'dusk';
    themeIdx = 1; // warm peach golden hour
    nightWeight = 0.52;
  } else {
    phase = 'night';
    themeIdx = 3; // velvety starlight 2AM sanctuary
    nightWeight = 0.85;
  }
  return { hour, season, phase, themeIdx, nightWeight };
}

export interface SkyWonders {
  group: THREE.Group;
  update(time: number, dt: number, px: number, pz: number, darkMix: number, season: Season): void;
}

/**
 * Seasonal particles (cherry petals / fireflies / maple leaves / December snow),
 * a dreamy Aurora ribbon during twilight, a distant rainbow arc, and a slow translucent sky-whale/jellyfish!
 */
export function createSkyWonders(scene: THREE.Scene, season: Season): SkyWonders {
  const group = new THREE.Group();
  scene.add(group);

  // 1. Seasonal falling/drifting particles (zero GC, single Points draw call!)
  const count = 160;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = Math.random() * 18;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const seasonColor =
    season === 'winter' ? 0xffffff : season === 'spring' ? 0xffbedb : season === 'autumn' ? 0xffa65c : 0xfff08a;
  const pMat = new THREE.PointsMaterial({
    color: seasonColor,
    size: season === 'winter' ? 0.24 : season === 'summer' ? 0.28 : 0.22,
    transparent: true,
    opacity: season === 'summer' ? 0.85 : 0.78,
    depthWrite: false
  });
  const particles = new THREE.Points(pGeo, pMat);
  group.add(particles);

  // 2. Soft Aurora ribbon (shimmers high overhead during night/starlight!)
  const auroraMat = new THREE.MeshBasicMaterial({
    color: 0x8ef5dc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    fog: false,
    depthWrite: false
  });
  const auroraGeo = new THREE.PlaneGeometry(86, 12, 24, 1);
  const aurora = new THREE.Mesh(auroraGeo, auroraMat);
  aurora.position.set(0, 28, -64);
  aurora.rotation.x = 0.25;
  group.add(aurora);

  // 3. Soft translucent pastel Rainbow Arc (appears gracefully across daytime horizon!)
  const rainbowGroup = new THREE.Group();
  const rCols = [0xffa3c8, 0xffd08f, 0xfff199, 0x9ef5cf, 0xa8d8ff];
  rCols.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(42 - i * 1.15, 0.45, 6, 48, Math.PI),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, fog: false, depthWrite: false })
    );
    rainbowGroup.add(arc);
  });
  rainbowGroup.position.set(16, -2, -68);
  rainbowGroup.rotation.y = -0.22;
  group.add(rainbowGroup);

  // 4. Slow dreamy translucent Sky-Jellyfish gliding lazily through the clouds!
  const whale = new THREE.Group();
  const jellyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b8ff,
    roughness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.48,
    fog: false,
    depthWrite: false
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(3.8, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), jellyMat);
  bell.scale.set(1.2, 0.85, 1.0);
  whale.add(bell);
  const tails: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 5.2, 6, 8), jellyMat);
    t.position.set(Math.cos(ang) * 2.1, -3.2, Math.sin(ang) * 2.1);
    whale.add(t);
    tails.push(t);
  }
  whale.position.set(-28, 22, -52);
  group.add(whale);

  return {
    group,
    update(time: number, dt: number, px: number, pz: number, darkMix: number, curSeason: Season) {
      group.position.set(px, 0, pz);

      // Update seasonal particle drift
      const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        let z = posAttr.getZ(i);
        const ph = phases[i];
        if (curSeason === 'summer') {
          // Gentle firefly hover
          x += Math.sin(time * 0.7 + ph) * 0.5 * dt;
          y += Math.cos(time * 0.9 + ph * 1.3) * 0.35 * dt;
          z += Math.cos(time * 0.6 + ph) * 0.5 * dt;
          if (y < 0.8) y = 10;
          if (y > 14) y = 2.0;
        } else {
          // Snow / cherry petals / autumn leaves gently drifting down
          const fall = curSeason === 'winter' ? 1.1 : 0.78;
          x += Math.sin(time * 0.8 + ph) * 0.85 * dt;
          y -= fall * dt;
          z += Math.cos(time * 0.5 + ph) * 0.55 * dt;
          if (y < -0.5) {
            y = 17.5;
            x = (Math.random() - 0.5) * 44;
            z = (Math.random() - 0.5) * 44;
          }
        }
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;

      // Aurora ripples in twilight/night
      const aPos = auroraGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < aPos.count; i++) {
        const ax = aPos.getX(i);
        aPos.setZ(i, Math.sin(ax * 0.09 + time * 0.55) * 4.5);
      }
      aPos.needsUpdate = true;
      auroraMat.opacity = Math.max(0, (darkMix - 0.2) * 0.38);
      auroraMat.color.setHSL(0.46 + Math.sin(time * 0.25) * 0.14, 0.75, 0.72);

      // Rainbow softly shines during brighter daylight
      rainbowGroup.visible = darkMix < 0.55;
      rainbowGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.opacity = (1 - darkMix * 1.4) * 0.2;
        }
      });

      // Sky-jellyfish drifts peacefully in a huge wide loop
      const wa = time * 0.055;
      whale.position.set(Math.sin(wa) * 52, 21 + Math.sin(time * 0.45) * 2.2, -Math.cos(wa) * 52);
      whale.rotation.y = wa;
      const pulse = 1 + Math.sin(time * 1.1) * 0.09;
      bell.scale.set(1.2 * pulse, 0.85 / pulse, 1.0 * pulse);
      tails.forEach((t, i) => {
        t.rotation.x = Math.sin(time * 1.3 + i) * 0.22;
      });
    }
  };
}
