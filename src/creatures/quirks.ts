import * as THREE from 'three';

const SCARF_COLORS = [0xff729c, 0xffa85c, 0x6cdcb8, 0x9980ff, 0xffe066];

/**
 * Adorable tiny knitted winter scarf worn around every mob's chin in December/winter!
 */
export function buildWinterScarf(index: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: SCARF_COLORS[index % SCARF_COLORS.length], roughness: 0.72 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 8, 20), mat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.32;
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 6, 8), mat);
  tail.position.set(0.45, -0.52, 0.54);
  tail.rotation.set(0.32, 0, -0.35);
  g.add(ring, tail);
  return g;
}

/**
 * Adds a grounded soft contact shadow circle underneath chunk trees & bushes
 * so every shape feels physically planted in the meadow.
 */
export function buildContactShadowMat(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: 0x52315c,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
}

export interface QuirkContext {
  species: string;
  x: number;
  z: number;
  groundY: number;
  prevGroundY: number;
  px: number;
  pz: number;
  heading: number;
  time: number;
  dt: number;
  calmness: number;
  nearestBall: { x: number; z: number } | null;
  onFrogCroak: () => void;
  onGhostVanish: () => void;
}

export interface QuirkResult {
  nudgeX: number;
  nudgeZ: number;
  extraLift: number;
  bellySlide: boolean;
  sleepy: boolean;
  hideGhost: boolean;
  pollen: boolean;
}

const frogTimers = new Map<number, number>();
const ghostHideTimers = new Map<number, number>();
const pandaNapTimers = new Map<number, number>();

export function stepSpeciesQuirk(index: number, ctx: QuirkContext): QuirkResult {
  const res: QuirkResult = {
    nudgeX: 0,
    nudgeZ: 0,
    extraLift: 0,
    bellySlide: false,
    sleepy: false,
    hideGhost: false,
    pollen: false
  };

  if (ctx.species === 'ghost') {
    // Peeks mischievously — vanishes with a giggle if the player looks straight at it!
    const hideLeft = Math.max(0, (ghostHideTimers.get(index) ?? 0) - ctx.dt);
    ghostHideTimers.set(index, hideLeft);
    if (hideLeft > 0) {
      res.hideGhost = true;
    } else {
      const dx = ctx.x - ctx.px;
      const dz = ctx.z - ctx.pz;
      const d = Math.hypot(dx, dz);
      const fx = -Math.sin(ctx.heading);
      const fz = -Math.cos(ctx.heading);
      const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 0;
      if (d < 8.5 && dot > 0.94 && Math.random() < 0.012) {
        ghostHideTimers.set(index, 1.8);
        ctx.onGhostVanish();
        res.hideGhost = true;
      }
    }
  } else if (ctx.species === 'panda') {
    // Randomly nods off mid-walk & naps peacefully (especially during calm watching!)
    const nap = pandaNapTimers.get(index) ?? 0;
    if (nap > 0) {
      pandaNapTimers.set(index, nap - ctx.dt);
      res.sleepy = true;
      // Gently roll downhill while napping!
      if (ctx.groundY < ctx.prevGroundY) res.bellySlide = true;
    } else if (Math.random() < (ctx.calmness > 0.5 ? 0.004 : 0.0012)) {
      pandaNapTimers.set(index, 4.2 + Math.random() * 2.5);
    }
  } else if (ctx.species === 'penguin') {
    // Joyfully belly-slides downhill on every rolling slope!
    if (ctx.prevGroundY - ctx.groundY > 0.008) {
      res.bellySlide = true;
      res.extraLift = -0.14;
    }
  } else if (ctx.species === 'fox' && ctx.nearestBall) {
    // Sneaks toward nearby soccer balls to steal/dribble them away!
    const dx = ctx.nearestBall.x - ctx.x;
    const dz = ctx.nearestBall.z - ctx.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.8 && d < 14) {
      res.nudgeX = (dx / d) * 3.1 * ctx.dt;
      res.nudgeZ = (dz / d) * 3.1 * ctx.dt;
    }
  } else if (ctx.species === 'frog') {
    // Croaks softly when hopping in low meadow ponds!
    const cd = Math.max(0, (frogTimers.get(index) ?? 0) - ctx.dt);
    frogTimers.set(index, cd);
    if (ctx.groundY < -0.25 && cd <= 0) {
      res.extraLift = 0.45;
      frogTimers.set(index, 3.8 + Math.random() * 4.0);
      ctx.onFrogCroak();
    }
  } else if (ctx.species === 'bee') {
    // Figure-8 pollinating flutter leaving golden dust!
    res.nudgeX = Math.cos(ctx.time * 1.4 + index) * 0.9 * ctx.dt;
    res.nudgeZ = Math.sin(ctx.time * 2.8 + index) * 0.7 * ctx.dt;
    res.pollen = Math.random() < 0.08;
  }

  return res;
}
