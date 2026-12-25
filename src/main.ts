import { paceControl } from './motion';
import { roam } from './roam';
const walk=!new URLSearchParams(location.search).has('classic');
import { playground } from './islands';
import './style.css';
import * as THREE from 'three';
import { CalmAudio, type BeatState } from './audio';
import { THEMES_3D } from './themes';
import {
  createCapsuleEgg3D,
  createCloud3D,
  createPet3D,
  createPuddingDome3D,
  createSkyTexture,
  createTreat3D,
  setPetMood3D,
  type PetMood,
  type PetRig3D,
  type PetSpecies,
  type TreatKind
} from './models';
import { FxManager3D } from './fx';

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const audio = new CalmAudio();

// Renderer setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
const islands=playground(scene);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let themeIdx = islands.theme % THEMES_3D.length;
let skyTex = createSkyTexture(THEMES_3D[themeIdx]);
scene.background = skyTex;
scene.fog = new THREE.Fog(THEMES_3D[themeIdx].fogColor, 22, 46);

// Responsive camera
const camera = new THREE.PerspectiveCamera(walk?78:42, window.innerWidth / window.innerHeight, 0.1, 100);
function updateCameraFit() {
  const w = Math.max(window.innerWidth, document.documentElement.clientWidth || 1);
  const h = Math.max(window.innerHeight, document.documentElement.clientHeight || 1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if(walk){
    if(camera.position.lengthSq()===0)camera.position.set(0,1.75,6);
    camera.updateProjectionMatrix();
    return;
  }
  // Generous portrait pullback so the entire circular island + every toy fits cleanly on narrow phones!
  const portraitBoost = camera.aspect < 1 ? (1 - camera.aspect) * 20.5 : 0;
  camera.position.set(0, 6.4 + portraitBoost * 0.42, 13.8 + portraitBoost);
  camera.lookAt(0, 0.75, 0);
  camera.updateProjectionMatrix();
}
updateCameraFit();
window.addEventListener('resize', updateCameraFit);
window.addEventListener('fullscreenchange', () => setTimeout(updateCameraFit, 60));

// Soft Pixar-like studio lighting!
const hemiLight = new THREE.HemisphereLight(THEMES_3D[0].hemiSky, THEMES_3D[0].hemiGround, 1.15);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(THEMES_3D[0].keyColor, THEMES_3D[0].keyIntensity);
keyLight.position.set(6.5, 14, 9);
keyLight.castShadow = true;
const shadowRes = window.innerWidth < 540 ? 512 : 1024;
keyLight.shadow.mapSize.set(shadowRes, shadowRes);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 36;
const sLim = 11;
keyLight.shadow.camera.left = -sLim;
keyLight.shadow.camera.right = sLim;
keyLight.shadow.camera.top = sLim;
keyLight.shadow.camera.bottom = -sLim;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(THEMES_3D[0].rimColor, 0.72);
rimLight.position.set(-8, 6, -9);
scene.add(rimLight);

// Dreamy rounded cushion island stage!
const ARENA_R = 6.8;
const floorMat = new THREE.MeshPhysicalMaterial({
  color: THEMES_3D[0].floorTop,
  roughness: 0.42,
  metalness: 0.0,
  clearcoat: 0.35,
  clearcoatRoughness: 0.32
});
const floor = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_R, ARENA_R + 0.55, 0.9, 48), floorMat);
floor.position.y = -0.45;
floor.receiveShadow = true;
scene.add(floor);

const rimMat = new THREE.MeshPhysicalMaterial({
  color: THEMES_3D[0].floorRim,
  roughness: 0.32,
  clearcoat: 0.75
});
const floorRim = new THREE.Mesh(new THREE.TorusGeometry(ARENA_R + 0.05, 0.28, 16, 64), rimMat);
floorRim.rotation.x = Math.PI * 0.5;
floorRim.position.y = -0.04;
floorRim.receiveShadow = true;
scene.add(floorRim);

// Subtle cute decorative pastel pebbles / sprinkles around island rim
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2;
  const col = THEMES_3D[0].petColors[i % THEMES_3D[0].petColors.length];
  const pebble = new THREE.Mesh(
    new THREE.SphereGeometry(0.18 + (i % 2) * 0.08, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.28, clearcoat: 0.8 })
  );
  pebble.scale.set(1.2, 0.6, 1.0);
  pebble.position.set(Math.cos(a) * (ARENA_R - 0.12), 0.1, Math.sin(a) * (ARENA_R - 0.12));
  pebble.receiveShadow = true;
  scene.add(pebble);
}

// Fluffy 3D clouds drifting lazily around the sky!
const cloudObjs: { group: THREE.Group; mat: THREE.MeshStandardMaterial; speed: number; baseY: number; phase: number }[] = [];
for (let i = 0; i < 7; i++) {
  const c = createCloud3D(THEMES_3D[0].cloudColor);
  const s = 0.75 + Math.random() * 0.55;
  c.group.scale.setScalar(s);
  const by = 2.8 + Math.random() * 4.2;
  c.group.position.set((i - 3) * 4.2, by, -6.5 - Math.random() * 6.5);
  scene.add(c.group);
  cloudObjs.push({ group: c.group, mat: c.mat, speed: 0.004 + Math.random() * 0.005, baseY: by, phase: Math.random() * Math.PI * 2 });
}

// Centerpiece Giant Wobbly 3D Jelly Pudding Trampoline Dome!
const pudding = createPuddingDome3D(THEMES_3D[0].puddingColor);
pudding.group.position.set(0, 0.25, -3.1);
scene.add(pudding.group);
const puddingState = {
  wobble: 0,
  wobbleVel: 0,
  rx: 2.45,
  topY: 1.8
};

const fx = new FxManager3D(scene);

// Glowing ground Aim-Target Ring + 4 Slingshot Guide Dots for addictive precision Jelly Bowling!
const aimRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.95, 0.065, 10, 32),
  new THREE.MeshBasicMaterial({ color: 0xffdf5e, transparent: true, opacity: 0.85 })
);
aimRing.rotation.x = Math.PI * 0.5;
aimRing.visible = false;
scene.add(aimRing);

