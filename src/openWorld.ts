import * as T from 'three';
import { CalmAudio } from './audio';
import { FxManager3D } from './fx';
import { createPet3D, createSkyTexture, createTreat3D, setPetMood3D, type PetRig3D } from './models';
import {
  KEEPSAKES,
  buildBubblePrison,
  buildCreamPie,
  buildCreamSplat,
  buildKeepsakeMesh,
  buildPawSparkles,
  buildPlayerPaws,
  buildSkyProps,
  type Keepsake
} from './props';
import { album, species as coreSpecies } from './rally';
import { THEMES_3D as themes } from './themes';
import { EXTRA_SPECIES, createExtraMob } from './creatures/mobs';
import { TRANSFORM_FORMS, buildFormAvatar, type FormAvatar, type TransformForm } from './creatures/forms';
import { buildWinterScarf, stepSpeciesQuirk } from './creatures/quirks';
import { createSkyWonders, getClockAtmosphere } from './world/atmosphere';
import { createChunkWorld } from './world/chunks';
import { Director, lerpAngle } from './world/director';
import {
  BIOME_RING_COLORS,
  createCampfire,
  createEventDirector,
  createPortalChoice,
  createShrineChoice,
  createWishOrbs,
  placePortalChoice,
  placeShrineChoice,
  type WorldEventKind
} from './world/events';
import { buildHomeTree, loadMemory } from './world/memory';
import { POND_LEVEL, createStorybookScenery } from './world/scenery';
import { kickBallTowardGoal, nudgeBall, updateSoccerHub } from './world/soccer';
import { findBiomeOffset, setBiomeShift, worldBiomeBlend, worldHeight } from './world/terrain';

const canvas = document.querySelector('canvas')!;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const camera = new T.PerspectiveCamera(68, 1, 0.08, 136);
const scene = new T.Scene();
scene.add(camera);

const fx = new FxManager3D(scene);
const audio = new CalmAudio();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clock = getClockAtmosphere();
const mem = loadMemory();

// Sky gradient + blended lighting + far parallax clouds/moon/stars + seasonal wonders
const fog = new T.Fog(themes[0].fogColor, 26, 92);
scene.fog = fog;
const skies = themes.map((t) => createSkyTexture(t).image as HTMLCanvasElement);
const gradCanvas = document.createElement('canvas');
gradCanvas.width = 4;
gradCanvas.height = 512;
const gradCtx = gradCanvas.getContext('2d')!;
const skyTex = new T.CanvasTexture(gradCanvas);
skyTex.colorSpace = T.SRGBColorSpace;
scene.background = skyTex;

const ambient = new T.HemisphereLight(themes[0].hemiSky, themes[0].hemiGround, 1.65);
const sun = new T.DirectionalLight(themes[0].keyColor, 1.85);
sun.position.set(14, 24, 10);
scene.add(ambient, sun);

const skyProps = buildSkyProps(scene);
const skyWonders = createSkyWonders(scene, clock.season);
const scenery = createStorybookScenery(scene, clock.season);
const homeTree = buildHomeTree(scene, mem);
const eventDirector = createEventDirector(16);
const portalChoice = createPortalChoice(scene);
const shrineChoice = createShrineChoice(scene);
const campfire = createCampfire(scene);
const wishOrbs = createWishOrbs(scene, 6);
const spotlightIdx = Math.floor(Math.random() * 7);
let portalFlash = 0;

let darkMix = 0;
let cloudHex = 0xffffff;
let currentBiome = 0;
let baseFov = 66;
let lastSkyKey = -1;
const tmpCol = new T.Color();

function updateAtmosphere(wx: number, wz: number) {
  const { a, b, mix } = worldBiomeBlend(wx, wz);
  currentBiome = mix > 0.5 ? b : a;
  const step = Math.round(mix * 40);
  const key = a * 1000 + b * 100 + step;
  if (key === lastSkyKey) return;
  lastSkyKey = key;
  gradCtx.globalAlpha = 1;
  gradCtx.drawImage(skies[a], 0, 0);
  gradCtx.globalAlpha = step / 40;
  gradCtx.drawImage(skies[b], 0, 0);
  skyTex.needsUpdate = true;
  const biomeDark = (themes[a].isDark ? 1 : 0) * (1 - mix) + (themes[b].isDark ? 1 : 0) * mix;
  darkMix = Math.min(1, biomeDark + (clock.phase === 'night' && currentBiome < 3 ? 0.35 : 0));
  cloudHex = mix > 0.5 ? themes[b].cloudColor : themes[a].cloudColor;
  fog.color.setHex(themes[a].fogColor).lerp(tmpCol.setHex(themes[b].fogColor), mix);
  ambient.color.setHex(themes[a].hemiSky).lerp(tmpCol.setHex(themes[b].hemiSky), mix);
  ambient.groundColor.setHex(themes[a].hemiGround).lerp(tmpCol.setHex(themes[b].hemiGround), mix);
  sun.color.setHex(themes[a].keyColor).lerp(tmpCol.setHex(themes[b].keyColor), mix);
}

function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  baseFov = camera.aspect < 0.72 ? 78 : 65;
  camera.fov = baseFov;
  camera.updateProjectionMatrix();
}
fit();
window.addEventListener('resize', fit);
document.addEventListener('fullscreenchange', () => requestAnimationFrame(fit));
window.visualViewport?.addEventListener('resize', fit);

// 1st-person cute mischievous demon hands + sparkles
const paws = buildPlayerPaws();
const sparkL = buildPawSparkles();
const sparkR = buildPawSparkles();
paws.left.add(sparkL);
paws.right.add(sparkR);
camera.add(paws.group);

// 3rd-person mischievous "bad animal" transformation avatars (pooled, zero runtime alloc!)
const formMap = new Map<TransformForm, FormAvatar>();
for (const kind of TRANSFORM_FORMS) {
  const av = buildFormAvatar(kind);
  av.root.visible = false;
  scene.add(av.root);
  formMap.set(kind, av);
}
let activeForm: FormAvatar | null = null;
let pendingForm: TransformForm | null = null;
let transformCharge = 0; // Smooth 0.9s anticipation buildup before transforming!
let formTimer = 0;
let formCooldown = 78 + Math.random() * 42; // Rare, special moment!
let camBlend = 0; // 0 = 1st-person demon hands, 1 = 3rd-person follow cam!
let formIdx = Math.floor(Math.random() * TRANSFORM_FORMS.length);
let idleTime = 0;
let calmness = 0; // 0 = lively playful chaos, 1 = serene calm watch mode!
let motifTimer = 18;
let welcomeTimer = mem.returningAfterLongAway ? 3.8 : 0;

// Soft overlays (ZERO text!)
const smudge = document.createElement('div');
smudge.className = 'smudge';
smudge.setAttribute('aria-hidden', 'true');
const feverGlow = document.createElement('div');
feverGlow.className = 'fever-glow';
feverGlow.setAttribute('aria-hidden', 'true');
document.body.append(smudge, feverGlow);

// Unified infinite procedural chunk world!
const world = createChunkWorld(scene, Math.floor(Math.random() * 99999));
const director = new Director();
const memories = album();

// 15 lively mobs: 7 core companions + 8 brand-new wild species!
const sphereGeo = new T.SphereGeometry(1, 10, 8);
const shadeGeo = new T.CircleGeometry(1, 16);
const centerMat = new T.MeshStandardMaterial({ color: 0xffdd64 });
const blossomColors = [0xff5898, 0xffa351, 0x8063f6, 0x4bcfbd, 0xff7262, 0x6cbfff, 0xed74ff];
const wildColors = [0x8ee8a6, 0x5c729c, 0xffc78a, 0xff9b66, 0xf7f5fa, 0xffe066, 0x70d9b8, 0xdfd4ff];

interface MobEntity {
  rig: PetRig3D;
  shade: T.Mesh;
  species: string;
  isCore: boolean;
  flower: T.Group;
  hatSlot: T.Group;
  pieSplat: T.Group;
  bubblePrison: T.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  size: number;
  orbitAngle: number;
  orbitRadius: number;
  wanderTimer: number;
  boop: number;
  chew: number;
  tease: number;
  lastTap: number;
  tapCount: number;
  pancake: number;
  tumble: number;
  tumbleDir: number;
  dizzy: number;
  pied: number;
  zoomie: number;
  floatBubble: number;
  lookBack: number;
  lookBackTimer: number;
  scared: number;
  isFlying: boolean;
  prevGroundY: number;
}

function attachHat(slot: T.Group, hat: Keepsake) {
  while (slot.children.length) slot.remove(slot.children[0]);
  slot.add(buildKeepsakeMesh(hat));
}

const mobs: MobEntity[] = [];