const aimDots: THREE.Mesh[] = Array.from({ length: 4 }, (_, idx) => {
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.18 - idx * 0.025, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 - idx * 0.16 })
  );
  dot.visible = false;
  scene.add(dot);
  return dot;
});

let camShake = 0;

// Mystery Gashapon / Surprise Capsule Egg! (Curiosity gap: tap 3x to hatch a RARE SHINY toy!)
const capsuleEgg = {
  active: false,
  mesh: null as THREE.Group | null,
  topHalf: null as THREE.Mesh | null,
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  taps: 0,
  wiggle: 0,
  timer: 320 // first mystery egg arrives quickly (~5s!)
};

function spawnCapsuleEgg() {
  if (capsuleEgg.active) return;
  const built = createCapsuleEgg3D();
  const ang = Math.random() * Math.PI * 2;
  const dist = 2.0 + Math.random() * 2.2;
  capsuleEgg.pos.set(Math.cos(ang) * dist, 5.5, Math.sin(ang) * dist + 1.0);
  capsuleEgg.vel.set(0, -0.04, 0);
  built.group.position.copy(capsuleEgg.pos);
  scene.add(built.group);
  capsuleEgg.mesh = built.group;
  capsuleEgg.topHalf = built.topHalf;
  capsuleEgg.taps = 0;
  capsuleEgg.wiggle = 0.25;
  capsuleEgg.active = true;
  fx.spawnRing(new THREE.Vector3(capsuleEgg.pos.x, 0.08, capsuleEgg.pos.z), 0xffdf5e, true);
  audio.playWhistle();
}

// ============================================================
// LIVING 3D PETS — Spawn/Despawn Lifecycle + Pick & Throw Bowling!
// ============================================================
const SPECIES: PetSpecies[] = ['bunny', 'kitty', 'bear', 'axolotl', 'octo', 'duck', 'sheep'];
const TREAT_KINDS: TreatKind[] = ['strawberry', 'macaron', 'star_cookie'];
const isMobile = () => window.innerWidth < 540;
const TARGET_PETS = isMobile() ? 7 : 9;

interface PetEntity {
  id: number;
  species: PetSpecies;
  colorIdx: number;
  rig: PetRig3D;
  halo: THREE.Mesh | null; // Rare shiny golden halo!
  shiny: boolean;
  bond: number; // 0..3 grows with petting/feeding/bouncing
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  targetScale: number;
  r: number;
  squish: number;
  squishVel: number;
  spinVel: THREE.Vector3;
  yaw: number;
  mood: PetMood;
  moodTimer: number;
  blinkTimer: number;
  hopTimer: number;
  phase: number;
  dragged: boolean;
  thrown: boolean;
  bowlingCombo: number;
  dizzyTimer: number;
  lifeTimer: number;
  despawning: boolean;
  hitstop: number;
  playTargetId: number | null;
  playTimer: number;
}

interface TreatEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  kind: TreatKind;
  eaten: boolean;
}

const pets: PetEntity[] = [];
const treats: TreatEntity[] = [];
let nextPetId = 1;
let spawnTimer = 0;

function spawnPet(x?: number, z?: number, species?: PetSpecies, fromSky = true, forceShiny = false) {
  const sp = species ?? SPECIES[Math.floor(Math.random() * SPECIES.length)];
  const colorIdx = Math.floor(Math.random() * THEMES_3D[themeIdx].petColors.length);
  const shiny = forceShiny || Math.random() < 0.16;
  const color = shiny ? 0xffe9a6 : THEMES_3D[themeIdx].petColors[colorIdx];
  const rig = createPet3D(sp, color);
  let halo: THREE.Mesh | null = null;
  if (shiny) {
    rig.bodyMat.emissive = new THREE.Color(0xffcf6b);
    rig.bodyMat.emissiveIntensity = 0.24;
    halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe56b })
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = 1.38;
    rig.root.add(halo);
  }
  const ang = Math.random() * Math.PI * 2;
  const dist = 1.4 + Math.random() * 3.4;
  const px = x ?? Math.cos(ang) * dist;
  const pz = z ?? Math.sin(ang) * dist + 0.8;
  const baseScale = isMobile() ? 0.82 : 0.92;
  const targetScale = baseScale * (0.9 + Math.random() * 0.22);

  rig.root.position.set(px, fromSky ? 6.8 : 0.95, pz);
  rig.root.scale.setScalar(fromSky ? 0.1 : targetScale);
  scene.add(rig.root);

  pets.push({
    id: nextPetId++,
    species: sp,
    colorIdx,
    rig,
    halo,
    shiny,
    bond: 0,
    pos: rig.root.position.clone(),
    vel: new THREE.Vector3(0, fromSky ? -0.05 : 0.14, 0),
    scale: fromSky ? 0.1 : targetScale,
    targetScale,
    r: 0.92 * targetScale,
    squish: 0,
    squishVel: -0.22,
    spinVel: new THREE.Vector3(),
    yaw: (Math.random() - 0.5) * 1.1,
    mood: fromSky ? 'happy' : 'chill',
    moodTimer: fromSky ? 85 : 0,
    blinkTimer: 60 + Math.floor(Math.random() * 140),
    hopTimer: 40 + Math.floor(Math.random() * 120),
    phase: Math.random() * Math.PI * 2,
    dragged: false,
    thrown: false,
    bowlingCombo: 0,
    dizzyTimer: 0,
    lifeTimer: shiny ? 2800 : 1450 + Math.floor(Math.random() * 950),
    despawning: false,
    hitstop: 0,
    playTargetId: null,
    playTimer: 120 + Math.floor(Math.random() * 160)
  });

  if (fromSky) {
    fx.spawnRing(new THREE.Vector3(px, 0.08, pz), shiny ? 0xffdf5e : 0xffffff, true);
    if (shiny) fx.spawnBurst(new THREE.Vector3(px, 1.5, pz), 10, 'star');
  }
}