coreSpecies.forEach((sp, i) => {
  const rig = createPet3D(sp, themes[0].petColors[i % themes[0].petColors.length]);
  const shade = new T.Mesh(shadeGeo, new T.MeshBasicMaterial({ color: 0x5d3266, transparent: true, opacity: 0.22 }));
  shade.rotation.x = -Math.PI * 0.5;
  const flower = new T.Group();
  const petalMat = new T.MeshStandardMaterial({ color: blossomColors[i % blossomColors.length] });
  for (let j = 0; j < 6; j++) {
    const p = new T.Mesh(sphereGeo, j === 5 ? centerMat : petalMat);
    const a = j * Math.PI * 0.4;
    if (j < 5) p.position.set(0.2 * Math.sin(a), 0.2 * Math.cos(a), 0);
    else p.position.z = 0.11;
    p.scale.set(0.145, 0.145, 0.095);
    flower.add(p);
  }
  flower.position.set(0.68, 0.85, 0.68);
  flower.visible = memories.flowers.has(sp);
  const hatSlot = new T.Group();
  const savedHat = memories.hats.get(sp);
  if (savedHat) attachHat(hatSlot, savedHat as Keepsake);
  const pieSplat = buildCreamSplat();
  const bubblePrison = buildBubblePrison();
  rig.root.add(flower, hatSlot, pieSplat, bubblePrison);
  if (clock.season === 'winter') rig.root.add(buildWinterScarf(i));
  scene.add(rig.root, shade);

  const ang = (i / coreSpecies.length) * Math.PI * 2;
  const rad = 5.5 + (i % 3) * 2.4;
  const mx = Math.sin(ang) * rad;
  const mz = -Math.cos(ang) * rad - 4;
  mobs.push({
    rig,
    shade,
    species: sp,
    isCore: true,
    flower,
    hatSlot,
    pieSplat,
    bubblePrison,
    x: mx,
    z: mz,
    vx: 0,
    vz: 0,
    heading: Math.PI,
    size: 0.68 + (i % 3) * 0.05,
    orbitAngle: ang,
    orbitRadius: rad,
    wanderTimer: 2 + Math.random() * 4,
    boop: 0,
    chew: 0,
    tease: 0,
    lastTap: -10,
    tapCount: 0,
    pancake: 0,
    tumble: 0,
    tumbleDir: 1,
    dizzy: 0,
    pied: 0,
    zoomie: 0,
    floatBubble: 0,
    lookBack: 0,
    lookBackTimer: 2.4 + i * 1.4,
    scared: 0,
    isFlying: false,
    prevGroundY: worldHeight(mx, mz)
  });
});

EXTRA_SPECIES.forEach((sp, i) => {
  const rig = createExtraMob(sp, wildColors[i]);
  const shade = new T.Mesh(shadeGeo, new T.MeshBasicMaterial({ color: 0x5d3266, transparent: true, opacity: 0.2 }));
  shade.rotation.x = -Math.PI * 0.5;
  const flower = new T.Group();
  const hatSlot = new T.Group();
  const pieSplat = buildCreamSplat();
  const bubblePrison = buildBubblePrison();
  rig.root.add(flower, hatSlot, pieSplat, bubblePrison);
  if (clock.season === 'winter') rig.root.add(buildWinterScarf(i + 7));
  scene.add(rig.root, shade);

  const ang = (i / EXTRA_SPECIES.length) * Math.PI * 2 + 0.4;
  const rad = 11 + (i % 4) * 4;
  const mx = Math.sin(ang) * rad;
  const mz = -Math.cos(ang) * rad - 6;
  mobs.push({
    rig,
    shade,
    species: sp,
    isCore: false,
    flower,
    hatSlot,
    pieSplat,
    bubblePrison,
    x: mx,
    z: mz,
    vx: 0,
    vz: 0,
    heading: Math.random() * Math.PI * 2,
    size: sp === 'bee' ? 0.52 : 0.72 + (i % 3) * 0.08,
    orbitAngle: ang,
    orbitRadius: rad,
    wanderTimer: 1.5 + Math.random() * 4,
    boop: 0,
    chew: 0,
    tease: 0,
    lastTap: -10,
    tapCount: 0,
    pancake: 0,
    tumble: 0,
    tumbleDir: 1,
    dizzy: 0,
    pied: 0,
    zoomie: 0,
    floatBubble: 0,
    lookBack: 0,
    lookBackTimer: 3.4 + i * 1.7,
    scared: 0,
    isFlying: sp === 'bee' || sp === 'ghost',
    prevGroundY: worldHeight(mx, mz)
  });
});

// Snack / Pie projectile
const snack = createTreat3D('star_cookie');
const pieProjectile = buildCreamPie();
scene.add(snack, pieProjectile);
snack.visible = pieProjectile.visible = false;
const throwStart = new T.Vector3();
const throwTarget = new T.Vector3();
let feed = 0;
let receiver: MobEntity = mobs[0];
let throwCount = 0;
let isPieThrow = false;

// Player state in infinite 360° world!
let px = 0;
let pz = 0;
let py = worldHeight(0, 0);
let height = 0;
let vy = 0;
let slide = 0;
let crouch = 0;
let speed = 5.1;
let slipBoost = 0;
let jumpBuffer = 0;
let coyoteTime = 0;
let stridePhase = 0;
let prevStrideSin = 0;
let pawL = 0;
let pawR = 0;
let laneRoll = 0;
let shake = 0;
let hitstop = 0;
let smudgeTime = 0;
let streak = 0;
let streakDecay = 0;
let fever = 0;
let feverActive = 0;
let time = 0;
let joy = 0;
let shenaniganTimer = 4.0;

function addJuice(amount: number, pos: T.Vector3, kind: 'heart' | 'star' | 'mix' = 'star', shakeAmt = 0, freeze = 0) {
  idleTime = 0;
  streak++;
  streakDecay = 5.8;
  const mult = feverActive > 0 ? 2 : 1;
  fx.spawnBurst(pos, Math.min(14, (kind === 'mix' ? 9 : 6) * mult), kind);
  audio.playCombo(Math.min(7, streak - 1));
  if (shakeAmt > 0 && !reduced.matches) shake = Math.max(shake, shakeAmt);
  if (freeze > 0 && !reduced.matches) hitstop = Math.max(hitstop, Math.min(0.045, freeze));
  if (streak % 5 === 0) {
    fx.spawnRing(pos, 0xffe066, true);
    audio.playGiggle();
  }
  if (feverActive > 0) return;
  fever = Math.min(1, fever + amount);
  if (fever >= 1) {
    feverActive = 8.0;
    fever = 1;
    joy = 8.0;
    shake = reduced.matches ? 0 : 0.22;
    hitstop = reduced.matches ? 0 : 0.045;
    fx.spawnBurst(new T.Vector3(px, py + 1.4, pz), 18, 'mix');
    fx.spawnRing(new T.Vector3(px, py + 0.16, pz), 0xffd93d, true);
    audio.playBloomChord();
    audio.react('dance');
  }
}

function triggerTransform(kind?: TransformForm) {
  if (transformCharge > 0) return;
  pendingForm = kind ?? TRANSFORM_FORMS[formIdx++ % TRANSFORM_FORMS.length];
  transformCharge = 0.9; // Smooth 0.9s anticipation buildup!
  formCooldown = 78 + Math.random() * 42;
  fx.spawnRing(new T.Vector3(px, py + 0.25, pz), 0xcc66ff, true);
  audio.playJellyMotif(false);
}

function completeTransform() {
  const chosen = pendingForm ?? TRANSFORM_FORMS[formIdx++ % TRANSFORM_FORMS.length];
  pendingForm = null;
  if (activeForm) activeForm.root.visible = false;
  activeForm = formMap.get(chosen)!;
  activeForm.root.visible = true;
  activeForm.root.position.set(px, py + 0.95, pz);
  formTimer = 10.5;
  fx.spawnBurst(new T.Vector3(px, py + 1.3, pz), 20, 'mix');
  fx.spawnRing(new T.Vector3(px, py + 0.2, pz), 0xaa55ff, true);
  audio.playBloomChord();
  audio.react('dash');
  if (!reduced.matches) {
    shake = 0.24;
    hitstop = 0.045;
  }
  // Dramatic wide comic scatter across nearby mobs!
  for (const m of mobs) {
    const d = Math.hypot(m.x - px, m.z - pz);
    if (d < 22) {
      m.scared = 3.8 + Math.random() * 1.6;
      m.boop = 0.85;
      m.lookBack = 0;
    }
  }
}

function warpToBiome(targetBiome: number) {
  const off = findBiomeOffset(targetBiome);
  setBiomeShift(off.x - px, off.z - pz);
  lastSkyKey = -1;
  world.refresh();
  updateAtmosphere(px, pz);
  portalFlash = 1.0;
  fx.spawnBurst(new T.Vector3(px, py + 1.4, pz), 20, 'mix');
  fx.spawnRing(new T.Vector3(px, py + 0.25, pz), BIOME_RING_COLORS[targetBiome] ?? 0xffffff, true);
  audio.playBloomChord();
  audio.playJellyMotif(false);
  portalChoice.used = true;
  portalChoice.active = false;
  portalChoice.group.visible = false;
  if (!reduced.matches) shake = 0.16;
}