// Seed initial toybox friends nicely arranged around the jelly pudding (guarantee 1 rare shiny friend on screen!)
for (let i = 0; i < TARGET_PETS; i++) {
  const a = (i / TARGET_PETS) * Math.PI * 1.7 - Math.PI * 0.35;
  const dist = i % 2 === 0 ? 2.5 : 4.1;
  spawnPet(Math.cos(a) * dist, Math.sin(a) * dist + 0.8, SPECIES[i % SPECIES.length], false, i === 0);
}
// Drop a welcoming Mystery Capsule Egg right away for immediate curiosity delight!
spawnCapsuleEgg();

// Cute 3D "Peek-a-Boo!" Camera Jump-Scare Pet!
const peekState = {
  active: false,
  timer: 0,
  cooldown: 1800,
  progress: 0,
  rig: null as PetRig3D | null
};

function startPeekaboo3D() {
  if (peekState.active) return;
  const spPool: PetSpecies[] = ['kitty', 'bunny', 'bear', 'duck', 'sheep', 'axolotl'];
  const sp = spPool[Math.floor(Math.random() * spPool.length)];
  const c = THEMES_3D[themeIdx].petColors[Math.floor(Math.random() * 7)];
  peekState.rig = createPet3D(sp, c);
  peekState.rig.root.scale.setScalar(1.38);
  setPetMood3D(peekState.rig, 'boop', false, sp === 'duck');
  scene.add(peekState.rig.root);
  peekState.active = true;
  peekState.timer = 155;
  peekState.progress = 0;
  audio.react('grumpy');
  audio.playPeekaboo();
}

function spawnTreat3D(x: number, z: number) {
  if (treats.length >= 8) {
    const old = treats.shift()!;
    scene.remove(old.mesh);
  }
  const kind = TREAT_KINDS[Math.floor(Math.random() * TREAT_KINDS.length)];
  const mesh = createTreat3D(kind);
  mesh.position.set(x, 3.6, z);
  scene.add(mesh);
  treats.push({
    mesh,
    pos: mesh.position,
    vel: new THREE.Vector3(0, -0.05, 0),
    kind,
    eaten: false
  });
  fx.spawnBurst(new THREE.Vector3(x, 1.2, z), 5, 'star');
}

function applyTheme3D(idx: number) {
  const th = THEMES_3D[idx];
  const layout=islands.load(th);
  pudding.group.position.set(layout.x,.25,layout.z);
  skyTex.dispose();
  skyTex = createSkyTexture(th);
  scene.background = skyTex;
  (scene.fog as THREE.Fog).color.setHex(th.fogColor);
  floorMat.color.setHex(th.floorTop);
  rimMat.color.setHex(th.floorRim);
  hemiLight.color.setHex(th.hemiSky);
  hemiLight.groundColor.setHex(th.hemiGround);
  keyLight.color.setHex(th.keyColor);
  keyLight.intensity = th.keyIntensity;
  rimLight.color.setHex(th.rimColor);
  pudding.mat.color.setHex(th.puddingColor);
  for (const c of cloudObjs) c.mat.color.setHex(th.cloudColor);
  for (const p of pets) {
    if (!p.shiny && p.species !== 'bear' && p.species !== 'duck' && p.species !== 'sheep' && p.species !== 'axolotl') {
      p.rig.bodyMat.color.setHex(th.petColors[p.colorIdx % th.petColors.length]);
    }
  }
  const hex = '#' + new THREE.Color(th.skyTop).getHexString();
  document.body.style.background = hex;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', hex);
}

// ============================================================
// INTERACTION: Raycast Pick, Aim, Throw Bowling, Tap Snacks & Bubbles!
// ============================================================
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.2);
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();

let grabbedPet: PetEntity | null = null;
let dragPrev = new THREE.Vector3();
let dragVel = new THREE.Vector3();
let pointerNormX = 0;
let pointerNormY = 0;
let lastTapTime = -Infinity;
let tapStreak = 0;

function toNDC(clientX: number, clientY: number) {
  ndc.x = (clientX / window.innerWidth) * 2 - 1;
  ndc.y = -(clientY / window.innerHeight) * 2 + 1;
  pointerNormX = ndc.x;
  pointerNormY = ndc.y;
}

function triggerFiesta3D() {
  audio.playBloomChord();
  puddingState.wobbleVel += 0.45;
  fx.spawnRing(new THREE.Vector3(0, 0.2, 0), 0xff85b8, true);
  for (const p of pets) {
    p.vel.y = 0.26 + Math.random() * 0.1;
    p.squishVel = -0.28;
    p.mood = 'happy';
    p.moodTimer = 140;
    fx.spawnBurst(p.pos, 4, 'heart');
  }
  for (let i = 0; i < 4; i++) fx.spawnBubble();
  if (pets.length < TARGET_PETS + 2) spawnPet();
}