function chooseShrine(mode: 'peace' | 'imp') {
  if (!shrineChoice.active || shrineChoice.used) return;
  shrineChoice.used = true;
  shrineChoice.active = false;
  shrineChoice.group.visible = false;
  if (mode === 'peace') {
    calmness = 1;
    idleTime = 12;
    eventDirector.force('cuddle_nap', 18);
    applyEventStart('cuddle_nap');
    mem.plantSprout(px, pz);
    const newest = mem.sprouts[mem.sprouts.length - 1];
    if (newest) homeTree.addSproutMesh(newest);
    fx.spawnBurst(new T.Vector3(px, py + 1.5, pz), 16, 'heart');
    fx.spawnRing(new T.Vector3(px, py + 0.2, pz), 0xffd970, true);
    audio.playBloomChord();
    audio.playJellyMotif(true);
  } else {
    idleTime = 0;
    fx.spawnBurst(new T.Vector3(px, py + 1.5, pz), 18, 'mix');
    fx.spawnRing(new T.Vector3(px, py + 0.2, pz), 0xc84fff, true);
    if (!reduced.matches) shake = 0.2;
    audio.playGiggle();
    audio.playBoing();
    const r = Math.random();
    if (r < 0.34 && !activeForm && transformCharge <= 0) {
      triggerTransform();
    } else if (r < 0.68) {
      eventDirector.force('bubble_gale', 15);
      applyEventStart('bubble_gale');
    } else {
      for (const m of mobs) {
        if (Math.hypot(m.x - px, m.z - pz) < 20) {
          m.pied = 2.6;
          m.dizzy = 2.6;
          m.pieSplat.visible = true;
          m.lookBack = 2.2;
        }
      }
      audio.playBloop(0.6);
    }
  }
}

function endActiveEvent() {
  if (portalChoice.active) {
    portalChoice.active = false;
    portalChoice.group.visible = false;
  }
  if (campfire.active) {
    campfire.active = false;
    campfire.group.visible = false;
  }
  for (const orb of wishOrbs) {
    orb.active = false;
    orb.mesh.visible = false;
  }
}

function findClearHeading(baseHeading: number, dist: number, minClearance: number): number {
  const offsets = [0, 0.28, -0.28, 0.56, -0.56, 0.9, -0.9, 1.35, -1.35, Math.PI * 0.6];
  let bestH = baseHeading;
  let bestScore = -999;
  const distNearestTree = (sx: number, sz: number) => {
    let minD = 999;
    for (const c of world.chunks) {
      const ox = c.cx * 28;
      const oz = c.cz * 28;
      if (Math.abs(ox - sx) > 22 || Math.abs(oz - sz) > 22) continue;
      for (const p of c.plan.props) {
        if (p.kind !== 'tree') continue;
        const d = Math.hypot(sx - (ox + p.x), sz - (oz + p.z));
        if (d < minD) minD = d;
      }
    }
    return minD;
  };
  for (const off of offsets) {
    const h = baseHeading + off;
    const fx = -Math.sin(h);
    const fz = -Math.cos(h);
    const tx = px + fx * dist;
    const tz = pz + fz * dist;
    const dryBonus = worldHeight(tx, tz) >= POND_LEVEL + 0.14 ? 0 : -4.5;
    const midClear = Math.min(
      distNearestTree(px + fx * dist * 0.42, pz + fz * dist * 0.42),
      distNearestTree(px + fx * dist * 0.72, pz + fz * dist * 0.72)
    );
    const endClear = Math.min(
      distNearestTree(tx, tz),
      distNearestTree(tx - fz * 3.2, tz + fx * 3.2) + 1.1,
      distNearestTree(tx + fz * 3.2, tz - fx * 3.2) + 1.1
    );
    const score = Math.min(endClear, midClear + 1.6) + dryBonus;
    if (score >= minClearance) return h;
    if (score > bestScore) {
      bestScore = score;
      bestH = h;
    }
  }
  return bestH;
}

function applyEventStart(kind: Exclude<WorldEventKind, 'none'>) {
  endActiveEvent();
  const h = director.heading;
  const fxDir = -Math.sin(h);
  const fzDir = -Math.cos(h);
  if (kind === 'portal_bloom') {
    const clearH = findClearHeading(h, 15, 6.2);
    placePortalChoice(portalChoice, px, pz, clearH, currentBiome);
    director.heading = lerpAngle(director.heading, clearH, 0.55);
    audio.playBloomChord();
  } else if (kind === 'shooting_shower') {
    for (let i = 0; i < wishOrbs.length; i++) {
      const orb = wishOrbs[i];
      const side = (i - (wishOrbs.length - 1) * 0.5) * 2.1;
      const dist = 10 + i * 2.8 + Math.random() * 2;
      orb.x = px + fxDir * dist + fzDir * side;
      orb.z = pz + fzDir * dist - fxDir * side;
      orb.y = worldHeight(orb.x, orb.z) + 12 + i * 1.4 + Math.random() * 4;
      orb.vy = -2.4 - Math.random() * 0.6;
      orb.active = true;
      orb.mesh.position.set(orb.x, orb.y, orb.z);
      orb.mesh.visible = true;
    }
    audio.playJellyMotif(true);
  } else if (kind === 'campfire_circle') {
    const clearH = findClearHeading(h, 10, 4.8);
    const cx = px - Math.sin(clearH) * 10;
    const cz = pz - Math.cos(clearH) * 10;
    campfire.x = cx;
    campfire.z = cz;
    campfire.group.position.set(cx, worldHeight(cx, cz), cz);
    campfire.group.visible = true;
    campfire.active = true;
    director.startOrbit(cx, cz, 9);
    audio.playJellyMotif(true);
  } else if (kind === 'cuddle_nap') {
    director.startOrbit(px + fxDir * 4.5, pz + fzDir * 4.5, 8);
    audio.playBloomChord();
  } else if (kind === 'parade_conga') {
    audio.react('dance');
    audio.playJellyMotif(false);
  } else if (kind === 'bubble_gale') {
    audio.playWhoosh();
  }
}

function knockMob(m: MobEntity, dirX: number, dirZ: number) {
  if (m.tumble > 0 || m.floatBubble > 0) return;
  const len = Math.hypot(dirX, dirZ) || 1;
  m.tumble = 1.18;
  m.vx = (dirX / len) * 5.8;
  m.vz = (dirZ / len) * 5.8;
  m.tumbleDir = Math.random() < 0.5 ? -1 : 1;
  m.dizzy = 2.3;
  m.pancake = 0;
  m.lookBack = 0;
  addJuice(0.14, m.rig.root.position, 'star', 0.07, 0.025);
  audio.playBoing();
}

function doJump(power = 7.4) {
  if (height <= 0.02 || coyoteTime > 0) {
    vy = power;
    slide = 0;
    coyoteTime = 0;
    jumpBuffer = 0;
    audio.playWhoosh();
    for (const m of mobs) {
      if (m.isCore && !m.tumble && !m.pancake && !m.floatBubble && Math.hypot(m.x - px, m.z - pz) < 12) {
        m.boop = Math.max(m.boop, 0.42 + Math.random() * 0.2);
      }
    }
  } else {
    jumpBuffer = 0.14;
  }
}

const ray = new T.Raycaster();
function throwAtNearest(isPieOverride?: boolean) {
  if (feed > 0) return;
  let nearest = mobs[0];
  let bestD = Infinity;
  for (const m of mobs) {
    const d = Math.hypot(m.x - px, m.z - pz);
    if (d < bestD && d < 22) {
      bestD = d;
      nearest = m;
    }
  }
  receiver = nearest;
  throwCount++;
  isPieThrow = isPieOverride ?? throwCount % 3 === 0;
  throwStart.set(px - Math.sin(director.heading) * 0.9, py + height + 1.35, pz - Math.cos(director.heading) * 0.9);
  feed = 0.64;
  snack.visible = !isPieThrow;
  pieProjectile.visible = isPieThrow;
}