function nextIsland(){
  islands.advance();
  themeIdx=islands.theme % THEMES_3D.length;
  applyTheme3D(themeIdx);
  gameTime=0;
}
let idleSeconds=0, dancing=false, holding=false;
const danceCenter=new THREE.Vector3();
window.addEventListener('pointerup',()=>holding=false);
window.addEventListener('pointercancel',()=>holding=false);
window.addEventListener('blur',()=>holding=false);
let gameTime=0, game=0, lastPoke=-Infinity, pokes=0;
canvas.addEventListener('pointerdown',e=>{
  idleSeconds=0;
  holding=true;
  audio.unlock();

  if(!walk)tap(e);
});
const pace=walk?paceControl(()=>audio.unlock()):null;
{
  const back=document.createElement('a');
  back.className='portal';
  back.href='./';
  back.setAttribute('aria-label','Trail');
  back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19c1-4 4.2-6.5 4.2-10S8.5 5.5 10.5 5"/><path d="M18 19c-1-4-4.2-6.5-4.2-10s1.7-3.5-.3-4"/><path d="M12 16.5v-1.2M12 12v-1"/></svg>';
  if(!walk)back.style.right='max(14px,env(safe-area-inset-right))';
  back.oncontextmenu=e=>e.preventDefault();
  document.body.append(back);
}
const move=walk?roam(canvas,camera,nextIsland,tap,()=>!!pace?.parked):null;
function tap(e:PointerEvent){
  toNDC(e.clientX, e.clientY);

  raycaster.setFromCamera(ndc, camera);
  const toys:THREE.Object3D[]=[islands.ball,pudding.group,...fx.bubbles.map(b=>b.mesh),
    ...pets.filter(p=>!p.despawning).map(p=>p.rig.root)];
  if(capsuleEgg.active && capsuleEgg.mesh)toys.push(capsuleEgg.mesh);
  if(peekState.active && peekState.rig)toys.push(peekState.rig.root);
  let hit:THREE.Object3D|null=raycaster.intersectObjects(toys,true).find(h=>{
    for(let obj:THREE.Object3D|null=h.object;obj;obj=obj.parent)if(!obj.visible)return false;
    return true;
  })?.object??null;
  while(hit && !toys.includes(hit))hit=hit.parent;
  if (hit===islands.ball && islands.kick(raycaster)) {
    tapStreak=0;
    return;
  }
  if(hit || peekState.active)lastTapTime=-Infinity;
  const now = performance.now();
  tapStreak = now - lastTapTime < 340 ? tapStreak + 1 : 1;
  lastTapTime = hit ? -Infinity : now;

  if (tapStreak === 3) {
    nextIsland();
    triggerFiesta3D();
    tapStreak = 0;
    return;
  }
  if (tapStreak === 2) {
    triggerFiesta3D();
    return;
  }

  raycaster.setFromCamera(ndc, camera);

  // 1. Tap Peek-a-Boo giant close-up face!
  if (peekState.active && peekState.rig) {
    if (hit===peekState.rig.root) {
      peekState.timer=Math.min(20,peekState.timer);
      setPetMood3D(peekState.rig, 'happy', false, false);
      fx.spawnBurst(peekState.rig.root.position.clone(), 9, 'heart');
      audio.playGiggle();
      return;
    }
  }

  // 1b. Tap the Mystery Gashapon Capsule Egg (3 taps -> POP! rare shiny toy + macaron feast!)
  if (capsuleEgg.active && capsuleEgg.mesh && hit===capsuleEgg.mesh) {
    capsuleEgg.taps++;
    capsuleEgg.wiggle = 0.55;
    capsuleEgg.vel.y = 0.14;
    fx.spawnBurst(capsuleEgg.pos, 6, 'star');
    audio.playCombo(capsuleEgg.taps * 2);
    if (capsuleEgg.taps >= 3) {
      const hx = capsuleEgg.pos.x;
      const hz = capsuleEgg.pos.z;
      scene.remove(capsuleEgg.mesh);
      capsuleEgg.mesh = null;
      capsuleEgg.topHalf = null;
      capsuleEgg.active = false;
      capsuleEgg.timer = 950 + Math.floor(Math.random() * 450);
      camShake = 0.35;
      fx.spawnRing(new THREE.Vector3(hx, 0.2, hz), 0xffdf5e, true);
      fx.spawnBurst(new THREE.Vector3(hx, 1.2, hz), 16, 'mix');
      audio.playBloomChord();
      // Guaranteed RARE SHINY baby toy hatch!
      spawnPet(hx, hz, undefined, false, true);
      spawnTreat3D(hx + 1.1, hz);
      spawnTreat3D(hx - 1.1, hz + 0.6);
    }
    return;
  }

  // 2. Pop 3D soap bubbles!
  for (let i = fx.bubbles.length - 1; i >= 0; i--) {
    if (hit===fx.bubbles[i].mesh) {
      fx.popBubble(i);
      audio.playPop(1.0);
      return;
    }
  }

  // 3. Pick up ANY 3D pet to carry & THROW into other mobs!
  for (let i = pets.length - 1; i >= 0; i--) {
    const p = pets[i];
    if (p.despawning) continue;
    if (hit===p.rig.root) {
      if(walk){
        pokes=now-lastPoke<2300?pokes+1:1;
        lastPoke=now;
        if(pokes===2)audio.react('flustered');
        if(pokes>=3)audio.react('grumpy');
        const away=Math.atan2(p.pos.x-camera.position.x,p.pos.z-camera.position.z);
        p.vel.set(.135*Math.sin(away),.22,.135*Math.cos(away));
        p.squishVel=-.28;
        p.mood='boop';p.moodTimer=75;p.hopTimer=20;
        fx.spawnBurst(p.pos,5,'heart');
        return;
      }
      grabbedPet = p;
      p.dragged = true;
      p.thrown = false;
      p.bowlingCombo = 0;
      p.bond = Math.min(3, p.bond + 1);
      p.mood = 'boop';
      p.moodTimer = 100;
      p.squishVel = -0.3;
      dragPrev.copy(p.pos);
      dragVel.set(0, 0, 0);
      fx.spawnBurst(p.pos, 4, 'heart');
      audio.playBloop(1.1);
      return;
    }
  }

  // 4. Poke the Giant Wobbly 3D Jelly Pudding!
  if (hit===pudding.group) {
    puddingState.wobbleVel += 0.42;
    fx.spawnRing(new THREE.Vector3(pudding.group.position.x, puddingState.topY, pudding.group.position.z), 0xffffff, true);
    fx.spawnBurst(new THREE.Vector3(pudding.group.position.x, puddingState.topY + 0.4, pudding.group.position.z), 7, 'star');
    audio.playBoing();
    for (const p of pets) {
      const dx = p.pos.x - pudding.group.position.x;
      const dz = p.pos.z - pudding.group.position.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 4.5) {
        p.vel.y = 0.25 + Math.random() * 0.08;
        p.vel.x += (dx / d) * 0.1;
        p.vel.z += (dz / d) * 0.1;
        p.squishVel = -0.26;
        p.mood = 'happy';
        p.moodTimer = 95;
      }
    }
    return;
  }

  // 5. Tap empty island floor -> drop a bouncy 3D snack + chord-locked musical chime!
  if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
    const dist = Math.hypot(hitPoint.x, hitPoint.z);
    if (dist < ARENA_R - 0.5) {
      spawnTreat3D(hitPoint.x, hitPoint.z);
      fx.spawnRing(new THREE.Vector3(hitPoint.x, 0.06, hitPoint.z), 0xffe066, true);
      audio.playChime(e.clientY / window.innerHeight);
    }
  }
}