function handleTap(sx: number, sy: number) {
  if (sx < innerWidth * 0.5) pawL = 1;
  else pawR = 1;
  ray.setFromCamera(new T.Vector2((sx / innerWidth) * 2 - 1, 1 - (sy / innerHeight) * 2), camera);

  // Check diegetic Shrine Orbs & Twin Biome Portal Rings first
  if (shrineChoice.active && !shrineChoice.used) {
    const pD = ray.intersectObject(shrineChoice.peaceOrb, true)[0]?.distance ?? Infinity;
    const iD = ray.intersectObject(shrineChoice.impOrb, true)[0]?.distance ?? Infinity;
    if (pD < 32 && pD <= iD) {
      chooseShrine('peace');
      return;
    }
    if (iD < 32) {
      chooseShrine('imp');
      return;
    }
  }
  if (portalChoice.active && !portalChoice.used) {
    const lD = ray.intersectObject(portalChoice.leftRing, true)[0]?.distance ?? Infinity;
    const rD = ray.intersectObject(portalChoice.rightRing, true)[0]?.distance ?? Infinity;
    if (lD < 36 && lD <= rD) {
      warpToBiome(portalChoice.leftBiome);
      return;
    }
    if (rD < 36) {
      warpToBiome(portalChoice.rightBiome);
      return;
    }
  }

  // Check soap bubbles first
  const bubble = fx.bubbles
    .map((b, i) => ({ i, d: ray.intersectObject(b.mesh)[0]?.distance ?? Infinity }))
    .sort((a, b) => a.d - b.d)[0];
  // Check soccer balls
  const hubs = world.getActiveSoccerHubs();
  const ballHit = hubs
    .map((h) => ({ h, d: ray.intersectObject(h.ball, true)[0]?.distance ?? Infinity }))
    .sort((a, b) => a.d - b.d)[0];
  // Check mobs
  const mobHit = mobs
    .map((m) => ({ m, d: ray.intersectObject(m.rig.root, true)[0]?.distance ?? Infinity }))
    .sort((a, b) => a.d - b.d)[0];

  if (bubble && bubble.d < Math.min(mobHit.d, ballHit?.d ?? Infinity)) {
    fx.popBubble(bubble.i);
    audio.playPop();
    addJuice(0.1, fx.bubbles[bubble.i]?.mesh.position ?? new T.Vector3(px, py + 1.5, pz), 'star');
    return;
  }
  if (ballHit && ballHit.d < Math.min(mobHit.d, 30)) {
    kickBallTowardGoal(ballHit.h);
    audio.playBoing();
    addJuice(0.16, ballHit.h.ball.position, 'star', 0.08, 0.02);
    return;
  }
  if (mobHit && mobHit.d < 30) {
    const m = mobHit.m;
    if (m.floatBubble > 0) {
      m.floatBubble = 0;
      m.bubblePrison.visible = false;
      m.boop = 0.9;
      addJuice(0.22, m.rig.root.position, 'mix', 0.1, 0.03);
      audio.playPop();
      audio.playGiggle();
      return;
    }
    if (m.isCore) memories.remember(m.species as typeof coreSpecies[number]);
    m.tapCount = time - m.lastTap < 2.6 ? m.tapCount + 1 : 1;
    m.lastTap = time;
    if (m.dizzy > 0.2 && m.tapCount === 1) {
      m.floatBubble = 3.2;
      m.bubblePrison.visible = true;
      addJuice(0.16, m.rig.root.position, 'star', 0.05, 0);
      audio.playBloop(1.25);
    } else if (m.tapCount >= 3) {
      m.tapCount = 0;
      m.pancake = 1.9;
      m.dizzy = 2.5;
      m.tease = 0;
      m.lookBack = 1.9;
      fx.spawnRing(new T.Vector3(m.x, worldHeight(m.x, m.z) + 0.09, m.z), 0xffd8eb, true);
      addJuice(0.28, m.rig.root.position, 'mix', 0.16, 0.042);
      audio.playBloop(0.55);
      audio.playGiggle();
    } else if (m.tapCount === 2) {
      m.tease = 2.3;
      m.boop = 1.05;
      smudgeTime = 1.65;
      addJuice(0.18, m.rig.root.position, 'heart', 0.08, 0);
      audio.playGiggle();
    } else {
      const dx = m.x - px;
      const dz = m.z - pz;
      knockMob(m, dx, dz);
      audio.playGiggle();
    }
    return;
  }

  // Empty tap: playful snack or cream pie!
  throwAtNearest();
}

// Input: seamless drag-to-steer in 360°, swipe up/down for jump/slide, tap for pranks!
let pointerId: number | null = null;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastY = 0;
let moved = 0;

let unlockedOnce = false;
canvas.onpointerdown = (e) => {
  if (pointerId !== null) return;
  idleTime = 0;
  audio.unlock();
  if (!unlockedOnce) {
    unlockedOnce = true;
    setTimeout(() => audio.playJellyMotif(true), 450);
  }
  pointerId = e.pointerId;
  downX = lastX = e.clientX;
  downY = lastY = e.clientY;
  moved = 0;
  canvas.setPointerCapture(pointerId);
};

canvas.onpointermove = (e) => {
  if (pointerId !== e.pointerId) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  moved += Math.hypot(dx, dy);
  lastX = e.clientX;
  lastY = e.clientY;
  if (moved > 14) {
    // Smooth 360° drag-to-steer override (autopilot gently resumes after ~3.6s idle!)
    director.steerManual(-dx * 0.0055);
  }
};

canvas.onpointerup = (e) => {
  if (pointerId !== e.pointerId) return;
  pointerId = null;
  const totalDX = e.clientX - downX;
  const totalDY = e.clientY - downY;
  if (moved < 18) {
    handleTap(downX, downY);
  } else if (Math.abs(totalDY) > Math.abs(totalDX) * 1.35 && Math.abs(totalDY) > 42) {
    if (totalDY < 0) doJump(7.4);
    else {
      slide = 0.85;
      vy = Math.min(vy, -5);
      audio.playWhoosh();
    }
  }
};

canvas.onpointercancel = canvas.onlostpointercapture = () => {
  pointerId = null;
};
canvas.oncontextmenu = (e) => e.preventDefault();

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') director.steerManual(0.18);
  if (e.key === 'ArrowRight' || e.key === 'd') director.steerManual(-0.18);
  if (e.key === 'ArrowUp' || e.key === 'w') doJump(7.4);
  if (e.key === 'ArrowDown' || e.key === 's') {
    slide = 0.85;
    audio.playWhoosh();
  }
  if (e.key === 't') triggerTransform();
  if (e.key === 'e') {
    const next = eventDirector.pickNext();
    eventDirector.force(next);
    applyEventStart(next);
  }
  if (e.key === 'p') {
    eventDirector.force('portal_bloom');
    applyEventStart('portal_bloom');
  }
  if (e.key === 'm') audio.toggleMute();
});

document.onvisibilitychange = () => {
  if (document.hidden) audio.suspend();
  else {
    last = performance.now();
    audio.resume();
  }
};

let last = performance.now();
let elapsed = 0;

function frame(now: number) {
  const rawDt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (hitstop > 0) {
    hitstop = Math.max(0, hitstop - rawDt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
    return;
  }
  const dt = rawDt;
  time += dt;

  // Fever & streak timers
  if (feverActive > 0) {
    feverActive = Math.max(0, feverActive - dt);
    fever = feverActive / 8.0;
    if (!feverActive) {
      streakDecay = 4;
      fever = 0;
    }
  } else if (streakDecay > 0) {
    streakDecay = Math.max(0, streakDecay - dt);
    if (!streakDecay) {
      streak = 0;
      fever = Math.max(0, fever - 0.08 * dt);
    }
  } else {
    fever = Math.max(0, fever - 0.05 * dt);
  }

  // Calm vs. Chaos emotional breathing (exhales gently when watching, snaps lively when playing!)
  idleTime += dt;
  const targetCalm = idleTime > 8.5 && !activeForm && !feverActive ? 1 : 0;
  calmness += (targetCalm - calmness) * (1 - Math.exp(-0.6 * dt));
  audio.setCalmMode(calmness);
  if (welcomeTimer > 0) welcomeTimer = Math.max(0, welcomeTimer - dt);
  motifTimer -= dt;
  if (motifTimer <= 0 && calmness > 0.4) {
    motifTimer = 28 + Math.random() * 14;
    audio.playJellyMotif(true);
  }

  // Smooth rare transformation buildup (0.9s anticipation vortex before 3rd-person swap!)
  if (transformCharge > 0) {
    transformCharge -= dt;
    if (Math.random() < 0.35) {
      fx.spawnBurst(new T.Vector3(px, py + 1.0, pz), 2, 'star');
    }
    if (transformCharge <= 0) {
      transformCharge = 0;
      completeTransform();
    }
  } else if (activeForm) {
    formTimer = Math.max(0, formTimer - dt);
    if (!formTimer) {
      activeForm.root.visible = false;
      activeForm = null;
      fx.spawnBurst(new T.Vector3(px, py + 1.2, pz), 14, 'star');
      fx.spawnRing(new T.Vector3(px, py + 0.16, pz), 0xffa8e2, true);
      audio.playPop();
      audio.react('dance');
    }
  } else {
    formCooldown -= dt;
    if (formCooldown <= 0) {
      triggerTransform();
    }
  }

  // Smooth camera transition between 1st-person demon hands (0) & 3rd-person beast cam (1)
  const targetBlend = activeForm ? 1 : transformCharge > 0 ? (1 - transformCharge / 0.9) * 0.22 : 0;
  camBlend += (targetBlend - camBlend) * (1 - Math.exp(-5.5 * dt));

  // Watch-first autopilot steering toward nearby fun landmarks
  const pois = world.getPOIs();
  const heading = director.update(dt, px, pz, pois);

  slipBoost = Math.max(0, slipBoost - dt);
  const calmSlow = calmness * 1.1;
  const targetSpeed = (activeForm ? 7.2 : 5.0 - calmSlow) + (feverActive > 0 ? 1.8 : 0) + (slipBoost > 0 ? 2.4 : 0);
  speed += (targetSpeed - speed) * (1 - Math.exp(-3.5 * dt));
  const fxDir = -Math.sin(heading);
  const fzDir = -Math.cos(heading);
  px += fxDir * speed * dt;
  pz += fzDir * speed * dt;

  // Narrow trunk-only collision so both player & transformed beasts breeze smoothly between any 2 trees!
  for (const c of world.chunks) {
    const ox = c.cx * 28;
    const oz = c.cz * 28;
    if (Math.abs(ox - px) > 18 || Math.abs(oz - pz) > 18) continue;
    for (const p of c.plan.props) {
      if (p.kind !== 'tree') continue;
      const tx = ox + p.x;
      const tz = oz + p.z;
      const dx = px - tx;
      const dz = pz - tz;
      const d = Math.hypot(dx, dz);
      const minR = 0.85 + p.scale * 0.35;
      if (d < minR && d > 0.01) {
        const push = minR - d;
        px += (dx / d) * push;
        pz += (dz / d) * push;
        if (director.manualTimer <= 0) {
          const away = Math.atan2(-dx, -dz);
          const side = Math.sin(away - director.heading) >= 0 ? 1 : -1;
          director.heading += side * dt * 1.1;
        }
      }
    }
  }

  const ground = worldHeight(px, pz);
  py = ground;

  slide = Math.max(0, slide - dt);
  joy = Math.max(0, joy - dt);
  jumpBuffer = Math.max(0, jumpBuffer - dt);
  if (height <= 0.02) coyoteTime = 0.12;
  else coyoteTime = Math.max(0, coyoteTime - dt);
  const prevH = height;
  vy -= 17 * dt;
  height = Math.max(0, height + vy * dt);
  if (!height) {
    vy = 0;
    if (prevH > 0.1) {
      fx.spawnRing(new T.Vector3(px, py + 0.08, pz), 0xffffff, true);
      audio.playStep();
    }
    if (jumpBuffer > 0) doJump(7.4);
  }

  // Running stride bob + rhythmic footsteps
  const runMix = (reduced.matches ? 0 : 1) * (height === 0 && slide === 0 ? 1 : 0);
  if (runMix > 0.2) {
    stridePhase += speed * dt * 2.15;
    const nextSin = Math.sin(stridePhase);
    if (prevStrideSin * nextSin <= 0 && Math.abs(nextSin) > 0.001) {
      audio.playStep();
    }
    prevStrideSin = nextSin;
  }

  // Update infinite chunk world, seasonal wonders, storybook scenery & Home Tree!
  world.update(px, pz, time);
  updateAtmosphere(px, pz);
  skyProps.update(time, darkMix, cloudHex, px, pz);
  skyWonders.update(time, dt, px, pz, darkMix, clock.season);
  scenery.update(time, px, pz, clock.season, darkMix, currentBiome);
  homeTree.update(time);

  // Dynamic soulful world events, twin biome portals, and peace/mischief shrines!
  if (welcomeTimer <= 0 && transformCharge <= 0) {
    const ev = eventDirector.tick(dt);
    if (ev === 'start' && eventDirector.active !== 'none') {
      applyEventStart(eventDirector.active);
    } else if (ev === 'end') {
      endActiveEvent();
    }
    eventDirector.shrineCooldown -= dt;
    if (eventDirector.shrineCooldown <= 0 && !shrineChoice.active && !portalChoice.active && !campfire.active) {
      const clearH = findClearHeading(director.heading, 12, 5.0);
      placeShrineChoice(shrineChoice, px, pz, clearH);
      eventDirector.shrineCooldown = 48 + Math.random() * 28;
      audio.playJellyMotif(true);
    }
  }
  if (portalChoice.active && !portalChoice.used) {
    const pulse = 1 + Math.sin(time * 3.8) * 0.055;
    portalChoice.leftRing.scale.setScalar(pulse);
    portalChoice.rightRing.scale.setScalar(1 + Math.sin(time * 3.8 + 1.4) * 0.055);
    portalChoice.leftRing.rotation.z = time * 0.55;
    portalChoice.rightRing.rotation.z = -time * 0.55;
    if (Math.random() < 0.08) fx.spawnBurst(portalChoice.leftPos, 1, 'star');
    if (Math.random() < 0.08) fx.spawnBurst(portalChoice.rightPos, 1, 'heart');
    if (Math.hypot(px - portalChoice.leftPos.x, pz - portalChoice.leftPos.z) < 2.65) {
      warpToBiome(portalChoice.leftBiome);
    } else if (Math.hypot(px - portalChoice.rightPos.x, pz - portalChoice.rightPos.z) < 2.65) {
      warpToBiome(portalChoice.rightBiome);
    }
  }
  if (shrineChoice.active && !shrineChoice.used) {
    shrineChoice.peaceOrb.rotation.y = time * 1.4;
    shrineChoice.peaceOrb.position.y = 1.85 + Math.sin(time * 2.6) * 0.16;
    shrineChoice.impOrb.rotation.y = -time * 2.1;
    shrineChoice.impOrb.position.y = 1.85 + Math.sin(time * 3.1 + 1.5) * 0.16;
    if (Math.hypot(px - shrineChoice.peacePos.x, pz - shrineChoice.peacePos.z) < 2.2) {
      chooseShrine('peace');
    } else if (Math.hypot(px - shrineChoice.impPos.x, pz - shrineChoice.impPos.z) < 2.2) {
      chooseShrine('imp');
    } else if (Math.hypot(px - shrineChoice.group.position.x, pz - shrineChoice.group.position.z) > 42) {
      shrineChoice.active = false;
      shrineChoice.group.visible = false;
    }
  }
  for (const orb of wishOrbs) {
    if (!orb.active) continue;
    const og = worldHeight(orb.x, orb.z) + 0.65;
    if (orb.y > og) {
      orb.y = Math.max(og, orb.y + orb.vy * dt);
      if (Math.random() < 0.16) fx.spawnBurst(new T.Vector3(orb.x, orb.y, orb.z), 1, 'star');
    } else {
      orb.y = og + Math.sin(time * 3.6 + orb.x) * 0.16;
    }
    orb.mesh.position.set(orb.x, orb.y, orb.z);
    orb.mesh.rotation.y += dt * 2.4;
    orb.mesh.rotation.x += dt * 1.1;
    if (Math.hypot(px - orb.x, pz - orb.z) < 2.35) {
      orb.active = false;
      orb.mesh.visible = false;
      mem.plantSprout(orb.x, orb.z);
      const newest = mem.sprouts[mem.sprouts.length - 1];
      if (newest) homeTree.addSproutMesh(newest);
      addJuice(0.2, new T.Vector3(orb.x, orb.y, orb.z), 'star', 0.06, 0);
      audio.playBloomChord();
    }
  }
  if (campfire.active) {
    campfire.flame.scale.set(
      0.92 + Math.sin(time * 13) * 0.12,
      0.88 + Math.cos(time * 17) * 0.16,
      0.92 + Math.sin(time * 11 + 1) * 0.12
    );
    campfire.ring.scale.setScalar(1 + Math.sin(time * 2.8) * 0.06);
    if (Math.random() < 0.18) {
      fx.spawnBurst(new T.Vector3(campfire.x, worldHeight(campfire.x, campfire.z) + 1.35, campfire.z), 1, 'star');
    }
  }
  if (eventDirector.active === 'bubble_gale' && Math.random() < 0.22) {
    const spread = (Math.random() - 0.5) * 9;
    const dist = 5 + Math.random() * 9;
    fx.spawnBubble(
      px + fxDir * dist + fzDir * spread,
      py + 0.9 + Math.random() * 2.4,
      pz + fzDir * dist - fxDir * spread,
      0.32 + Math.random() * 0.28
    );
  }

  const beat = audio.getBeatState();
  ambient.intensity = 1.65 + beat.beatPulse * (feverActive > 0 ? 0.28 : 0.14) + (feverActive > 0 ? 0.18 : 0);

  // Landmarks, star beads, eggs, banana peels, architectural chimes, and soccer hub interactions!
  for (const c of world.chunks) {
    if (c.plan.landmark === 'structure' && !c.structureChimed && Math.hypot(px - c.worldLX, pz - c.worldLZ) < 4.4) {
      c.structureChimed = true;
      const sy = worldHeight(c.worldLX, c.worldLZ);
      const col = c.plan.structure === 'obelisk' ? 0xff7029 : c.plan.structure === 'crystal' ? 0x8ae8ff : 0xffdf80;
      fx.spawnRing(new T.Vector3(c.worldLX, sy + 0.18, c.worldLZ), col, true);
      fx.spawnBurst(new T.Vector3(c.worldLX, sy + 2.4, c.worldLZ), 10, 'star');
      audio.playBloomChord();
    }
    // Pudding spring bounce
    if (c.spring.visible && Math.hypot(px - c.worldLX, pz - c.worldLZ) < 1.55 && height < 0.8) {
      doJump(10.6);
      audio.playBoing();
      addJuice(0.14, new T.Vector3(c.worldLX, worldHeight(c.worldLX, c.worldLZ) + 0.6, c.worldLZ), 'star', 0.1, 0);
    }
    // Mystery keepsake egg
    if (c.egg.visible && !c.eggUsed && Math.hypot(px - c.worldLX, pz - c.worldLZ) < 1.8) {
      c.eggUsed = true;
      c.egg.visible = false;
      const pick = mobs.filter((m) => m.isCore)[Math.floor(Math.random() * coreSpecies.length)];
      const cur = memories.hats.get(pick.species as typeof coreSpecies[number]);
      const nextHat = KEEPSAKES[(KEEPSAKES.indexOf(cur as Keepsake) + 1) % KEEPSAKES.length];
      memories.unlockHat(pick.species as typeof coreSpecies[number], nextHat);
      attachHat(pick.hatSlot, nextHat);
      mem.plantSprout(c.worldLX, c.worldLZ);
      const newest = mem.sprouts[mem.sprouts.length - 1];
      if (newest) homeTree.addSproutMesh(newest);
      audio.playBloomChord();
      addJuice(0.32, new T.Vector3(c.worldLX, worldHeight(c.worldLX, c.worldLZ) + 1.0, c.worldLZ), 'mix', 0.14, 0.03);
    }
    // Transformation egg!
    if (c.transformEgg.visible && !c.eggUsed && Math.hypot(px - c.worldLX, pz - c.worldLZ) < 2.1) {
      c.eggUsed = true;
      c.transformEgg.visible = false;
      triggerTransform();
    }
    // Banana peel slip prank
    if (c.peel.visible && !c.peelUsed) {
      if (Math.hypot(px - c.worldLX, pz - c.worldLZ) < 1.35 && height < 0.5) {
        c.peelUsed = true;
        c.peel.visible = false;
        slide = 0.85;
        slipBoost = 2.1;
        fx.spawnRing(new T.Vector3(px, py + 0.1, pz), 0xffe14a, true);
        audio.playWhoosh();
        audio.playBloop(1.3);
        addJuice(0.16, new T.Vector3(px, py + 0.8, pz), 'star', 0.09, 0);
      } else {
        for (const m of mobs) {
          if (m.tumble === 0 && Math.hypot(m.x - c.worldLX, m.z - c.worldLZ) < 1.25) {
            c.peelUsed = true;
            c.peel.visible = false;
            knockMob(m, m.x - c.worldLX, m.z - c.worldLZ);
            break;
          }
        }
      }
    }
    // 3-bead curving star arcs with magnetic zip pull!
    for (let k = 0; k < 3; k++) {
      if (c.beadUsed[k] || !c.beads[k].visible) continue;
      const d = Math.hypot(px - c.beadWX[k], pz - c.beadWZ[k]);
      const mag = feverActive > 0 ? 4.8 : 3.2;
      if (d < mag) {
        const bx = px - c.group.position.x;
        const bz = pz - c.group.position.z;
        c.beads[k].position.x += (bx - c.beads[k].position.x) * (1 - Math.exp(-14 * dt));
        c.beads[k].position.z += (bz - c.beads[k].position.z) * (1 - Math.exp(-14 * dt));
        c.beads[k].position.y += (py + 1.1 - c.beads[k].position.y) * (1 - Math.exp(-14 * dt));
      } else {
        c.beads[k].position.y = c.beadBY[k] + Math.sin(time * 4 + k) * 0.14;
      }
      if (d < 1.45) {
        c.beadUsed[k] = true;
        c.beads[k].visible = false;
        addJuice(0.08, new T.Vector3(px, py + 1.1, pz), 'star');
      }
    }
    // Open-world Soccer Hubs!
    if (c.soccer.active) {
      nudgeBall(c.soccer, px, pz, activeForm ? 1.35 : 0.95, activeForm ? 8.2 : 5.6);
      for (const m of mobs) {
        nudgeBall(c.soccer, m.x, m.z, m.size, 4.2);
      }
      const scored = updateSoccerHub(c.soccer, dt, time);
      if (scored) {
        mem.plantSprout(c.soccer.hoop.position.x, c.soccer.hoop.position.z);
        const newest = mem.sprouts[mem.sprouts.length - 1];
        if (newest) homeTree.addSproutMesh(newest);
        fx.spawnRing(c.soccer.hoop.position, 0xffe46b, true);
        addJuice(0.38, c.soccer.ball.position, 'mix', 0.18, 0.04);
        audio.playBloomChord();
        director.startOrbit(c.soccer.centerX, c.soccer.centerZ, 3.6);
      }
    }
  }

  // Autonomous chaotic mob shenanigans!
  if (!reduced.matches) {
    shenaniganTimer -= dt;
    if (shenaniganTimer <= 0) {
      shenaniganTimer = 3.8 + Math.random() * 3.0;
      const pool = mobs.filter((m) => !m.tumble && !m.pancake && !m.floatBubble && !m.zoomie && !m.pied);
      if (pool.length) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const r = Math.random();
        if (r < 0.36) {
          knockMob(pick, Math.random() - 0.5, Math.random() - 0.5);
        } else if (r < 0.7) {
          pick.zoomie = 2.6;
          audio.playWhoosh();
        } else {
          pick.floatBubble = 3.2;
          pick.bubblePrison.visible = true;
          audio.playBloop(1.2);
        }
      }
    }
  }

  // Snack / Cream Pie projectile update
  if (feed > 0) {
    feed = Math.max(0, feed - dt);
    const prog = 1 - feed / 0.64;
    throwTarget.copy(receiver.rig.root.position);
    throwTarget.y += 0.35;
    const proj = isPieThrow ? pieProjectile : snack;
    proj.position.lerpVectors(throwStart, throwTarget, prog);
    proj.position.y += 1.15 * Math.sin(prog * Math.PI);
    proj.rotation.y = time * (isPieThrow ? 11 : 5);
    proj.rotation.x = isPieThrow ? time * 8 : 0;
    if (!feed) {
      snack.visible = pieProjectile.visible = false;
      if (isPieThrow) {
        receiver.pied = 2.8;
        receiver.dizzy = 2.8;
        receiver.pieSplat.visible = true;
        receiver.lookBack = 2.8;
        addJuice(0.24, throwTarget, 'mix', 0.14, 0.04);
        audio.playBloop(0.6);
      } else {
        receiver.chew = 0.9;
        addJuice(0.12, throwTarget, 'heart');
        audio.playChomp();
      }
    }
  }

  // Update all 15 lively mobs!
  for (let i = 0; i < mobs.length; i++) {
    const m = mobs[i];
    m.boop = Math.max(0, m.boop - dt);
    m.chew = Math.max(0, m.chew - dt);
    m.dizzy = Math.max(0, m.dizzy - dt);
    m.pancake = Math.max(0, m.pancake - dt);
    m.zoomie = Math.max(0, m.zoomie - dt);
    m.scared = Math.max(0, m.scared - dt);
    m.tease = Math.max(0, m.tease - dt);
    m.tumble = Math.max(0, m.tumble - dt);

    const prevPied = m.pied;
    m.pied = Math.max(0, m.pied - dt);
    if (prevPied > 0 && !m.pied) {
      m.pieSplat.visible = false;
      fx.spawnBurst(m.rig.root.position, 10, 'mix');
      audio.playSneeze();
    }
    const prevBubble = m.floatBubble;
    m.floatBubble = Math.max(0, m.floatBubble - dt);
    if (prevBubble > 0 && !m.floatBubble) {
      m.bubblePrison.visible = false;
      fx.spawnBurst(m.rig.root.position, 8, 'star');
      audio.playPop();
      audio.playGiggle();
    }

    const prevLB = m.lookBack;
    m.lookBack = Math.max(0, m.lookBack - dt);
    if (!m.tumble && !m.pancake && !m.floatBubble && !m.scared) {
      m.lookBackTimer -= dt;
      if (m.lookBackTimer <= 0) {
        m.lookBack = 2.4 + Math.random() * 1.1;
        m.lookBackTimer = 4.6 + Math.random() * 5.2;
      }
    }
    if (m.lookBack < 1.2 && prevLB >= 1.2) {
      for (const side of [-0.45, 0, 0.45]) fx.spawnBubble(m.x + side, m.rig.root.position.y + 0.55, m.z, 0.28);
      fx.spawnBurst(m.rig.root.position, 4, 'heart');
      audio.playGiggle();
    }

    // Species-specific soulful quirks (ghost peeking, panda napping, penguin belly-slide, fox ball steal, frog croak, bee pollen!)
    const activeHub = world.getActiveSoccerHubs()[0];
    const curGY = worldHeight(m.x, m.z);
    const q = stepSpeciesQuirk(i, {
      species: m.species,
      x: m.x,
      z: m.z,
      groundY: curGY,
      prevGroundY: m.prevGroundY,
      px,
      pz,
      heading,
      time,
      dt,
      calmness,
      nearestBall: activeHub ? { x: activeHub.ball.position.x, z: activeHub.ball.position.z } : null,
      onFrogCroak: () => audio.playFrogCroak(),
      onGhostVanish: () => {
        fx.spawnBurst(m.rig.root.position, 5, 'star');
        audio.playGiggle();
      }
    });
    m.x += q.nudgeX;
    m.z += q.nudgeZ;

    // Desired position: joyful reunion dog-pile, vivid panic flee, cheeky close tease, or free living roam!
    const distToPlayer = Math.hypot(m.x - px, m.z - pz);
    if (m.tumble > 0) {
      m.x += m.vx * dt;
      m.z += m.vz * dt;
      m.vx *= Math.exp(-1.5 * dt);
      m.vz *= Math.exp(-1.5 * dt);
      for (let j = 0; j < mobs.length; j++) {
        if (j === i) continue;
        const o = mobs[j];
        if (!o.tumble && !o.floatBubble && Math.hypot(o.x - m.x, o.z - m.z) < 1.35) {
          knockMob(o, m.vx, m.vz);
        }
      }
    } else if (m.scared > 0) {
      // Vivid comical panic flee away from transformed beast!
      const dx = m.x - px;
      const dz = m.z - pz;
      const d = Math.hypot(dx, dz) || 1;
      const spd = 8.4;
      m.x += (dx / d) * spd * dt;
      m.z += (dz / d) * spd * dt;
      m.heading = lerpAngle(m.heading, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
    } else if (welcomeTimer > 0 && m.isCore && welcomeTimer < 3.2) {
      // No-guilt happy reunion dog-pile after being away!
      const dx = px + fxDir * 2.6 - m.x;
      const dz = pz + fzDir * 2.6 - m.z;
      const d = Math.hypot(dx, dz) || 1;
      m.x += (dx / d) * Math.min(d * 2, 7.6) * dt;
      m.z += (dz / d) * Math.min(d * 2, 7.6) * dt;
      m.heading = lerpAngle(m.heading, Math.atan2(px - m.x, pz - m.z), 1 - Math.exp(-9 * dt));
      if (Math.random() < 0.05) fx.spawnBurst(m.rig.root.position, 2, 'heart');
    } else if (m.tease > 0 || (m.lookBack > 0 && m.isCore)) {
      // Sidestep noticeably into camera view cone & wiggle back teasingly!
      const sideBias = m.tease > 0 ? 0 : (i % 2 ? 1.45 : -1.45);
      const tx = px + fxDir * (m.tease > 0 ? 3.1 : 5.4) + fzDir * sideBias;
      const tz = pz + fzDir * (m.tease > 0 ? 3.1 : 5.4) - fxDir * sideBias;
      m.x += (tx - m.x) * (1 - Math.exp(-4.5 * dt));
      m.z += (tz - m.z) * (1 - Math.exp(-4.5 * dt));
      m.heading = lerpAngle(m.heading, Math.atan2(px - m.x, pz - m.z), 1 - Math.exp(-9 * dt));
    } else {
      let tx = m.x;
      let tz = m.z;
      const ev = eventDirector.active;
      const eventSleepy = ev === 'cuddle_nap' && m.isCore;
      if (ev === 'campfire_circle' && campfire.active) {
        const ang = (i / mobs.length) * Math.PI * 2 + Math.sin(time * 0.2) * 0.1;
        const rad = m.isCore ? 3.5 : 5.2;
        tx = campfire.x + Math.cos(ang) * rad;
        tz = campfire.z + Math.sin(ang) * rad;
      } else if (ev === 'cuddle_nap' && m.isCore) {
        const ang = (i / coreSpecies.length) * Math.PI * 2;
        const rad = 2.0;
        tx = px + fxDir * 4.5 + Math.cos(ang) * rad;
        tz = pz + fzDir * 4.5 + Math.sin(ang) * rad;
      } else if (ev === 'parade_conga' && m.isCore) {
        const followDist = 4.2 + i * 1.95;
        const wiggle = Math.sin(time * 4.2 - i * 0.85) * 0.95;
        tx = px + fxDir * followDist + fzDir * wiggle;
        tz = pz + fzDir * followDist - fxDir * wiggle;
      } else if (m.isCore) {
        const isSpot = i === spotlightIdx;
        const spread = (i - 3) * (isSpot ? 0.26 : 0.42);
        const leadDist = (isSpot ? 4.8 : 6.2 + (i % 3) * 2.5) + (m.zoomie > 0 ? 5.5 : 0);
        const h = heading + spread + Math.sin(time * 0.4 + i) * 0.28;
        tx = px - Math.sin(h) * leadDist;
        tz = pz - Math.cos(h) * leadDist;
      } else {
        if (distToPlayer > 34) {
          const spawnAng = heading + (Math.random() - 0.5) * 1.4;
          const r = 18 + Math.random() * 10;
          m.x = px - Math.sin(spawnAng) * r;
          m.z = pz - Math.cos(spawnAng) * r;
        }
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2.5 + Math.random() * 3.5;
          m.orbitAngle = Math.random() * Math.PI * 2;
        }
        const spd = m.zoomie > 0 ? 6.8 : 2.5 * (1 - calmness * 0.4);
        tx = m.x + Math.sin(m.orbitAngle) * spd;
        tz = m.z + Math.cos(m.orbitAngle) * spd;
      }
      const dx = tx - m.x;
      const dz = tz - m.z;
      const moveD = Math.hypot(dx, dz) || 1;
      const spd = Math.min(moveD * 1.5, m.isCore ? 6.5 - (eventSleepy ? 2.4 : calmness * 1.2) : m.zoomie > 0 ? 7.2 : 2.9);
      if (moveD > 0.25 && !q.sleepy && !(eventSleepy && moveD < 1.2)) {
        m.x += (dx / moveD) * spd * dt;
        m.z += (dz / moveD) * spd * dt;
      }
      const faceCenter = ev === 'campfire_circle' && campfire.active;
      const facePlayer = m.pied > 0 || m.pancake > 0 || eventSleepy;
      const wantH = faceCenter
        ? Math.atan2(campfire.x - m.x, campfire.z - m.z)
        : facePlayer
          ? Math.atan2(px - m.x, pz - m.z)
          : Math.atan2(dx, dz);
      m.heading = lerpAngle(m.heading, wantH, 1 - Math.exp(-7 * dt));
    }

    const mg = worldHeight(m.x, m.z);
    m.prevGroundY = mg;
    const isSleeping = q.sleepy || (eventDirector.active === 'cuddle_nap' && m.isCore);
    const hopFreq = feverActive > 0 || eventDirector.active === 'parade_conga' ? 8.5 : m.scared > 0 ? 13 : isSleeping ? 1.5 : 4.8;
    const hop = Math.abs(Math.sin(time * hopFreq + i));
    const flyLift = m.isFlying ? 1.05 + Math.sin(time * 2.8 + i) * 0.28 : 0;
    const bubbleLift = m.floatBubble > 0 ? 1.6 + Math.sin(time * 2.6 + i) * 0.35 : 0;
    const tumbleLift = m.tumble > 0 ? Math.sin((Math.PI * m.tumble) / 1.18) * 1.0 : 0;
    const scareHop = m.scared > 0 ? hop * 0.55 : 0;
    const lift = hop * (isSleeping ? 0.08 : m.isCore ? 0.42 : 0.28) + flyLift + bubbleLift + tumbleLift + scareHop + q.extraLift + Math.sin(m.boop * 3) * 0.9;
    m.rig.root.visible = !q.hideGhost;
    m.rig.root.position.set(m.x, mg + m.size * (m.pancake > 0 ? 0.22 : 0.92) + lift, m.z);
    m.rig.dreamBubble.visible = isSleeping;
    if (q.pollen || (i === spotlightIdx && Math.random() < 0.018)) fx.spawnBurst(m.rig.root.position, 1, 'star');

    if (m.pancake > 0) {
      const wob = Math.sin(time * 18 + i) * 0.1;
      m.rig.root.scale.set(m.size * (1.85 + wob), m.size * 0.22, m.size * (1.75 - wob));
    } else if (m.zoomie > 0 || q.bellySlide) {
      m.rig.root.scale.set(m.size * 1.15, m.size * 0.78, m.size * 1.3);
    } else {
      m.rig.root.scale.set(m.size, m.size * (0.94 + hop * 0.09 + beat.beatPulse * 0.07), m.size);
    }

    if (m.tumble > 0) {
      m.rig.root.rotation.x += dt * 10.5;
      m.rig.root.rotation.z = m.tumbleDir * Math.sin(time * 14) * 0.45;
    } else {
      m.rig.root.rotation.x = m.zoomie > 0 || q.bellySlide ? 0.38 : 0;
      m.rig.root.rotation.y = m.heading;
      m.rig.root.rotation.z =
        m.pied > 0 ? Math.sin(time * 18 + i) * 0.26 : m.lookBack > 0 ? Math.sin(time * 14 + i) * 0.32 : m.scared > 0 ? Math.sin(time * 18 + i) * 0.22 : eventDirector.active === 'parade_conga' ? Math.sin(time * 8 + i) * 0.24 : Math.sin(time * 4.5 + i) * 0.1;
    }

    m.rig.ears.forEach((ear, j) => (ear.rotation.z = (j ? 1 : -1) * (0.18 + hop * 0.2 + (m.scared > 0 ? 0.55 : 0))));
    m.rig.wings.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * (0.12 + Math.sin(time * (m.isFlying || m.scared > 0 ? 18 : 6)) * 0.48)));
    if (m.rig.tail) m.rig.tail.rotation.y = 0.85 * Math.sin(time * (m.lookBack > 0 ? 14 : 7) + i);
    m.rig.dizzyRing.visible = m.dizzy > 0 || m.pancake > 0 || m.tumble > 0 || m.pied > 0;
    if (m.rig.dizzyRing.visible) m.rig.dizzyRing.rotation.y += dt * 5.5;
    if (m.bubblePrison.visible) m.bubblePrison.scale.setScalar(1 + 0.04 * Math.sin(time * 6 + i));

    setPetMood3D(
      m.rig,
      isSleeping ? 'sleepy' : m.chew ? 'chomp' : m.boop || m.tumble || m.pancake || m.pied || m.scared > 0 ? 'boop' : joy || feverActive > 0 || m.lookBack || welcomeTimer > 0 || eventDirector.active === 'parade_conga' ? 'happy' : 'chill',
      (time + i) % 3.8 < 0.11,
      m.species === 'duck'
    );

    m.shade.visible = m.floatBubble === 0;
    const shScale = m.pancake > 0 ? 1.65 : Math.max(0.42, 1 - Math.max(0, lift) * 0.22);
    m.shade.position.set(m.x, mg + 0.06, m.z);
    m.shade.scale.set(m.size * shScale, m.size * shScale, 1);

    if (feverActive > 0 && Math.random() < 0.03) {
      fx.spawnBurst(m.rig.root.position, 2, 'star');
    }
  }

  // Update 3rd-person mischievous animal transformation avatar!
  if (activeForm) {
    const bounce = Math.abs(Math.sin(stridePhase)) * 0.34;
    activeForm.root.position.set(px, py + 0.88 + height + bounce, pz);
    activeForm.root.rotation.y = heading;
    activeForm.root.rotation.z = Math.sin(stridePhase) * 0.09;
    activeForm.ears.forEach((e, j) => (e.rotation.z = (j ? -1 : 1) * (0.2 + bounce * 0.6)));
    activeForm.wings.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * (0.15 + Math.sin(time * 10) * 0.35)));
    if (activeForm.tail) activeForm.tail.rotation.y = Math.sin(time * 8.5) * 0.55;
  }

  // Camera smoothly blends between 1st-person demon hands & 3rd-person follow cam!
  crouch += ((slide > 0 ? 0.88 : 0) - crouch) * (1 - Math.exp(-15 * dt));
  const bobY = Math.abs(Math.sin(stridePhase)) * 0.088 * runMix;
  const swayX = Math.sin(stridePhase) * 0.056 * runMix;
  shake = Math.max(0, shake - dt * 1.15);
  const shX = shake > 0 ? Math.sin(time * 48) * shake * 0.14 : 0;
  const shY = shake > 0 ? Math.cos(time * 53) * shake * 0.14 : 0;

  const backX = Math.sin(heading);
  const backZ = Math.cos(heading);
  const fpX = px + backZ * swayX + shX;
  const fpY = py + 1.86 + height - crouch + bobY + shY;
  const fpZ = pz - backX * swayX;

  const tpDist = 5.8;
  const tpX = px + backX * tpDist + shX;
  const tpY = py + 2.75 + height * 0.6 + shY;
  const tpZ = pz + backZ * tpDist;

  camera.position.set(
    T.MathUtils.lerp(fpX, tpX, camBlend),
    T.MathUtils.lerp(fpY, tpY, camBlend),
    T.MathUtils.lerp(fpZ, tpZ, camBlend)
  );
  const lookX = px + fxDir * 10;
  const lookZ = pz + fzDir * 10;
  const lookY = T.MathUtils.lerp(worldHeight(lookX, lookZ) + 0.9 + height * 0.55, py + 1.1 + height * 0.5, camBlend);
  camera.lookAt(
    T.MathUtils.lerp(lookX, px + fxDir * 2.5, camBlend),
    lookY,
    T.MathUtils.lerp(lookZ, pz + fzDir * 2.5, camBlend)
  );

  if (!reduced.matches) {
    const targetRoll = T.MathUtils.clamp(Math.sin(stridePhase) * 0.015 * runMix, -0.05, 0.05) * (1 - camBlend);
    laneRoll += (targetRoll - laneRoll) * (1 - Math.exp(-8 * dt));
    camera.rotateZ(laneRoll);
    const targetFov = baseFov + (feverActive > 0 ? 3.5 : 0) + (activeForm ? 2.8 : 0) + (slipBoost > 0 ? 2.5 : 0);
    if (Math.abs(targetFov - camera.fov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }
  }

  // First-person cute demon hands (visible whenever not fully zoomed out in 3rd-person!)
  paws.group.visible = camBlend < 0.32 && (!reduced.matches || pawL > 0 || pawR > 0);
  if (paws.group.visible) {
    pawL = Math.max(0, pawL - dt * 3.8);
    pawR = Math.max(0, pawR - dt * 3.8);
    const pLSin = Math.sin(stridePhase) * runMix;
    const pRSin = -pLSin;
    const reachL = Math.sin(pawL * Math.PI);
    const reachR = Math.sin(pawR * Math.PI);
    const pawHalfH = 0.64 * Math.tan((camera.fov * Math.PI) / 360);
    const pawX = Math.min(0.38, Math.max(0.145, pawHalfH * camera.aspect * 0.66));
    const pawY = -pawHalfH * 0.88 - camBlend * 0.45;
    paws.left.position.set(-pawX + reachL * pawX * 0.48, pawY + Math.abs(pLSin) * 0.06 + reachL * 0.22, -0.64 - pLSin * 0.09 - reachL * 0.22);
    paws.right.position.set(pawX - reachR * pawX * 0.48, pawY + Math.abs(pRSin) * 0.06 + reachR * 0.22, -0.64 - pRSin * 0.09 - reachR * 0.22);
    paws.left.rotation.set(0.28 + pLSin * 0.35 + reachL * 0.8, 0.24 - reachL * 0.4, -0.18 - pLSin * 0.15);
    paws.right.rotation.set(0.28 + pRSin * 0.35 + reachR * 0.8, -0.24 + reachR * 0.4, 0.18 + pRSin * 0.15);
    const showSparks = streak >= 3 || feverActive > 0 || transformCharge > 0;
    sparkL.visible = sparkR.visible = showSparks;
    if (showSparks) {
      sparkL.rotation.z = time * (feverActive > 0 || transformCharge > 0 ? 6.2 : 2.8);
      sparkR.rotation.z = -time * (feverActive > 0 || transformCharge > 0 ? 6.2 : 2.8);
    }
  }

  // Soft overlays (zero text!)
  if (smudgeTime > 0) {
    smudgeTime = Math.max(0, smudgeTime - dt);
    const a = Math.min(1, smudgeTime / 0.85);
    smudge.style.opacity = (a * 0.88).toFixed(3);
    smudge.style.transform = `scale(${(0.88 + (1 - a) * 0.22).toFixed(3)})`;
  } else if (smudge.style.opacity !== '0') {
    smudge.style.opacity = '0';
  }
  portalFlash = Math.max(0, portalFlash - dt * 1.45);
  const glowOp = portalFlash > 0.02
    ? Math.min(0.65, portalFlash * 0.55).toFixed(3)
    : transformCharge > 0
      ? ((1 - transformCharge / 0.9) * 0.36).toFixed(3)
      : feverActive > 0
        ? (0.3 + beat.beatPulse * 0.14).toFixed(3)
        : activeForm
          ? '0.16'
          : '0';
  if (feverGlow.style.opacity !== glowOp) feverGlow.style.opacity = glowOp;

  // Keep particle simulation steady
  elapsed += dt;
  while (elapsed >= 1 / 60) {
    fx.update(time, beat.beatPulse);
    elapsed -= 1 / 60;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