window.addEventListener('pointermove', (e) => {
  toNDC(e.clientX, e.clientY);
  if (!grabbedPet) return;
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
    hitPoint.x = Math.max(-ARENA_R + 0.9, Math.min(ARENA_R - 0.9, hitPoint.x));
    hitPoint.z = Math.max(-ARENA_R + 0.9, Math.min(ARENA_R - 0.9, hitPoint.z));
    dragVel.subVectors(hitPoint, dragPrev).multiplyScalar(0.65);
    dragPrev.copy(grabbedPet.pos);
    grabbedPet.pos.lerp(hitPoint, 0.55);
    grabbedPet.vel.set(0, 0, 0);

    // Show glowing floor aim ring + 4 slingshot guide dots!
    aimRing.visible = true;
    aimRing.position.set(grabbedPet.pos.x, 0.08, grabbedPet.pos.z);
    aimDots.forEach((dot, idx) => {
      const f = (idx + 1) * 3.8;
      dot.visible = Math.hypot(dragVel.x, dragVel.z) > 0.03;
      dot.position.set(
        grabbedPet!.pos.x + dragVel.x * f,
        Math.max(0.35, grabbedPet!.pos.y - idx * 0.25),
        grabbedPet!.pos.z + dragVel.z * f
      );
    });
  }
});

window.addEventListener('pointerup', () => {
  aimRing.visible = false;
  aimDots.forEach(d => { d.visible = false; });
  if (!grabbedPet) return;
  const p = grabbedPet;
  p.dragged = false;
  // Launch on a juicy 3D parabolic bowling throw!
  const throwSpd = Math.hypot(dragVel.x, dragVel.z);
  p.vel.set(
    Math.max(-0.42, Math.min(0.42, dragVel.x * 0.72)),
    throwSpd > 0.06 ? 0.16 + Math.min(0.14, throwSpd * 0.3) : 0.06,
    Math.max(-0.42, Math.min(0.42, dragVel.z * 0.72))
  );
  if (throwSpd > 0.06) {
    p.thrown = true;
    p.bowlingCombo = 0;
    p.spinVel.set(p.vel.z * 0.8, 0.12, -p.vel.x * 0.8);
    p.mood = 'boop';
    p.moodTimer = 75;
    audio.playGiggle();
  } else {
    p.mood = 'happy';
    p.moodTimer = 90;
  }
  grabbedPet = null;
});

// ============================================================
// MAIN 3D SIMULATION & ANIMATION LOOP
// ============================================================
const clock = new THREE.Clock();
let time = 0;
let liveBeat: BeatState = audio.getBeatState();

// Mobile & Accessibility UX Safeguards:
let tabHidden = false;
window.addEventListener('pointercancel', () => {
  aimRing.visible = false;
  aimDots.forEach(d => { d.visible = false; });
  if (grabbedPet) {
    grabbedPet.dragged = false;
    grabbedPet = null;
  }
});
document.addEventListener('visibilitychange', () => {
  tabHidden = document.hidden;
  if (tabHidden) audio.suspend();
  else audio.resume();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') audio.toggleMute();
});
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
});

function update() {
  if (tabHidden) {
    requestAnimationFrame(update);
    return;
  }
  const dt=Math.min(.05,clock.getDelta());
  time+=dt;
  if(islands.tick(dt,time)){
    audio.react('relief');
    fx.spawnBurst(islands.pos.clone(),8,'heart');
    for(const p of pets) if(!p.dragged&&!p.thrown&&!p.despawning){
      p.vel.y=.17;p.mood='happy';p.moodTimer=55;
    }
  }
  liveBeat = audio.getBeatState();

  if(move){
    move(dt);
    const dx=camera.position.x-pudding.group.position.x;
    const dz=camera.position.z-pudding.group.position.z;
    camera.position.y=1.75+1.7*(1-THREE.MathUtils.smoothstep(Math.hypot(dx,dz),0,2.85));
    idleSeconds=holding ? 0 : idleSeconds+dt;
    const party=idleSeconds>9 && (idleSeconds-9)%42<13;
    if(party!==dancing){
      dancing=party;
      if(dancing){
        camera.getWorldDirection(danceCenter);
        danceCenter.y=0;
        danceCenter.normalize().multiplyScalar(4.5).add(camera.position);
        danceCenter.y=0;
        danceCenter.clampLength(0,3.5);
        for(const p of pets)p.hopTimer=0;
        audio.react('dance');
      }else gameTime=0;
    }
    gameTime-=dt;
    if(!dancing && gameTime<=0){
      game=(game+1+Math.floor(Math.random()*2))%3;
      audio.react(game===1?'chase':game===2?'dash':'curious');
      gameTime=12+Math.random()*16;
    }
  }else{
  // Subtle parallax breathing camera sway + punch micro-shake on jackpots!
  const portraitBoost = camera.aspect < 1 ? (1 - camera.aspect) * 20.5 : 0;
  camShake *= 0.86;
  const sxShake = (Math.random() - 0.5) * camShake;
  const syShake = (Math.random() - 0.5) * camShake;
  const targetCamX = pointerNormX * 1.15 + Math.sin(time * 0.35) * 0.45 + sxShake;
  const targetCamY = 6.4 + portraitBoost * 0.42 - pointerNormY * 0.45 + liveBeat.beatPulse * 0.12 + syShake;
  camera.position.x += (targetCamX - camera.position.x) * 0.06;
  camera.position.y += (targetCamY - camera.position.y) * 0.06;
  camera.lookAt(0, 0.75, 0);

  }
  // Drifting fluffy 3D clouds
  for (const c of cloudObjs) {
    c.group.position.x += c.speed;
    c.group.position.y = c.baseY + Math.sin(time * 0.55 + c.phase) * 0.25;
    if (c.group.position.x > 16) c.group.position.x = -16;
  }

  // Mystery Gashapon Capsule Egg bounce & enticing curiosity wiggle!
  if (capsuleEgg.active && capsuleEgg.mesh) {
    capsuleEgg.vel.y -= 0.015;
    capsuleEgg.pos.add(capsuleEgg.vel);
    if (capsuleEgg.pos.y < 0.68) {
      capsuleEgg.pos.y = 0.68;
      if (Math.abs(capsuleEgg.vel.y) > 0.04) capsuleEgg.vel.y = Math.abs(capsuleEgg.vel.y) * 0.45;
      else capsuleEgg.vel.y = 0;
    }
    capsuleEgg.wiggle *= 0.9;
    capsuleEgg.mesh.position.copy(capsuleEgg.pos);
    capsuleEgg.mesh.rotation.z = Math.sin(time * (7 + capsuleEgg.taps * 4)) * (0.09 + capsuleEgg.wiggle);
    capsuleEgg.mesh.rotation.y += 0.02 + capsuleEgg.taps * 0.03;
    if (capsuleEgg.topHalf) {
      capsuleEgg.topHalf.position.y = capsuleEgg.taps >= 2 ? 0.12 : capsuleEgg.taps === 1 ? 0.05 : 0;
    }
    if (Math.random() < 0.05) {
      fx.spawnBurst(new THREE.Vector3(capsuleEgg.pos.x, capsuleEgg.pos.y + 0.5, capsuleEgg.pos.z), 1, 'star');
    }
  } else {
    capsuleEgg.timer--;
    if (capsuleEgg.timer <= 0) spawnCapsuleEgg();
  }

  // Giant wobbly 3D jelly pudding spring!
  puddingState.wobbleVel += -puddingState.wobble * 0.16;
  puddingState.wobbleVel *= 0.84;
  puddingState.wobble = Math.max(-0.24, Math.min(0.24, puddingState.wobble + puddingState.wobbleVel));
  const pBeat = liveBeat.beatPulse * (liveBeat.playing ? 0.055 + liveBeat.hype * 0.04 : 0.02);
  pudding.group.scale.set(
    1 + puddingState.wobble + pBeat,
    1 - puddingState.wobble * 0.85 + pBeat * 0.5,
    1 + puddingState.wobble + pBeat
  );
  pudding.faceEyesHappy.visible = Math.abs(puddingState.wobble) > 0.05;
  pudding.faceEyesNormal.visible = !pudding.faceEyesHappy.visible;

  // Dynamic spawning & despawning lifecycle!
  spawnTimer--;
  const alive = pets.filter(p => !p.despawning).length;
  if (alive < TARGET_PETS && spawnTimer <= 0) {
    spawnPet();
    spawnTimer = 85;
  }

  // Update 3D snacks
  for (let i = treats.length - 1; i >= 0; i--) {
    const tr = treats[i];
    if (tr.eaten) {
      scene.remove(tr.mesh);
      treats.splice(i, 1);
      continue;
    }
    tr.vel.y -= 0.014;
    tr.pos.add(tr.vel);
    if (tr.pos.y < 0.36) {
      tr.pos.y = 0.36;
      tr.vel.y = Math.abs(tr.vel.y) > 0.04 ? Math.abs(tr.vel.y) * 0.45 : 0;
    }
    tr.mesh.rotation.y += 0.035;
  }

  // Update every 3D toy creature!
  for (let i = pets.length - 1; i >= 0; i--) {
    const p = pets[i];
    if (p.hitstop > 0) {
      p.hitstop--;
      continue;
    }

    p.squishVel += -p.squish * 0.14;
    p.squishVel *= 0.78;
    p.squish = Math.max(-0.18, Math.min(0.18, p.squish + p.squishVel));

    if (p.moodTimer > 0) {
      p.moodTimer--;
      if (p.moodTimer === 0 && p.mood !== 'sleepy') p.mood = 'chill';
    }
    if (p.dizzyTimer > 0) p.dizzyTimer--;
    p.blinkTimer--;
    if (p.blinkTimer <= 0) p.blinkTimer = 85 + Math.floor(Math.random() * 170);

    // Smooth pop-in & float-away despawn lifecycle!
    if (p.despawning) {
      p.vel.y = 0.065;
      p.pos.add(p.vel);
      p.scale *= 0.985;
      p.rig.root.position.copy(p.pos);
      p.rig.root.scale.setScalar(Math.max(0.01, p.scale));
      p.rig.root.rotation.y += 0.06;
      if (p.pos.y > 7.5 || p.scale < 0.08) {
        scene.remove(p.rig.root);
        pets.splice(i, 1);
      }
      continue;
    }

    p.scale += (p.targetScale - p.scale) * 0.12;
    p.lifeTimer--;
    if (p.lifeTimer <= 0 && !p.dragged && alive >= TARGET_PETS) {
      p.despawning = true;
      p.mood = 'happy';
      fx.spawnBurst(p.pos, 5, 'heart');
      continue;
    }

    if (!p.dragged) {
      // Gravity & bouncing physics!
      p.vel.y -= 0.014;
      p.pos.add(p.vel);

      // Floor bounce!
      const floorY = p.r * 0.88;
      if (p.pos.y < floorY) {
        p.pos.y = floorY;
        if (Math.abs(p.vel.y) > 0.065) {
          p.vel.y = Math.abs(p.vel.y) * 0.42;
          p.squishVel = -0.22;
        } else {
          p.vel.y = 0;
        }
        p.vel.x *= 0.88;
        p.vel.z *= 0.88;
        if (p.thrown && Math.hypot(p.vel.x, p.vel.z) < 0.05) p.thrown = false;
      }

      // Giant 3D Jelly Pudding Trampoline bounce!
      const pdx = p.pos.x - pudding.group.position.x;
      const pdz = p.pos.z - pudding.group.position.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < puddingState.rx && p.pos.y - p.r < puddingState.topY && p.vel.y < 0.02) {
        p.pos.y = puddingState.topY + p.r;
        p.vel.y = 0.28 + Math.random() * 0.08;
        p.vel.x += (pdx / (pd || 1)) * 0.09;
        p.vel.z += (pdz / (pd || 1)) * 0.09;
        p.squishVel = -0.28;
        p.mood = 'happy';
        p.moodTimer = 90;
        puddingState.wobbleVel += 0.34;
        fx.spawnRing(new THREE.Vector3(p.pos.x, puddingState.topY, p.pos.z), 0xffffff, true);
        fx.spawnBurst(p.pos, 5, 'star');
        audio.playBoing();
      }

      // Soft round island boundary wall bounce!
      const dEdge = Math.hypot(p.pos.x, p.pos.z);
      const maxR = ARENA_R - p.r - 0.15;
      if (dEdge > maxR) {
        const nx = p.pos.x / dEdge;
        const nz = p.pos.z / dEdge;
        p.pos.x = nx * maxR;
        p.pos.z = nz * maxR;
        const vn = p.vel.x * nx + p.vel.z * nz;
        if (vn > 0) {
          p.vel.x -= 1.65 * vn * nx;
          p.vel.z -= 1.65 * vn * nz;
          p.squishVel = -0.16;
        }
      }

      if(islands.touch(p.pos,p.r)){
        p.mood='happy';p.moodTimer=45;p.squishVel=-.15;
      }
      // Autonomous hopping AI: chase treats OR playfully hop to friends!
      if(walk && p.pos.distanceToSquared(camera.position)<5) p.hopTimer=Math.min(p.hopTimer,6);
      p.hopTimer--;
      const grounded = p.pos.y <= floorY + 0.06;
      if (grounded && !p.thrown && p.hopTimer <= 0) {
        p.hopTimer = 55 + Math.floor(Math.random() * 95);
        // Look for nearest snack first!
        let targetPos: THREE.Vector3 | null = null;
        const distance=Math.hypot(p.pos.x-camera.position.x,p.pos.z-camera.position.z);
        if(dancing){
          const a=2*Math.PI*i/pets.length+time*.66;
          targetPos=new THREE.Vector3(danceCenter.x+Math.cos(a)*2.1,0,danceCenter.z+Math.sin(a)*1.5);
          p.hopTimer=18;
          p.mood='happy'; p.moodTimer=35;
        } else if(walk && distance<2.1){
          // Dodge sideways at the rim so a chase can turn back into the island.
          const bearing=Math.atan2(p.pos.x-camera.position.x,p.pos.z-camera.position.z);
          const turn=Math.hypot(p.pos.x,p.pos.z)>4 ? 1.9 : .52;
          const angle=bearing+(p.id%2?turn:-turn);
          targetPos=p.pos.clone().add(new THREE.Vector3(Math.sin(angle),0,Math.cos(angle)));
          p.hopTimer=19;
        } else if (treats.length > 0) {
          let best = 99;
          for (const tr of treats) {
            const d = p.pos.distanceTo(tr.pos);
            if (d < best) {
              best = d;
              targetPos = tr.pos;
            }
          }
        } else {
          // Otherwise play with a friend or explore the jelly pudding!
          const roll = Math.random();
          if(walk && game===1 && distance>2.6){
            targetPos=camera.position;
            p.hopTimer=27;
          } else if(walk && game===2 && pets.length>1){
            targetPos=pets[(i+1)%pets.length].pos;
            p.hopTimer=30;
          } else if ((walk || p.id%3===0) && roll<.78) {
            targetPos=islands.pos;
            p.hopTimer=35;
          } else if (roll < 0.35 && pets.length > 1) {
            const buddy = pets[Math.floor(Math.random() * pets.length)];
            if (buddy.id !== p.id) targetPos = buddy.pos;
          } else if (roll < 0.55) {
            targetPos = pudding.group.position;
          }
        }

        if (targetPos) {
          const dx = targetPos.x - p.pos.x;
          const dz = targetPos.z - p.pos.z;
          const d = Math.hypot(dx, dz) || 1;
          p.vel.x += (dx / d) * (0.08 + Math.random() * 0.04);
          p.vel.z += (dz / d) * (0.08 + Math.random() * 0.04);
          p.vel.y = 0.14 + Math.random() * 0.06;
          p.yaw = Math.atan2(dx, dz);
        } else {
          const ang = Math.random() * Math.PI * 2;
          p.vel.x += Math.cos(ang) * 0.06;
          p.vel.z += Math.sin(ang) * 0.06;
          p.vel.y = 0.12;
          p.yaw = Math.atan2(Math.cos(ang), Math.sin(ang));
        }
        p.squishVel = -0.18;
      }

      // Check treat chomp!
      for (const tr of treats) {
        if (!tr.eaten && p.pos.distanceTo(tr.pos) < p.r + 0.55) {
          tr.eaten = true;
          p.mood = 'chomp';
          p.moodTimer = 90;
          p.vel.y = 0.16;
          p.squishVel = -0.26;
          fx.spawnBurst(tr.pos, 7, 'heart');
          audio.playChomp();
        }
      }
    }

    // Pet-to-pet 3D Jelly Bowling Collisions!
    for (let j = i - 1; j >= 0; j--) {
      const o = pets[j];
      if (o.despawning || p.despawning) continue;
      const dx = o.pos.x - p.pos.x;
      const dy = o.pos.y - p.pos.y;
      const dz = o.pos.z - p.pos.z;
      const d = Math.hypot(dx, dy, dz) || 0.001;
      const minD = p.r + o.r;
      if (d < minD) {
        const nx = dx / d;
        const ny = dy / d;
        const nz = dz / d;
        const overlap = (minD - d) * 0.52;
        if (!p.dragged) {
          p.pos.x -= nx * overlap;
          p.pos.z -= nz * overlap;
        }
        if (!o.dragged) {
          o.pos.x += nx * overlap;
          o.pos.z += nz * overlap;
        }

        const relSpd = Math.hypot(p.vel.x - o.vel.x, p.vel.z - o.vel.z);
        if (p.thrown || o.thrown || relSpd > 0.14) {
          // JUICY 3D JELLY BOWLING STRIKE!
          const hitter = p.thrown ? p : o;
          const victim = hitter === p ? o : p;
          hitter.bowlingCombo++;
          victim.vel.x += nx * 0.24 * (hitter === p ? 1 : -1);
          victim.vel.z += nz * 0.24 * (hitter === p ? 1 : -1);
          victim.vel.y = Math.max(victim.vel.y, 0.22);
          victim.dizzyTimer = 110;
          victim.mood = 'boop';
          victim.moodTimer = 95;
          victim.squishVel = -0.34;
          victim.hitstop = 3;
          hitter.hitstop = 2;
          hitter.vel.x *= 0.45;
          hitter.vel.z *= 0.45;
          hitter.thrown = false;
          victim.thrown = relSpd > 0.18;
          victim.bowlingCombo = hitter.bowlingCombo;

          fx.spawnRing(new THREE.Vector3((p.pos.x + o.pos.x) / 2, (p.pos.y + o.pos.y) / 2, (p.pos.z + o.pos.z) / 2), hitter.bowlingCombo >= 2 ? 0xff7eb6 : 0xffdf5e, false);
          fx.spawnBurst(victim.pos, hitter.bowlingCombo >= 2 ? 12 : 8, 'mix');
          audio.playCombo(hitter.bowlingCombo);
          camShake = Math.min(0.45, 0.12 + hitter.bowlingCombo * 0.08);
          if (hitter.bowlingCombo >= 2) {
            // Escalating chain-strike jackpot reward: bonus snack drop!
            spawnTreat3D(victim.pos.x, victim.pos.z);
          }
        } else {
          // Gentle cozy cuddle squish!
          p.vel.x -= nx * 0.015;
          p.vel.z -= nz * 0.015;
          o.vel.x += nx * 0.015;
          o.vel.z += nz * 0.015;
        }
      }
    }

    // Apply transforms, beat-bounce, swimming limbs, & moody vinyl faces!
    const beatBounce = liveBeat.beatPulse * (liveBeat.playing ? 0.065 + liveBeat.hype * 0.04 : 0.025);
    const sx = p.scale * (1 + p.squish + beatBounce);
    const sy = p.scale * (1 - p.squish * 0.85 + beatBounce * 0.5);
    const sz = p.scale * (1 + p.squish + beatBounce);

    p.rig.root.position.copy(p.pos);
    p.rig.root.scale.set(sx, sy, sz);
    const facing=dancing?Math.atan2(camera.position.x-p.pos.x,camera.position.z-p.pos.z):p.yaw;
    const turn=facing-p.rig.root.rotation.y;
    p.rig.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*.12;
    p.rig.root.rotation.z=dancing&&!reduced.matches ? .16*Math.sin(time*6.28+i*.78):0;
    p.rig.bodyGroup.rotation.x += p.spinVel.x;
    p.rig.bodyGroup.rotation.z += p.spinVel.z;
    p.spinVel.multiplyScalar(0.92);
    if (!p.thrown && p.pos.y <= p.r * 0.94) {
      p.rig.bodyGroup.rotation.x *= 0.82;
      p.rig.bodyGroup.rotation.z *= 0.82;
    }

    // Animate rare shiny golden halo!
    if (p.halo) {
      p.halo.position.y = 1.38 + Math.sin(time * 4 + p.phase) * 0.08;
      p.halo.rotation.z += 0.03;
      if (Math.random() < 0.025) {
        fx.spawnBurst(new THREE.Vector3(p.pos.x, p.pos.y + 1.2, p.pos.z), 1, 'star');
      }
    }
    // Bonded affection heart pulse!
    if (p.bond >= 3 && Math.random() < 0.012) {
      fx.spawnBurst(new THREE.Vector3(p.pos.x, p.pos.y + 1.1, p.pos.z), 1, 'heart');
    }

    // Secondary limb animations!
    const limbWig = Math.sin(time * 5.2 + p.phase);
    p.rig.ears.forEach((e, idx) => { e.rotation.x = limbWig * 0.16 * (idx === 0 ? 1 : -1); });
    p.rig.wings.forEach((w, idx) => { w.rotation.z = (idx === 0 ? -1 : 1) * (0.35 + limbWig * 0.35); });
    p.rig.gills.forEach((g, idx) => { g.rotation.y = Math.sin(time * 7 + idx + p.phase) * 0.25; });
    p.rig.tentacles.forEach((t, idx) => { t.rotation.x = Math.sin(time * 5.5 + idx * 0.9 + p.phase) * 0.32; });
    if (p.rig.tail) p.rig.tail.rotation.y = Math.sin(time * 6.5 + p.phase) * 0.35;

    // Dizzy ring spin!
    p.rig.dizzyRing.visible = p.dizzyTimer > 0;
    if (p.dizzyTimer > 0) p.rig.dizzyRing.rotation.y += 0.14;

    setPetMood3D(p.rig, p.mood, p.blinkTimer < 8, p.species === 'duck');
  }

  // Update Cute 3D "Peek-a-Boo!" Camera Jump-Scare!
  if (peekState.active && peekState.rig) {
    peekState.timer-=dt*60;
    const targetProg = peekState.timer < 32 ? 0 : 1;
    peekState.progress += (targetProg - peekState.progress) * 0.22;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const front = camera.position.clone().add(camDir.multiplyScalar(4.4));
    const offset = new THREE.Vector3(0, -1.65 + peekState.progress * 1.4, 0);
    peekState.rig.root.position.copy(front).add(offset);
    peekState.rig.root.lookAt(camera.position);
    peekState.rig.root.rotation.z += Math.sin(time * 6) * 0.08;
    if (peekState.timer <= 0) {
      scene.remove(peekState.rig.root);
      peekState.rig = null;
      peekState.active = false;
      peekState.cooldown = 2100 + Math.floor(Math.random() * 1200);
    }
  } else {
    if(!reduced.matches && !grabbedPet && !dancing && !holding) peekState.cooldown-=dt*60;
    if (!reduced.matches && !grabbedPet && !dancing && !holding && peekState.cooldown <= 0) {
      startPeekaboo3D();
    }
  }

  fx.update(time, liveBeat.beatPulse);
  renderer.render(scene, camera);
  requestAnimationFrame(update);
}

applyTheme3D(themeIdx);
update();
