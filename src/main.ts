import './style.css';
import { CalmAudio, type BeatState } from './audio';

interface RGB {
  0: number;
  1: number;
  2: number;
}

interface HeliumTheme {
  bgTop: RGB;
  bgMid: RGB;
  bgBottom: RGB;
  sunGlow: RGB;
  cloudFill: RGB;
  cloudShadow: RGB;
  outline: string;
  iris: string;
  blobColors: RGB[];
  petColors: { body: string; shade: string; accent: string }[];
  isDark: boolean;
}

const THEMES: HeliumTheme[] = [
  {
    // Cotton-Candy Helium Sky (Default — luminous, dreamy, joyful)
    bgTop: [255, 232, 246],
    bgMid: [236, 226, 255],
    bgBottom: [214, 243, 255],
    sunGlow: [255, 248, 220],
    cloudFill: [255, 252, 255],
    cloudShadow: [217, 204, 245],
    outline: '#5d3e66',
    iris: '#4a2b57',
    blobColors: [
      [255, 179, 218],
      [189, 178, 255],
      [148, 229, 255],
      [255, 223, 158]
    ],
    petColors: [
      { body: '#ffbfd9', shade: '#f38db8', accent: '#fff0f6' }, // Strawberry milk
      { body: '#d5c7ff', shade: '#aa94f2', accent: '#f3efff' }, // Taro lavender
      { body: '#b8f0ff', shade: '#7dd4f0', accent: '#ebfbff' }, // Ramune soda
      { body: '#fff0a8', shade: '#f2cf66', accent: '#fffbe0' }, // Yuzu custard
      { body: '#c4f5d6', shade: '#80dca6', accent: '#eefdf4' }, // Melon cream
      { body: '#ffd2b3', shade: '#f5a170', accent: '#fff2e8' }, // Peach mochi
      { body: '#fff7fb', shade: '#e8d7eb', accent: '#ffffff' }  // Marshmallow
    ],
    isDark: false
  },
  {
    // Peach Milk Soda (Warm creamy sunset pastel)
    bgTop: [255, 238, 219],
    bgMid: [255, 220, 232],
    bgBottom: [231, 222, 255],
    sunGlow: [255, 244, 198],
    cloudFill: [255, 251, 246],
    cloudShadow: [242, 203, 215],
    outline: '#694140',
    iris: '#522c2e',
    blobColors: [
      [255, 190, 148],
      [255, 173, 206],
      [255, 232, 153],
      [208, 182, 255]
    ],
    petColors: [
      { body: '#ffccb0', shade: '#f29a6d', accent: '#fff1e8' },
      { body: '#ffbed4', shade: '#f089ac', accent: '#fff0f5' },
      { body: '#ffeba3', shade: '#efc85d', accent: '#fffbe0' },
      { body: '#dec8ff', shade: '#b390f0', accent: '#f6efff' },
      { body: '#c2efff', shade: '#84d0f0', accent: '#eefbff' },
      { body: '#ffd9c2', shade: '#efa984', accent: '#fff4ed' },
      { body: '#fff7f0', shade: '#ebd7cc', accent: '#ffffff' }
    ],
    isDark: false
  },
  {
    // Matcha Cream Float (Soothing spa mint pastel)
    bgTop: [224, 252, 239],
    bgMid: [219, 246, 252],
    bgBottom: [240, 252, 224],
    sunGlow: [255, 253, 224],
    cloudFill: [250, 255, 252],
    cloudShadow: [188, 232, 220],
    outline: '#355952',
    iris: '#23423d',
    blobColors: [
      [148, 237, 201],
      [145, 227, 247],
      [212, 242, 165],
      [255, 199, 222]
    ],
    petColors: [
      { body: '#bdf2d2', shade: '#79d6a3', accent: '#edfcf2' },
      { body: '#b8edff', shade: '#73cee8', accent: '#ebfbff' },
      { body: '#fff0b3', shade: '#edd068', accent: '#fffbe6' },
      { body: '#ffc7de', shade: '#ef91b9', accent: '#fff0f6' },
      { body: '#d8caff', shade: '#aa93ed', accent: '#f5f0ff' },
      { body: '#d7f2a7', shade: '#a6d663', accent: '#f5fce6' },
      { body: '#f7fff9', shade: '#cfe6da', accent: '#ffffff' }
    ],
    isDark: false
  },
  {
    // Starlight Pillow (Cozy dreamy twilight pastel)
    bgTop: [39, 32, 74],
    bgMid: [58, 44, 96],
    bgBottom: [40, 62, 102],
    sunGlow: [190, 170, 255],
    cloudFill: [98, 82, 145],
    cloudShadow: [58, 46, 98],
    outline: '#382247',
    iris: '#2d1a3d',
    blobColors: [
      [244, 143, 195],
      [168, 145, 255],
      [115, 212, 252],
      [255, 206, 130]
    ],
    petColors: [
      { body: '#ffc4df', shade: '#e88fb8', accent: '#fff2f8' },
      { body: '#d8cbff', shade: '#a792eb', accent: '#f5f1ff' },
      { body: '#b8efff', shade: '#7bc9eb', accent: '#ebfbff' },
      { body: '#ffeba3', shade: '#e8c45f', accent: '#fffbe3' },
      { body: '#baf2d2', shade: '#7bd1a2', accent: '#ebfcf2' },
      { body: '#ffd2b3', shade: '#e89d6d', accent: '#fff2e8' },
      { body: '#faf3ff', shade: '#d4c3e3', accent: '#ffffff' }
    ],
    isDark: true
  }
];

type PetSpecies = 'bunny' | 'kitty' | 'bear' | 'axolotl' | 'octo' | 'duck' | 'sheep';
type PetMood = 'chill' | 'happy' | 'boop' | 'sleepy' | 'playful' | 'chomp';
type Accessory = 'none' | 'bow' | 'sprout' | 'star' | 'flower';
type TreatKind = 'strawberry' | 'macaron' | 'star_cookie' | 'heart_gummy' | 'peach';

interface BgCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  layer: number; // 0 far, 1 near
  phase: number;
}

interface BgHeliumSphere {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  speed: number;
  colorIdx: number;
  wobble: number;
  wobbleVel: number;
}

interface SoapBubble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  hueShift: number;
  life: number;
  popping: number; // 0 normal, >0 pop animation
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  rotSpeed: number;
  phase: number;
  color: string;
}

interface JellyPet {
  id: number;
  species: PetSpecies;
  accessory: Accessory;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  colorIdx: number;
  squish: number;
  squishVel: number;
  tilt: number;
  tiltVel: number;
  bobPhase: number;
  earPhase: number;
  mood: PetMood;
  moodTimer: number;
  blush: number; // 0..1 extra blush
  blinkTimer: number;
  playTargetId: number | null;
  playTimer: number;
  napTimer: number;
  bubbleTimer: number;
  facing: number;
  riderId: number | null; // pet riding on my head
  ridingId: number | null; // pet whose head I am riding
  rideTimer: number;
  dragged: boolean;
  lastPetTime: number;
  act: 'none' | 'sneeze' | 'dance' | 'tumble' | 'dizzy';
  actTimer: number;
  actCooldown: number;
  spinAngle: number;
  surpriseTimer: number;
  strokePhase: number;
  playMode: 'wander' | 'tag' | 'bubble_play' | 'circle';
  circleAngle: number;
  circleX: number;
  circleY: number;
  targetBubbleId: number | null;
  chewTimer: number;
  tagCooldown: number;
  hitstop: number;
  hopHeight: number;
}

interface CartoonTreat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: TreatKind;
  phase: number;
  rot: number;
  eaten: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  rainbow?: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  kind: 'heart' | 'star' | 'note' | 'puff' | 'drop' | 'sparkle';
  color: string;
}

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const audio = new CalmAudio();

let W = Math.max(window.innerWidth, document.documentElement.clientWidth || 0);
let H = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
let dpr = Math.min(2, window.devicePixelRatio || 1);

let themeIdx = 0;
let prevThemeIdx = 0;
let themeBlend = 1; // 0..1 smooth crossfade
let lastTapTime = 0;
let tapStreak = 0;
let nextPetId = 1;
let nextBubbleId = 1;
let time = 0;
let liveBeat: BeatState = {
  playing: false,
  beatPulse: 0,
  halfPulse: 0,
  barBeat: 0,
  chordIdx: 0,
  hype: 0,
  bpm: 98
};

interface WindNode {
  x: number;
  y: number;
  life: number;
  hue: number;
}
const windTrail: WindNode[] = [];

interface ImpactBurst {
  x: number;
  y: number;
  r: number;
  life: number;
  color: string;
}
const impactBursts: ImpactBurst[] = [];

// ============================================================
// CARTOON EPISODE EVENTS (zero text, pure living cartoon magic!)
// ============================================================
type EventKind = 'none' | 'peekaboo' | 'trampoline' | 'conga' | 'bubble_ride';
let activeEvent: EventKind = 'none';
let nextEventTimer = 180; // first surprise arrives quickly (~3s!)
let eventCursor = 0;

interface GlassSmudge {
  x: number;
  y: number;
  r: number;
  life: number;
}
const smudges: GlassSmudge[] = [];

// 1. Cute "Peek-a-Boo!" Giant Close-Up Jump-Scare
const screenPeek = {
  active: false,
  side: 'bottom' as 'bottom' | 'left' | 'right',
  species: 'kitty' as PetSpecies,
  colorIdx: 0,
  progress: 0, // 0..1 slide-in animation
  timer: 0,
  phase: 'in' as 'peek' | 'boop' | 'out',
  x: 0,
  y: 0,
  r: 120,
  boopSquish: 0,
  boopSquishVel: 0,
  smudged: false,
  boopedByUser: false
};

// 2. Giant Wobbly Jelly Pudding Trampoline Dome
const jellyDome = {
  active: false,
  x: 0,
  y: 0,
  rx: 130,
  ry: 68,
  timer: 0,
  rise: 0, // 0..1 rising from bottom
  wobble: 0,
  wobbleVel: 0,
  hue: 325
};

// 3. Synchronized Dancing Conga Train
const conga = {
  active: false,
  ids: [] as number[],
  timer: 0,
  phase: 0,
  dir: 1
};

// 4. Giant Soap Bubble Ride carrying a waving pet inside!
const bubbleRide = {
  active: false,
  petId: null as number | null,
  x: 0,
  y: 0,
  r: 72,
  vx: 0,
  vy: 0,
  phase: 0,
  timer: 0
};

const pointer = {
  x: W * 0.5,
  y: H * 0.5,
  px: W * 0.5,
  py: H * 0.5,
  vx: 0,
  vy: 0,
  active: false,
  down: false,
  downTime: 0,
  holdOrb: 0,
  grabbedPetId: null as number | null,
  lastMove: 0
};

function resize() {
  const rect = canvas.getBoundingClientRect();
  W = Math.max(window.innerWidth, rect.width || 0);
  H = Math.max(window.innerHeight, rect.height || 0);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
window.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
resize();

// Helpers
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerpRGB = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(lerp(a[0], b[0], t)),
  Math.round(lerp(a[1], b[1], t)),
  Math.round(lerp(a[2], b[2], t))
];
const rgba = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function currentTheme(): HeliumTheme {
  return THEMES[themeIdx];
}

function updateThemeMeta() {
  const t = currentTheme();
  const c = rgba(t.bgTop, 1);
  document.body.style.background = c;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const hex = '#' + [t.bgTop[0], t.bgTop[1], t.bgTop[2]].map(v => v.toString(16).padStart(2, '0')).join('');
    meta.setAttribute('content', hex);
  }
}

function cycleTheme() {
  prevThemeIdx = themeIdx;
  themeIdx = (themeIdx + 1) % THEMES.length;
  themeBlend = 0;
  updateThemeMeta();
  audio.playBloomChord();
}

// World entities
const isMobile = () => W < 540;

const clouds: BgCloud[] = Array.from({ length: 8 }, (_, i) => ({
  x: (i / 8) * W * 1.3 - W * 0.15,
  y: H * (0.1 + Math.random() * 0.8),
  scale: 0.75 + Math.random() * 0.75,
  speed: 0.12 + Math.random() * 0.16,
  layer: i % 2,
  phase: Math.random() * Math.PI * 2
}));

const heliumSpheres: BgHeliumSphere[] = Array.from({ length: 6 }, (_, i) => {
  const cols = 3;
  const col = i % cols;
  const row = Math.floor(i / cols);
  return {
    x: W * (0.17 + col * 0.33 + (Math.random() - 0.5) * 0.12),
    y: H * (0.24 + row * 0.5 + (Math.random() - 0.5) * 0.14),
    vx: (Math.random() - 0.5) * 0.15,
    vy: -0.04 + (Math.random() - 0.5) * 0.1,
    r: Math.min(W, H) * (0.12 + Math.random() * 0.075),
    phase: Math.random() * Math.PI * 2,
    speed: 0.008 + Math.random() * 0.005,
    colorIdx: i % 4,
    wobble: 0,
    wobbleVel: 0
  };
});

const PETAL_COLORS = ['#ffd1e6', '#ffe4b8', '#e5d4ff', '#c9f2ff', '#ffffff'];
const petals: Petal[] = Array.from({ length: 22 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.3) * 0.35,
  vy: 0.22 + Math.random() * 0.35,
  size: 4 + Math.random() * 5,
  rot: Math.random() * Math.PI * 2,
  rotSpeed: (Math.random() - 0.5) * 0.025,
  phase: Math.random() * Math.PI * 2,
  color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
}));

const bubbles: SoapBubble[] = [];
const treats: CartoonTreat[] = [];
const ripples: Ripple[] = [];
const sparks: Spark[] = [];

function spawnBubble(x?: number, y?: number, r?: number, vx?: number, vy?: number) {
  if (bubbles.length > 28) return;
  bubbles.push({
    id: nextBubbleId++,
    x: x ?? Math.random() * W,
    y: y ?? H + 30 + Math.random() * 40,
    vx: vx ?? (Math.random() - 0.5) * 0.45,
    vy: vy ?? -(0.45 + Math.random() * 0.6),
    r: r ?? (11 + Math.random() * 19),
    phase: Math.random() * Math.PI * 2,
    hueShift: Math.random() * 360,
    life: 1,
    popping: 0
  });
}

for (let i = 0; i < 12; i++) {
  spawnBubble(Math.random() * W, Math.random() * H);
}

const SPECIES: PetSpecies[] = ['bunny', 'kitty', 'bear', 'axolotl', 'octo', 'duck', 'sheep'];
const ACCESSORIES: Accessory[] = ['none', 'none', 'bow', 'sprout', 'star', 'flower'];
const TREAT_KINDS: TreatKind[] = ['strawberry', 'macaron', 'star_cookie', 'heart_gummy', 'peach'];

function createPet(x: number, y: number, species?: PetSpecies, colorIdx?: number, r?: number): JellyPet {
  const chosen = species ?? SPECIES[Math.floor(Math.random() * SPECIES.length)];
  const baseR = isMobile() ? 27 + Math.random() * 9 : 34 + Math.random() * 12;
  let defaultColor = Math.floor(Math.random() * 7);
  if (colorIdx !== undefined) {
    defaultColor = colorIdx;
  } else if (chosen === 'sheep') {
    defaultColor = 6; // marshmallow cream
  } else if (chosen === 'duck') {
    defaultColor = 3; // yuzu yellow
  } else if (chosen === 'bear') {
    defaultColor = 5; // warm pudding peach/custard
  } else if (chosen === 'axolotl') {
    defaultColor = 0; // strawberry pink
  }

  // Bear already has a cherry; octo has a crown; sheep sometimes gets star clip
  let accessory: Accessory = ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)];
  if (chosen === 'bear' || chosen === 'octo') accessory = 'none';
  if (chosen === 'bunny' && Math.random() < 0.65) accessory = Math.random() < 0.5 ? 'bow' : 'sprout';
  if (chosen === 'sheep' && Math.random() < 0.6) accessory = 'star';

  return {
    id: nextPetId++,
    species: chosen,
    accessory,
    x,
    y,
    vx: (Math.random() - 0.5) * 0.9,
    vy: (Math.random() - 0.5) * 0.7,
    r: r ?? baseR,
    colorIdx: defaultColor,
    squish: 0,
    squishVel: -0.22,
    tilt: 0,
    tiltVel: 0,
    bobPhase: Math.random() * Math.PI * 2,
    earPhase: Math.random() * Math.PI * 2,
    mood: 'chill',
    moodTimer: 0,
    blush: 0,
    blinkTimer: 60 + Math.floor(Math.random() * 160),
    playTargetId: null,
    playTimer: 110 + Math.floor(Math.random() * 200),
    napTimer: 480 + Math.floor(Math.random() * 780),
    bubbleTimer: 220 + Math.floor(Math.random() * 420),
    facing: Math.random() < 0.5 ? -1 : 1,
    riderId: null,
    ridingId: null,
    rideTimer: 0,
    dragged: false,
    lastPetTime: 0,
    act: 'none',
    actTimer: 0,
    actCooldown: 120 + Math.floor(Math.random() * 240),
    spinAngle: 0,
    surpriseTimer: 0,
    strokePhase: Math.random() * Math.PI * 2,
    playMode: 'wander',
    circleAngle: Math.random() * Math.PI * 2,
    circleX: x,
    circleY: y,
    targetBubbleId: null,
    chewTimer: 0,
    tagCooldown: 0,
    hitstop: 0,
    hopHeight: 0
  };
}

const initialCount = isMobile() ? 8 : 11;
const pets: JellyPet[] = Array.from({ length: initialCount }, (_, i) => {
  const sp = SPECIES[i % SPECIES.length];
  const cols = isMobile() ? 2 : 4;
  const rows = Math.ceil(initialCount / cols);
  const col = i % cols;
  const row = Math.floor(i / cols);
  const px = W * (0.16 + (col + 0.5) / cols * 0.68) + (Math.random() - 0.5) * W * 0.08;
  const py = H * (0.16 + (row + 0.5) / rows * 0.68) + (Math.random() - 0.5) * H * 0.08;
  return createPet(px, py, sp);
});

function spawnSpark(
  x: number,
  y: number,
  kind: Spark['kind'],
  color: string,
  vx?: number,
  vy?: number,
  size?: number
) {
  if (sparks.length > 140) return;
  const life = kind === 'puff' ? 0.85 : kind === 'sparkle' ? 0.9 : 1.15;
  sparks.push({
    x,
    y,
    vx: vx ?? (Math.random() - 0.5) * 1.4,
    vy: vy ?? -(0.7 + Math.random() * 1.1),
    life,
    maxLife: life,
    size: size ?? (kind === 'heart' ? 7 + Math.random() * 4 : kind === 'puff' ? 7 + Math.random() * 6 : 6 + Math.random() * 4),
    rot: (Math.random() - 0.5) * 0.8,
    kind,
    color
  });
}

function spawnHeartBurst(x: number, y: number, count = 4) {
  const colors = ['#ff7eb6', '#ffb3d6', '#ffd166', '#c5a3ff', '#7bdff2'];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    spawnSpark(
      x + (Math.random() - 0.5) * 14,
      y - 10 + (Math.random() - 0.5) * 10,
      i % 2 === 0 ? 'heart' : 'sparkle',
      colors[i % colors.length],
      Math.cos(a) * (0.8 + Math.random() * 0.9),
      Math.sin(a) * 0.8 - 1.0,
      7 + Math.random() * 4
    );
  }
}

function spawnTreat(x: number, y: number) {
  if (treats.length >= 12) {
    treats.shift();
  }
  const kind = TREAT_KINDS[Math.floor(Math.random() * TREAT_KINDS.length)];
  treats.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 0.6,
    vy: -1.1,
    r: isMobile() ? 13 : 16,
    kind,
    phase: Math.random() * Math.PI * 2,
    rot: (Math.random() - 0.5) * 0.35,
    eaten: false
  });
  for (let i = 0; i < 4; i++) {
    spawnSpark(x, y, 'sparkle', i % 2 === 0 ? '#ffffff' : '#ffe08a', (Math.random() - 0.5) * 2, -0.5 - Math.random() * 1.3, 5 + Math.random() * 3);
  }
}

function popBubble(b: SoapBubble) {
  if (b.popping > 0) return;
  b.popping = 0.01;
  audio.playPop(0.9 + (24 - clamp(b.r, 10, 26)) * 0.025);
  ripples.push({ x: b.x, y: b.y, r: b.r * 0.7, maxR: b.r * 2.4, alpha: 0.75, rainbow: true });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.3;
    spawnSpark(
      b.x + Math.cos(a) * b.r * 0.7,
      b.y + Math.sin(a) * b.r * 0.7,
      i % 2 === 0 ? 'drop' : 'sparkle',
      i % 2 === 0 ? '#ffffff' : `hsl(${(b.hueShift + i * 50) % 360}, 95%, 80%)`,
      Math.cos(a) * 1.7,
      Math.sin(a) * 1.7 - 0.4,
      3.5 + Math.random() * 3
    );
  }
}

function tryFullscreen() {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  if (document.fullscreenElement) return;
  try {
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

function triggerHeliumFiesta(x: number, y: number) {
  ripples.push({ x, y, r: 10, maxR: Math.max(W, H) * 0.6, alpha: 0.85, rainbow: true });
  ripples.push({ x, y, r: 2, maxR: Math.max(W, H) * 0.42, alpha: 0.6, rainbow: false });
  impactBursts.push({ x, y, r: 52, life: 1, color: '#ff85b8' });
  audio.playBloomChord();

  // Synchronized joyful groove-drop dance wave for all pets!
  for (const p of pets) {
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    p.vx += (dx / d) * 1.9;
    p.vy += (dy / d) * 1.5 - 1.2;
    p.squishVel = -0.32;
    p.hopHeight = 15;
    p.act = 'dance';
    p.actTimer = 140;
    p.mood = 'happy';
    p.moodTimer = 180;
    p.blush = 1;
    spawnSpark(p.x, p.y - p.r * 0.7, Math.random() < 0.5 ? 'heart' : 'note', '#ff85b8', (Math.random() - 0.5) * 0.9, -1.6, 9);
  }
  for (const sp of heliumSpheres) {
    sp.wobbleVel += 0.35;
  }
  // Pop nearby bubbles delightfully
  for (const b of bubbles) {
    if (Math.hypot(b.x - x, b.y - y) < Math.min(W, H) * 0.38) {
      popBubble(b);
    }
  }
  // Spawn fresh bubbles & 2 cute treats
  for (let i = 0; i < 6; i++) {
    spawnBubble(x + (Math.random() - 0.5) * 140, y + (Math.random() - 0.5) * 90);
  }
  spawnTreat(x - 32, y - 20);
  spawnTreat(x + 32, y - 30);
}

// Interaction listeners
function findPetAt(x: number, y: number, pad = 12): JellyPet | null {
  for (let i = pets.length - 1; i >= 0; i--) {
    const p = pets[i];
    if (Math.hypot(x - p.x, y - p.y) < p.r + pad) return p;
  }
  return null;
}

function handlePointerDown(x: number, y: number) {
  audio.unlock();
  tryFullscreen();

  const now = performance.now();
  if (now - lastTapTime < 340) {
    tapStreak++;
  } else {
    tapStreak = 1;
  }
  lastTapTime = now;

  pointer.x = pointer.px = x;
  pointer.y = pointer.py = y;
  pointer.down = true;
  pointer.active = true;
  pointer.downTime = now;
  pointer.lastMove = now;

  if (tapStreak === 3) {
    cycleTheme();
    triggerHeliumFiesta(x, y);
    tapStreak = 0;
    return;
  }
  if (tapStreak === 2) {
    triggerHeliumFiesta(x, y);
    return;
  }

  // 1. Direct tap on the giant Peek-a-Boo jump-scare face: boop its nose back!
  if (screenPeek.active && Math.hypot(x - screenPeek.x, y - screenPeek.y) < screenPeek.r * 1.15) {
    screenPeek.boopSquishVel = -0.35;
    screenPeek.boopedByUser = true;
    smudges.push({ x, y, r: 22, life: 1 });
    impactBursts.push({ x, y, r: 42, life: 1, color: '#ff85b8' });
    spawnHeartBurst(x, y - 20, 7);
    audio.playGiggle();
    return;
  }

  // 2. Direct tap on the Giant Jelly Trampoline Dome: wild wobble + launch pets!
  if (jellyDome.active && Math.hypot((x - jellyDome.x) / jellyDome.rx, (y - jellyDome.y) / jellyDome.ry) < 1.15) {
    jellyDome.wobbleVel += 0.45;
    impactBursts.push({ x, y: jellyDome.y - jellyDome.ry * 0.4, r: 44, life: 1, color: '#ffd166' });
    audio.playBoing();
    for (const p of pets) {
      if (Math.hypot(p.x - jellyDome.x, p.y - jellyDome.y) < jellyDome.rx * 1.7) {
        p.vy = -4.2 - Math.random() * 1.2;
        p.vx += (p.x - jellyDome.x) * 0.025;
        p.act = 'tumble';
        p.actTimer = 64;
        p.surpriseTimer = 30;
        p.squishVel = -0.28;
        spawnHeartBurst(p.x, p.y - p.r * 0.6, 3);
      }
    }
    return;
  }

  // 3. Direct tap on the Giant Bubble Ride: POP into confetti & giggles!
  if (bubbleRide.active && Math.hypot(x - bubbleRide.x, y - bubbleRide.y) < bubbleRide.r + 16) {
    popGiantRideBubble();
    return;
  }

  // Check soap bubble pop first (if tiny & directly hit)
  for (const b of bubbles) {
    if (b.popping === 0 && Math.hypot(x - b.x, y - b.y) < b.r + 10) {
      popBubble(b);
      return;
    }
  }

  // Check pet grab / boop
  const hitPet = findPetAt(x, y, 14);
  if (hitPet) {
    pointer.grabbedPetId = hitPet.id;
    hitPet.dragged = true;
    hitPet.squishVel = -0.35;
    hitPet.mood = 'boop';
    hitPet.moodTimer = 95;
    hitPet.surpriseTimer = 32;
    hitPet.hitstop = 3;
    hitPet.blush = 1;
    // Dismount piggyback gently
    if (hitPet.ridingId !== null) {
      const host = pets.find(pp => pp.id === hitPet.ridingId);
      if (host) host.riderId = null;
      hitPet.ridingId = null;
    }
    impactBursts.push({ x: hitPet.x, y: hitPet.y, r: hitPet.r * 0.9, life: 1, color: '#ff85b8' });
    spawnHeartBurst(hitPet.x, hitPet.y - hitPet.r * 0.5, 4);
    audio.playBloop(0.95 + (1 - clamp(hitPet.r / 50, 0, 1)) * 0.35);
    return;
  }

  // Empty tap: juicy musical chime + comic impact ring + note + cute snack + bubble!
  ripples.push({ x, y, r: 6, maxR: 120, alpha: 0.72, rainbow: true });
  impactBursts.push({ x, y, r: 22, life: 1, color: `hsl(${(time * 90) % 360}, 95%, 78%)` });
  spawnSpark(x, y - 6, 'note', `hsl(${(time * 120 + 280) % 360}, 88%, 72%)`, (Math.random() - 0.5) * 0.9, -1.5, 9);
  spawnTreat(x, y);
  spawnBubble(x + (Math.random() - 0.5) * 40, y + 10, 13 + Math.random() * 10);
  audio.playChime(y / H);

  // Nearby pets hear the musical note and perk up toward the tap!
  for (const p of pets) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < Math.min(W, H) * 0.42 && p.mood !== 'sleepy' && p.act === 'none') {
      p.surpriseTimer = 18;
      p.squishVel = -0.22;
      const nx = (x - p.x) / (d || 1);
      const ny = (y - p.y) / (d || 1);
      p.vx += nx * 1.1;
      p.vy += ny * 1.1;
    }
  }

  for (const sp of heliumSpheres) {
    const d = Math.hypot(sp.x - x, sp.y - y);
    if (d < sp.r * 1.8) {
      sp.wobbleVel += 0.28;
    }
  }

  // Rarely surprise-spawn a cute baby pet (cap at 14)
  if (pets.length < (isMobile() ? 10 : 14) && Math.random() < 0.14) {
    const baby = createPet(x, y, undefined, undefined, isMobile() ? 22 : 26);
    baby.mood = 'happy';
    baby.moodTimer = 180;
    baby.squishVel = -0.35;
    pets.push(baby);
    spawnHeartBurst(x, y, 6);
  }
}

function handlePointerMove(x: number, y: number) {
  pointer.px = pointer.x;
  pointer.py = pointer.y;
  pointer.x = x;
  pointer.y = y;
  pointer.vx = x - pointer.px;
  pointer.vy = y - pointer.py;
  pointer.active = true;
  pointer.lastMove = performance.now();

  if (pointer.grabbedPetId !== null) {
    const p = pets.find(pp => pp.id === pointer.grabbedPetId);
    if (p) {
      p.x = lerp(p.x, x, 0.55);
      p.y = lerp(p.y, y, 0.55);
      p.vx = pointer.vx * 0.45;
      p.vy = pointer.vy * 0.45;
      p.tiltVel += clamp(pointer.vx * 0.015, -0.25, 0.25);
      p.mood = 'happy';
      p.moodTimer = 60;
      if (Math.random() < 0.22) {
        spawnSpark(p.x + (Math.random() - 0.5) * p.r, p.y + (Math.random() - 0.5) * p.r * 0.5, 'sparkle', '#ffffff', -pointer.vx * 0.1, -0.6, 5);
      }
      return;
    }
  }

  // Paint silky pastel wind-current ribbon that physically swirls the whole world!
  const now = performance.now();
  const speed = Math.hypot(pointer.vx, pointer.vy);
  if (speed > 2.2 && (pointer.down || speed > 5.5)) {
    windTrail.push({ x, y, life: 1, hue: (time * 130 + windTrail.length * 8) % 360 });
    if (windTrail.length > 26) windTrail.shift();

    // Physically push nearby bubbles & petals along the wind current!
    for (const b of bubbles) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < 105) {
        const f = (1 - d / 105) * 0.14;
        b.vx += pointer.vx * f;
        b.vy += pointer.vy * f;
      }
    }
    for (const pt of petals) {
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < 110) {
        const f = (1 - d / 110) * 0.08;
        pt.vx += pointer.vx * f;
        pt.vy += pointer.vy * f;
      }
    }
    for (const sp of heliumSpheres) {
      const d = Math.hypot(sp.x - x, sp.y - y);
      if (d < sp.r * 1.4) {
        sp.wobbleVel += clamp(speed * 0.008, 0, 0.08);
      }
    }
  }

  // Head-pat pets or swirl them playfully while swiping past!
  if (speed > 1.2) {
    for (const p of pets) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < p.r + 16 && now - p.lastPetTime > 240) {
        p.lastPetTime = now;
        p.mood = 'happy';
        p.moodTimer = 110;
        p.blush = 1;
        p.squishVel = -0.22;
        p.vx += pointer.vx * 0.14;
        p.vy += pointer.vy * 0.14;
        spawnSpark(p.x + (Math.random() - 0.5) * 14, p.y - p.r * 0.7, 'heart', '#ff85b8', (Math.random() - 0.5) * 0.8, -1.2, 7.5);
        if (Math.random() < 0.55) audio.playChime(p.y / H);
      } else if (d < p.r * 2.8 && speed > 4) {
        // Gentle wake current from nearby swipe!
        p.vx += pointer.vx * 0.025;
        p.vy += pointer.vy * 0.025;
      }
    }
    // Pop bubbles swiped through quickly
    for (const b of bubbles) {
      if (b.popping === 0 && Math.hypot(x - b.x, y - b.y) < b.r + 8 && speed > 7.5) {
        popBubble(b);
      }
    }
  }
}

function handlePointerUp() {
  if (pointer.grabbedPetId !== null) {
    const p = pets.find(pp => pp.id === pointer.grabbedPetId);
    if (p) {
      p.dragged = false;
      p.vx = clamp(p.vx, -4.5, 4.5);
      p.vy = clamp(p.vy, -4.5, 4.5);
      p.squishVel = 0.28;
      if (Math.hypot(p.vx, p.vy) > 1.8) {
        p.act = 'tumble';
        p.actTimer = 75;
        p.surpriseTimer = 42;
        p.mood = 'boop';
        p.moodTimer = 75;
        audio.playGiggle();
      } else {
        p.mood = 'happy';
        p.moodTimer = 110;
      }
    }
    pointer.grabbedPetId = null;
  }
  pointer.down = false;
}

canvas.addEventListener('pointerdown', (e) => {
  handlePointerDown(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  handlePointerMove(e.clientX, e.clientY);
});
window.addEventListener('pointerup', handlePointerUp);
window.addEventListener('pointercancel', handlePointerUp);

// ============================================================
// DRAWING HELPERS — Real Illustrated Cute Cartoon Craft
// ============================================================

function drawRoundedRectPath(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawHeartPath(x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size * 1.15, y - size * 0.45, x - size * 0.7, y - size * 1.25, x, y - size * 0.52);
  ctx.bezierCurveTo(x + size * 0.7, y - size * 1.25, x + size * 1.15, y - size * 0.45, x, y + size * 0.35);
  ctx.closePath();
}

function drawStarPath(x: number, y: number, points: number, outerR: number, innerR: number, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBlush(x: number, y: number, r: number, strength: number) {
  const alpha = clamp(0.42 + strength * 0.38, 0.35, 0.82);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255, 118, 162, ${alpha})`);
  g.addColorStop(1, 'rgba(255, 118, 162, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute tiny anime blush ticks ///
  ctx.save();
  ctx.strokeStyle = `rgba(255, 98, 148, ${alpha * 0.7})`;
  ctx.lineWidth = Math.max(1.2, r * 0.16);
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const tx = x + i * r * 0.38;
    ctx.beginPath();
    ctx.moveTo(tx - r * 0.1, y + r * 0.22);
    ctx.lineTo(tx + r * 0.12, y - r * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlossHighlight(x: number, y: number, rx: number, ry: number, rot = -0.45, alpha = 0.72) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCartoonEyes(
  mood: PetMood,
  blinkProgress: number, // 0 open, 1 closed
  sep: number,
  y: number,
  eyeR: number,
  outline: string,
  iris: string
) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  [-1, 1].forEach((side) => {
    const ex = side * sep;

    if (mood === 'sleepy' || blinkProgress > 0.55) {
      // Peaceful curved lash arc
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(2, eyeR * 0.36);
      ctx.beginPath();
      ctx.arc(ex, y + eyeR * 0.08, eyeR * 0.9, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
      // Tiny outer lash flick
      ctx.lineWidth = Math.max(1.5, eyeR * 0.22);
      ctx.beginPath();
      ctx.moveTo(ex + side * eyeR * 0.72, y + eyeR * 0.62);
      ctx.lineTo(ex + side * eyeR * 1.04, y + eyeR * 0.44);
      ctx.stroke();
      return;
    }

    if (mood === 'happy' || mood === 'playful') {
      // Joyful upturned curved squint ∩ ∩
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(2.2, eyeR * 0.42);
      ctx.beginPath();
      ctx.arc(ex, y + eyeR * 0.45, eyeR * 0.95, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      return;
    }

    if (mood === 'boop') {
      // Wide starry surprised eyes!
      const er = eyeR * 1.18;
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(ex, y, er, er * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(1.4, eyeR * 0.2);
      ctx.stroke();
      // Sparkling star pupil
      ctx.fillStyle = '#ffffff';
      drawStarPath(ex - er * 0.12, y - er * 0.2, 4, er * 0.62, er * 0.22, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + er * 0.36, y + er * 0.34, er * 0.2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Default / chomp: Big ultra-cute glossy kawaii anime eyes!
    const hScale = mood === 'chomp' ? 1.12 : 1.16 * (1 - blinkProgress * 0.85);
    const rx = eyeR * 0.96;
    const ry = eyeR * hScale;

    // Dark iris base
    const eg = ctx.createLinearGradient(ex, y - ry, ex, y + ry);
    eg.addColorStop(0, '#2c1733');
    eg.addColorStop(0.65, iris);
    eg.addColorStop(1, '#9d6bbf');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(ex, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower soft crescent bounce light
    ctx.fillStyle = 'rgba(235, 198, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(ex, y + ry * 0.48, rx * 0.62, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big crisp upper-left white catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex - rx * 0.28, y - ry * 0.32, rx * 0.4, ry * 0.38, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Tiny lower-right sparkle dot
    ctx.beginPath();
    ctx.arc(ex + rx * 0.32, y + ry * 0.26, rx * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Soft tiny curved eyebrow floating happily
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.3, eyeR * 0.2);
    ctx.beginPath();
    ctx.arc(ex, y - ry * 0.82, eyeR * 0.52, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  });
}

function drawCuteMouth(mood: PetMood, x: number, y: number, r: number, outline: string, withNose = true) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.068);

  if (mood === 'boop') {
    // Little surprised "o"
    ctx.fillStyle = '#ff94b8';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.04, r * 0.09, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (mood === 'chomp') {
    // Wide joyful open eating mouth with cute pink tongue!
    ctx.fillStyle = '#82324c';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.17, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff85ab';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.12, r * 0.095, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (withNose) {
    // Tiny adorable oval button/heart nose
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.06, r * 0.075, r * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (mood === 'sleepy') {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.03, r * 0.065, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    return;
  }

  // Adorable plump "w" smile
  ctx.beginPath();
  ctx.arc(x - r * 0.075, y + r * 0.025, r * 0.078, 0.05 * Math.PI, 0.92 * Math.PI);
  ctx.arc(x + r * 0.075, y + r * 0.025, r * 0.078, 0.08 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();

  if (mood === 'happy') {
    // Tiny peeking pink tongue under the smile!
    ctx.fillStyle = '#ff85ab';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.12, r * 0.06, r * 0.045, 0, 0, Math.PI);
    ctx.fill();
  }
}

function drawAccessory(acc: Accessory, x: number, y: number, r: number, outline: string, sway: number) {
  if (acc === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.07);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (acc === 'bow') {
    const s = r * 0.28;
    ctx.fillStyle = '#ff7eb6';
    // Left loop
    ctx.beginPath();
    ctx.ellipse(-s * 0.8, 0, s * 0.85, s * 0.56, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Right loop
    ctx.beginPath();
    ctx.ellipse(s * 0.8, 0, s * 0.85, s * 0.56, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Knot
    ctx.fillStyle = '#ffc2dd';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (acc === 'sprout') {
    // Stem
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.03, -r * 0.22, 0, -r * 0.34);
    ctx.stroke();
    // Two plump green leaves
    ctx.fillStyle = '#7de69a';
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 0.34, r * 0.17, r * 0.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.16, -r * 0.38, r * 0.18, r * 0.105, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (acc === 'star') {
    ctx.fillStyle = '#ffe066';
    drawStarPath(0, 0, 5, r * 0.26, r * 0.13);
    ctx.fill();
    ctx.stroke();
    drawGlossHighlight(-r * 0.06, -r * 0.07, r * 0.06, r * 0.04, -0.4, 0.85);
  } else if (acc === 'flower') {
    const s = r * 0.14;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15, s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBodyShading(rx: number, ry: number, pal: { body: string; shade: string; accent: string }) {
  const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.35, rx * 0.08, 0, 0, Math.max(rx, ry) * 1.25);
  g.addColorStop(0, pal.accent);
  g.addColorStop(0.32, pal.body);
  g.addColorStop(1, pal.shade);
  return g;
}

// ============================================================
// 7 ULTRA-ADORABLE CARTOON SPECIES
// ============================================================

function drawJellyPet(p: JellyPet, theme: HeliumTheme) {
  const r = p.r;
  const pal = theme.petColors[p.colorIdx % theme.petColors.length];
  const outline = theme.outline;
  const iris = theme.iris;
  const lw = clamp(r * 0.082, 2.2, 3.6);

  // Blink progress
  const blinkOpen = p.blinkTimer < 9 ? Math.sin((p.blinkTimer / 9) * Math.PI) : 0;

  // Live 98 BPM groove bounce & species swimming propulsion pulse!
  const speedNorm = clamp(Math.hypot(p.vx, p.vy) / 2.2, 0, 1);
  const beatAmp = p.mood === 'sleepy' ? 0.014 : (liveBeat.playing ? 0.048 + liveBeat.hype * 0.03 : 0.022);
  const beatBounce = liveBeat.beatPulse * beatAmp;
  const beatNod = p.mood === 'sleepy' ? 0 : Math.sin(liveBeat.barBeat * Math.PI + p.id) * liveBeat.beatPulse * (0.04 + liveBeat.hype * 0.04);
  const swimPulse = p.species === 'octo'
    ? Math.sin(p.strokePhase) * (0.045 + speedNorm * 0.045)
    : p.species === 'axolotl'
      ? Math.sin(p.strokePhase) * (0.025 + speedNorm * 0.035)
      : Math.sin(p.strokePhase) * (0.018 + speedNorm * 0.025);
  const chewBounce = p.chewTimer > 0 ? Math.abs(Math.sin(p.chewTimer * 0.34)) * 0.08 : 0;

  // Plump gentle breathing & tightly clamped squash/stretch (never distorted!)
  const sleepBreath = p.mood === 'sleepy' ? Math.sin(time * 1.4 + p.bobPhase) * 0.045 : 0;
  const sneezePuff = p.act === 'sneeze' && p.actTimer > 18 ? (55 - p.actTimer) * 0.004 : 0;
  const danceWiggle = p.act === 'dance' ? Math.sin(time * 16 + p.bobPhase) * 0.14 : 0;
  const bounceSquash = clamp(p.squish + sleepBreath + swimPulse + beatBounce + chewBounce, -0.15, 0.17);
  const sx = 1 + bounceSquash + sneezePuff;
  const sy = 1 - bounceSquash * 0.8 + sneezePuff;
  const earWiggle = Math.sin(p.strokePhase * 1.35 + p.earPhase) * (0.1 + speedNorm * 0.14) + clamp(p.vy * 0.045, -0.18, 0.18);
  const beatLift = p.mood === 'sleepy' ? 0 : -liveBeat.beatPulse * (liveBeat.playing ? 5.5 + liveBeat.hype * 5 : 2.0) - p.hopHeight;

  ctx.save();
  ctx.translate(p.x, p.y + beatLift);

  // Soft pastel floating drop halo underneath (stays grounded while pet bounces up!)
  const haloScale = clamp(1 - (-beatLift) * 0.01, 0.72, 1.05);
  const haloG = ctx.createRadialGradient(0, r * 0.35 - beatLift * 0.65, r * 0.1, 0, r * 0.35 - beatLift * 0.65, r * 1.38 * haloScale);
  haloG.addColorStop(0, theme.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(130, 90, 165, 0.14)');
  haloG.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haloG;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.35 - beatLift * 0.65, r * 1.25 * haloScale, r * 0.88 * haloScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.tilt + p.spinAngle + danceWiggle + beatNod);
  ctx.scale(sx, sy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = lw;

  if (p.species === 'bunny') {
    // Fluffy pom-pom tail behind
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-p.facing * r * 0.78, r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Long floppy mochi ears with springy wiggle!
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.44, -r * 0.62);
      ctx.rotate(side * (0.28 + earWiggle * 0.7));
      ctx.fillStyle = drawBodyShading(r * 0.3, r * 0.65, pal);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.42, r * 0.28, r * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner blush ear
      ctx.fillStyle = '#ffa8cb';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.38, r * 0.15, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Plump squishy mochi body
    ctx.fillStyle = drawBodyShading(r, r * 0.88, pal);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.bezierCurveTo(r * 0.82, -r * 0.82, r * 1.06, -r * 0.1, r * 0.98, r * 0.46);
    ctx.bezierCurveTo(r * 0.9, r * 0.9, -r * 0.9, r * 0.9, -r * 0.98, r * 0.46);
    ctx.bezierCurveTo(-r * 1.06, -r * 0.1, -r * 0.82, -r * 0.82, 0, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream tummy patch
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.48, r * 0.5, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stubby paws
    [-1, 1].forEach((side) => {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.ellipse(side * r * 0.44, r * 0.64, r * 0.2, r * 0.15, side * -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    drawGlossHighlight(-r * 0.42, -r * 0.44, r * 0.24, r * 0.12, -0.5, 0.72);
    drawGlossHighlight(-r * 0.18, -r * 0.58, r * 0.08, r * 0.055, -0.3, 0.78);
    drawBlush(-r * 0.5, r * 0.18, r * 0.24, p.blush);
    drawBlush(r * 0.5, r * 0.18, r * 0.24, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.36, r * 0.02, r * 0.145, outline, iris);
    drawCuteMouth(p.mood, 0, r * 0.18, r, outline, true);
    drawAccessory(p.accessory, r * 0.38, -r * 0.78, r, outline, 0.25 + earWiggle * 0.4);
  } else if (p.species === 'kitty') {
    // Curled swaying tail
    ctx.save();
    ctx.translate(-p.facing * r * 0.78, r * 0.34);
    ctx.rotate(Math.sin(time * 3.8 + p.earPhase) * 0.25);
    ctx.strokeStyle = outline;
    ctx.lineWidth = r * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-p.facing * r * 0.45, -r * 0.08, -p.facing * r * 0.42, -r * 0.55);
    ctx.stroke();
    ctx.strokeStyle = pal.body;
    ctx.lineWidth = r * 0.34 - lw * 1.6;
    ctx.stroke();
    ctx.restore();

    // Cute triangular cat ears
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.55, -r * 0.48);
      ctx.rotate(side * (0.28 + Math.sin(time * 5 + p.earPhase + side) * 0.04));
      ctx.fillStyle = drawBodyShading(r * 0.38, r * 0.45, pal);
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, r * 0.25);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.52, r * 0.06, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.28, -r * 0.48, r * 0.34, r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner strawberry ear
      ctx.fillStyle = '#ffa6c9';
      ctx.beginPath();
      ctx.moveTo(-r * 0.17, r * 0.08);
      ctx.quadraticCurveTo(r * 0.04, -r * 0.34, r * 0.06, -r * 0.34);
      ctx.quadraticCurveTo(r * 0.16, -r * 0.28, r * 0.19, r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Plump pear-cheek kitty body
    ctx.fillStyle = drawBodyShading(r * 1.08, r * 0.85, pal);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.78);
    ctx.bezierCurveTo(r * 0.72, -r * 0.78, r * 1.15, -r * 0.1, r * 1.02, r * 0.46);
    ctx.bezierCurveTo(r * 0.9, r * 0.9, -r * 0.9, r * 0.9, -r * 1.02, r * 0.46);
    ctx.bezierCurveTo(-r * 1.15, -r * 0.1, -r * 0.72, -r * 0.78, 0, -r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft forehead tabby stripes
    ctx.strokeStyle = pal.shade;
    ctx.lineWidth = Math.max(2.2, r * 0.085);
    [-1, 0, 1].forEach((i) => {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.18, -r * 0.68);
      ctx.lineTo(i * r * 0.15, -r * 0.46);
      ctx.stroke();
    });

    // Tiny cute bell collar charm!
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw * 0.8;
    ctx.fillStyle = '#ff6b9d';
    drawRoundedRectPath(-r * 0.42, r * 0.54, r * 0.84, r * 0.14, r * 0.07);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, r * 0.64, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Short cute whiskers
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.78, r * 0.08);
      ctx.lineTo(side * r * 1.08, r * 0.02);
      ctx.moveTo(side * r * 0.8, r * 0.2);
      ctx.lineTo(side * r * 1.06, r * 0.24);
      ctx.stroke();
    });

    drawGlossHighlight(-r * 0.46, -r * 0.38, r * 0.22, r * 0.11, -0.5, 0.72);
    drawBlush(-r * 0.56, r * 0.18, r * 0.23, p.blush);
    drawBlush(r * 0.56, r * 0.18, r * 0.23, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.37, r * 0.01, r * 0.145, outline, iris);
    drawCuteMouth(p.mood, 0, r * 0.18, r, outline, true);
    drawAccessory(p.accessory, -r * 0.4, -r * 0.76, r, outline, -0.2);
  } else if (p.species === 'bear') {
    // Round pudding bear ears
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#c87e3c';
      ctx.beginPath();
      ctx.arc(side * r * 0.68, -r * 0.62, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdfc2';
      ctx.beginPath();
      ctx.arc(side * r * 0.68, -r * 0.62, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });

    // Chubby stubby side paws
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.86, r * 0.22);
      ctx.rotate(side * (0.2 + Math.sin(time * 3.5 + p.bobPhase) * 0.12));
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.22, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Soft flan custard body
    const custard = { body: '#ffe89e', shade: '#f0c869', accent: '#fffbe6' };
    ctx.fillStyle = drawBodyShading(r, r * 0.9, custard);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.86);
    ctx.bezierCurveTo(r * 0.84, -r * 0.86, r * 1.06, -r * 0.05, r * 0.98, r * 0.48);
    ctx.bezierCurveTo(r * 0.9, r * 0.92, -r * 0.9, r * 0.92, -r * 0.98, r * 0.48);
    ctx.bezierCurveTo(-r * 1.06, -r * 0.05, -r * 0.84, -r * 0.86, 0, -r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy dripping caramel syrup cap!
    const syrupG = ctx.createLinearGradient(0, -r * 0.9, 0, -r * 0.15);
    syrupG.addColorStop(0, '#c8712f');
    syrupG.addColorStop(1, '#8f4719');
    ctx.fillStyle = syrupG;
    ctx.beginPath();
    ctx.moveTo(-r * 0.84, -r * 0.34);
    ctx.bezierCurveTo(-r * 0.72, -r * 0.98, r * 0.72, -r * 0.98, r * 0.84, -r * 0.34);
    // Cute rounded syrup drips!
    ctx.quadraticCurveTo(r * 0.78, -r * 0.02, r * 0.62, -r * 0.2);
    ctx.quadraticCurveTo(r * 0.46, -r * 0.38, r * 0.3, -r * 0.12);
    ctx.quadraticCurveTo(r * 0.12, -r * 0.4, -r * 0.08, -r * 0.18);
    ctx.quadraticCurveTo(-r * 0.28, -r * 0.04, -r * 0.42, -r * 0.3);
    ctx.quadraticCurveTo(-r * 0.62, -r * 0.16, -r * 0.84, -r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream muzzle patch
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.2, r * 0.32, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy cherry with curved stem on top!
    ctx.strokeStyle = '#3f8c4a';
    ctx.lineWidth = Math.max(2, r * 0.075);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.94);
    ctx.quadraticCurveTo(r * 0.12, -r * 1.32, r * 0.32, -r * 1.28);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.fillStyle = '#ff4d79';
    ctx.beginPath();
    ctx.arc(0, -r * 0.92, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlossHighlight(-r * 0.08, -r * 0.98, r * 0.07, r * 0.05, -0.5, 0.9);

    drawGlossHighlight(-r * 0.38, -r * 0.54, r * 0.22, r * 0.095, -0.45, 0.7);
    drawBlush(-r * 0.52, r * 0.18, r * 0.23, p.blush);
    drawBlush(r * 0.52, r * 0.18, r * 0.23, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.36, r * 0.02, r * 0.14, outline, iris);
    drawCuteMouth(p.mood, 0, r * 0.18, r, outline, true);
  } else if (p.species === 'axolotl') {
    // Swaying soft tadpole tail behind
    ctx.save();
    ctx.translate(-p.facing * r * 0.72, r * 0.25);
    ctx.rotate(Math.sin(time * 3.8 + p.bobPhase) * 0.18);
    ctx.fillStyle = '#ff9ec8';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.quadraticCurveTo(-p.facing * r * 0.85, -r * 0.32, -p.facing * r * 0.95, r * 0.08);
    ctx.quadraticCurveTo(-p.facing * r * 0.7, r * 0.45, 0, r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3 iconic lush feathery coral-pink gill stalks per side!
    [-1, 1].forEach((side) => {
      [-0.36, 0.0, 0.34].forEach((angleOffset, gi) => {
        ctx.save();
        ctx.translate(side * r * 0.86, -r * 0.06 + gi * r * 0.18);
        ctx.rotate(side * (angleOffset + Math.sin(time * 4.5 + p.earPhase + gi) * 0.12));
        // Plush feathery gill puff
        ctx.fillStyle = '#ff72a8';
        ctx.beginPath();
        ctx.ellipse(side * r * 0.34, 0, r * 0.34, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Little lighter frill dots
        ctx.fillStyle = '#ffd1e6';
        ctx.beginPath();
        ctx.arc(side * r * 0.5, -r * 0.02, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });

    // Cute tiny swimming flippers
    [-1, 1].forEach((side) => {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(side * r * 0.48, r * 0.66, r * 0.2, r * 0.13, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Wide squishy adorable axolotl head-body
    ctx.fillStyle = drawBodyShading(r * 1.12, r * 0.8, pal);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.04, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute dorsal heart-dot freckle
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.44, r * 0.56, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    drawGlossHighlight(-r * 0.45, -r * 0.38, r * 0.28, r * 0.12, -0.35, 0.72);
    drawBlush(-r * 0.58, r * 0.16, r * 0.24, p.blush);
    drawBlush(r * 0.58, r * 0.16, r * 0.24, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.42, -r * 0.02, r * 0.14, outline, iris);
    // Wide sweet axolotl smile!
    if (p.mood === 'chomp' || p.mood === 'boop') {
      drawCuteMouth(p.mood, 0, r * 0.16, r, outline, false);
    } else {
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(2, r * 0.072);
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.26, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
    drawAccessory(p.accessory, 0, -r * 0.8, r, outline, earWiggle * 0.3);
  } else if (p.species === 'octo') {
    // 6 smooth curled ribbon tentacles swaying gently
    const tentCount = 6;
    for (let i = 0; i < tentCount; i++) {
      const t = (i / (tentCount - 1)) - 0.5;
      const bx = t * r * 1.48;
      const sway = Math.sin(time * 3.4 + p.bobPhase + i * 0.9) * r * 0.24;
      ctx.save();
      ctx.strokeStyle = outline;
      ctx.lineWidth = r * 0.28;
      ctx.beginPath();
      ctx.moveTo(bx, r * 0.25);
      ctx.bezierCurveTo(bx + sway * 0.5, r * 0.65, bx - sway * 0.6, r * 0.95, bx + sway, r * 1.12);
      ctx.stroke();
      ctx.strokeStyle = i % 2 === 0 ? pal.body : pal.shade;
      ctx.lineWidth = r * 0.28 - lw * 1.55;
      ctx.stroke();
      // Cute cream tip sucker!
      ctx.fillStyle = '#fff5fb';
      ctx.beginPath();
      ctx.arc(bx + sway, r * 1.12, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Domed silky jelly mantle with scalloped skirt ruffle
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.fillStyle = drawBodyShading(r, r * 0.85, pal);
    ctx.beginPath();
    ctx.moveTo(-r * 0.94, r * 0.24);
    ctx.bezierCurveTo(-r * 1.0, -r * 0.98, r * 1.0, -r * 0.98, r * 0.94, r * 0.24);
    // Scalloped ruffle bottom
    const waves = 4;
    for (let i = waves - 1; i >= 0; i--) {
      const x1 = -r * 0.94 + ((i + 0.5) / waves) * r * 1.88;
      const x0 = -r * 0.94 + (i / waves) * r * 1.88;
      ctx.quadraticCurveTo(x1, r * 0.52, x0, r * 0.24);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tilted puffy gold cartoon crown with pink gem!
    ctx.save();
    ctx.translate(r * 0.08, -r * 0.78);
    ctx.rotate(0.14 + Math.sin(time * 2.5 + p.bobPhase) * 0.05);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, r * 0.14);
    ctx.lineTo(-r * 0.44, -r * 0.28);
    ctx.lineTo(-r * 0.16, -r * 0.04);
    ctx.lineTo(0, -r * 0.38);
    ctx.lineTo(r * 0.16, -r * 0.04);
    ctx.lineTo(r * 0.44, -r * 0.28);
    ctx.lineTo(r * 0.36, r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little pink gem
    ctx.fillStyle = '#ff6ea8';
    ctx.beginPath();
    ctx.arc(0, -r * 0.02, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawGlossHighlight(-r * 0.42, -r * 0.4, r * 0.26, r * 0.12, -0.5, 0.78);
    drawBlush(-r * 0.5, r * 0.08, r * 0.21, p.blush);
    drawBlush(r * 0.5, r * 0.08, r * 0.21, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.36, -r * 0.08, r * 0.14, outline, iris);
    drawCuteMouth(p.mood, 0, r * 0.09, r, outline, false);
  } else if (p.species === 'duck') {
    // Tiny dangling webbed orange feet!
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.32, r * 0.76);
      ctx.rotate(Math.sin(time * 4 + p.bobPhase + side) * 0.15);
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.2, r * 0.11, side * -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Cute curly head tuft feathers
    [-0.16, 0, 0.16].forEach((dx, i) => {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(dx * r, -r * (0.86 + (i === 1 ? 0.1 : 0.02)), r * 0.14, r * 0.24, dx * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Flapping stubby wings
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.88, r * 0.14);
      ctx.rotate(side * (0.25 + Math.sin(time * 5.2 + p.bobPhase) * 0.2));
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.28, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Plump buttercup duckling body
    ctx.fillStyle = drawBodyShading(r, r * 0.9, pal);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.94, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawGlossHighlight(-r * 0.38, -r * 0.42, r * 0.25, r * 0.12, -0.5, 0.72);
    drawBlush(-r * 0.54, r * 0.14, r * 0.23, p.blush);
    drawBlush(r * 0.54, r * 0.14, r * 0.23, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.38, -r * 0.06, r * 0.14, outline, iris);

    // Adorable plump orange cartoon duck bill!
    const billOpen = p.mood === 'chomp' || p.mood === 'happy' ? r * 0.06 : 0;
    ctx.fillStyle = '#ff944d';
    // Lower bill
    ctx.beginPath();
    ctx.ellipse(0, r * 0.18 + billOpen, r * 0.22, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upper bill
    ctx.fillStyle = '#ffab52';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.11, r * 0.24, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlossHighlight(-r * 0.08, r * 0.07, r * 0.07, r * 0.035, -0.2, 0.8);
    drawAccessory(p.accessory, r * 0.44, -r * 0.74, r, outline, 0.22);
  } else {
    // COTTON CLOUD SHEEP!
    // Dangling tiny stubby cocoa hooves
    [-0.45, -0.15, 0.15, 0.45].forEach((tx, i) => {
      ctx.fillStyle = '#8b6875';
      ctx.beginPath();
      ctx.ellipse(tx * r, r * 0.82 + Math.sin(time * 3 + p.bobPhase + i) * 2, r * 0.13, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Scalloped fluffy marshmallow cloud wool body (8 overlapping puffs!)
    const woolFill = drawBodyShading(r * 1.1, r * 0.98, pal);
    ctx.fillStyle = woolFill;
    ctx.beginPath();
    const puffs = 9;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * Math.PI * 2;
      const px = Math.cos(a) * r * 0.64;
      const py = Math.sin(a) * r * 0.56;
      const pr = r * 0.44;
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();

    // Outer scalloped wool contour stroke
    ctx.beginPath();
    for (let i = 0; i < puffs; i++) {
      const a0 = ((i - 0.5) / puffs) * Math.PI * 2;
      const aMid = (i / puffs) * Math.PI * 2;
      const a1 = ((i + 0.5) / puffs) * Math.PI * 2;
      const sx0 = Math.cos(a0) * r * 0.88;
      const sy0 = Math.sin(a0) * r * 0.78;
      const cxp = Math.cos(aMid) * r * 1.24;
      const cyp = Math.sin(aMid) * r * 1.1;
      const ex1 = Math.cos(a1) * r * 0.88;
      const ey1 = Math.sin(a1) * r * 0.78;
      if (i === 0) ctx.moveTo(sx0, sy0);
      ctx.quadraticCurveTo(cxp, cyp, ex1, ey1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floppy sheep ears peeking out
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.6, r * 0.04);
      ctx.rotate(side * (0.45 + earWiggle * 0.35));
      ctx.fillStyle = '#d9b5a6';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.14, 0, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Cute warm-cream peeking oval face
    ctx.fillStyle = '#ffeedb';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.06, r * 0.62, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy cloud bangs on forehead!
    ctx.fillStyle = pal.body;
    [-0.24, 0, 0.24].forEach((bx, i) => {
      ctx.beginPath();
      ctx.arc(bx * r, -r * (0.34 + (i === 1 ? 0.06 : 0)), r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    });

    drawGlossHighlight(-r * 0.46, -r * 0.56, r * 0.24, r * 0.12, -0.4, 0.8);
    drawBlush(-r * 0.38, r * 0.16, r * 0.18, p.blush);
    drawBlush(r * 0.38, r * 0.16, r * 0.18, p.blush);
    drawCartoonEyes(p.mood, blinkOpen, r * 0.27, r * 0.04, r * 0.125, outline, iris);
    drawCuteMouth(p.mood, 0, r * 0.18, r * 0.85, outline, true);
    drawAccessory(p.accessory, r * 0.45, -r * 0.72, r, outline, 0.2);
  }

  // Animated translucent cartoon dream bubble when napping! (NO text letters!)
  if (p.mood === 'sleepy') {
    const br = r * (0.16 + Math.abs(Math.sin(time * 2.2 + p.bobPhase)) * 0.16);
    const bx = r * 0.24;
    const by = r * 0.14;
    const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.08, bx, by, br);
    bg.addColorStop(0, 'rgba(255,255,255,0.85)');
    bg.addColorStop(0.7, 'rgba(180,235,255,0.45)');
    bg.addColorStop(1, 'rgba(160,210,255,0.68)');
    ctx.fillStyle = bg;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Orbiting cute vector dizzy stars after a somersault!
  if (p.act === 'dizzy') {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + (i * Math.PI * 2) / 3;
      const dx = Math.cos(a) * r * 0.72;
      const dy = -r * 1.12 + Math.sin(a) * r * 0.22;
      ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#ff9ec8';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      drawStarPath(dx, dy, 5, r * 0.16, r * 0.08, time * 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cute drawn vector surprise pill & dot emote (ZERO font text!)
  if (p.surpriseTimer > 0 && p.mood !== 'sleepy') {
    const pop = clamp(p.surpriseTimer / 18, 0, 1);
    ctx.save();
    ctx.translate(r * 0.78, -r * 1.16 - (1 - pop) * 4);
    ctx.rotate(0.28);
    ctx.globalAlpha = pop;
    ctx.fillStyle = '#ff6b9d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    drawRoundedRectPath(-r * 0.08, -r * 0.34, r * 0.16, r * 0.36, r * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.16, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================
// BACKGROUND, CLOUDS, HELIUM SPHERES, BUBBLES, TREATS & SPARKS
// ============================================================

function drawCloud(x: number, y: number, scale: number, fill: RGB, shadow: RGB, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft pillow underside shadow (continuous rounded base — no sharp rectangle edge!)
  ctx.fillStyle = rgba(shadow, alpha * 0.45);
  ctx.beginPath();
  ctx.ellipse(0, 18, 72, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Seamless marshmallow cloud puffs
  ctx.fillStyle = rgba(fill, alpha);
  ctx.beginPath();
  ctx.ellipse(0, 11, 68, 20, 0, 0, Math.PI * 2);
  ctx.arc(-44, 4, 27, 0, Math.PI * 2);
  ctx.arc(-18, -14, 34, 0, Math.PI * 2);
  ctx.arc(18, -10, 31, 0, Math.PI * 2);
  ctx.arc(46, 5, 25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBackground() {
  const curr = THEMES[themeIdx];
  const prev = THEMES[prevThemeIdx];
  const t = themeBlend;

  const top = lerpRGB(prev.bgTop, curr.bgTop, t);
  const mid = lerpRGB(prev.bgMid, curr.bgMid, t);
  const bot = lerpRGB(prev.bgBottom, curr.bgBottom, t);
  const sun = lerpRGB(prev.sunGlow, curr.sunGlow, t);
  const cloudF = lerpRGB(prev.cloudFill, curr.cloudFill, t);
  const cloudS = lerpRGB(prev.cloudShadow, curr.cloudShadow, t);

  // Smooth velvety luminous Helium sky
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgba(top));
  g.addColorStop(0.54, rgba(mid));
  g.addColorStop(1, rgba(bot));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Unhurried 9-second calm breathing warmth halo (subtly eases nervous tension!)
  const breath = 0.5 + 0.5 * Math.sin(time * 0.68);
  const sunR = Math.max(W, H) * (0.56 + breath * 0.08);
  const sg = ctx.createRadialGradient(W * 0.24, H * 0.14, 10, W * 0.24, H * 0.14, sunR);
  sg.addColorStop(0, rgba(sun, (curr.isDark ? 0.2 : 0.58) + breath * 0.12));
  sg.addColorStop(0.55, rgba(sun, curr.isDark ? 0.06 : 0.18));
  sg.addColorStop(1, rgba(sun, 0));
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);

  // Soft golden-hour diagonal sunlight shafts drifting silently
  if (!curr.isDark) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rx = W * (0.12 + i * 0.34) + Math.sin(time * 0.18 + i * 2) * 35;
      const beamG = ctx.createLinearGradient(rx, 0, rx + H * 0.42, H);
      beamG.addColorStop(0, 'rgba(255, 252, 240, 0.22)');
      beamG.addColorStop(0.7, 'rgba(255, 248, 255, 0.05)');
      beamG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(rx - 45, 0);
      ctx.lineTo(rx + 65, 0);
      ctx.lineTo(rx + H * 0.48 + 120, H);
      ctx.lineTo(rx + H * 0.48 - 90, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Far silky translucent jelly clouds
  for (const c of clouds) {
    if (c.layer !== 0) continue;
    c.x += c.speed * 0.45;
    if (c.x - 130 * c.scale > W) c.x = -140 * c.scale;
    drawCloud(c.x, c.y + Math.sin(time * 0.32 + c.phase) * 7, c.scale * 0.92, cloudF, cloudS, curr.isDark ? 0.24 : 0.65);
  }

  // Gentle repulsion keeps giant helium spheres gracefully spaced across the whole sky
  for (let i = 0; i < heliumSpheres.length; i++) {
    const a = heliumSpheres[i];
    for (let j = i + 1; j < heliumSpheres.length; j++) {
      const b = heliumSpheres[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = (a.r + b.r) * 1.18;
      if (d < minD) {
        const push = (minD - d) * 0.0005;
        a.vx -= (dx / d) * push;
        a.vy -= (dy / d) * push;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
    }
  }

  // Giant translucent wobbling Helium Jelly Spheres with silky iridescent glass rims!
  for (const sp of heliumSpheres) {
    sp.phase += sp.speed;
    sp.vx = clamp(sp.vx, -0.22, 0.22);
    sp.vy = clamp(sp.vy, -0.18, 0.18);
    sp.x += sp.vx + Math.sin(sp.phase * 0.5) * 0.14;
    sp.y += sp.vy + Math.cos(sp.phase * 0.45) * 0.14;
    sp.wobbleVel += -sp.wobble * 0.06;
    sp.wobbleVel *= 0.92;
    sp.wobble += sp.wobbleVel;

    if (sp.x < sp.r * 0.4) sp.vx += 0.004;
    if (sp.x > W - sp.r * 0.4) sp.vx -= 0.004;
    if (sp.y < sp.r * 0.4) sp.vy += 0.004;
    if (sp.y > H - sp.r * 0.4) sp.vy -= 0.004;

    const col = lerpRGB(prev.blobColors[sp.colorIdx], curr.blobColors[sp.colorIdx], t);
    const beatGroove = liveBeat.beatPulse * (liveBeat.playing ? 0.032 + liveBeat.hype * 0.025 : 0.012);
    const rx = sp.r * (1 + clamp(sp.wobble, -0.07, 0.07) + Math.sin(sp.phase) * 0.025 + beatGroove);
    const ry = sp.r * (1 - clamp(sp.wobble, -0.07, 0.07) + Math.cos(sp.phase * 1.05) * 0.025 + beatGroove);

    ctx.save();
    ctx.translate(sp.x, sp.y);

    // Airy soap-balloon gradient fill
    const bg = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, rx * 0.05, 0, 0, Math.max(rx, ry));
    bg.addColorStop(0, curr.isDark ? rgba(col, 0.22) : 'rgba(255,255,255,0.48)');
    bg.addColorStop(0.58, rgba(col, curr.isDark ? 0.11 : 0.18));
    bg.addColorStop(0.88, rgba(col, curr.isDark ? 0.2 : 0.3));
    bg.addColorStop(1, 'rgba(255,255,255,0.52)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silky faint iridescent rim
    ctx.strokeStyle = curr.isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Elegant curved glass-crescent window reflection (zero colliding white blobs!)
    ctx.strokeStyle = curr.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(3, rx * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.78, ry * 0.78, 0, Math.PI * 1.12, Math.PI * 1.38);
    ctx.stroke();

    // Tiny lower bounce glint
    ctx.lineWidth = Math.max(2, rx * 0.038);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.8, ry * 0.8, 0, Math.PI * 0.18, Math.PI * 0.29);
    ctx.stroke();

    ctx.restore();
  }

  // Near fluffy clouds
  for (const c of clouds) {
    if (c.layer !== 1) continue;
    c.x += c.speed * 0.65;
    if (c.x - 140 * c.scale > W) c.x = -150 * c.scale;
    drawCloud(c.x, c.y + Math.sin(time * 0.42 + c.phase) * 8, c.scale * 1.05, cloudF, cloudS, curr.isDark ? 0.18 : 0.5);
  }
}

function drawPetals() {
  for (const p of petals) {
    p.phase += 0.025;
    p.x += p.vx + Math.sin(p.phase) * 0.35;
    p.y += p.vy;
    p.rot += p.rotSpeed;

    if (p.y > H + 20) {
      p.y = -20;
      p.x = Math.random() * W;
    }
    if (p.x > W + 20) p.x = -20;
    if (p.x < -20) p.x = W + 20;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBubbles() {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (b.popping > 0) {
      b.popping += 0.14;
      if (b.popping >= 1) {
        bubbles.splice(i, 1);
      }
      continue;
    }

    b.phase += 0.032;
    b.x += b.vx + Math.sin(b.phase) * 0.42;
    b.y += b.vy;

    if (b.y < -b.r - 30) {
      bubbles.splice(i, 1);
      continue;
    }

    const r = b.r;
    const wobX = 1 + Math.sin(b.phase * 1.4) * 0.06;
    const wobY = 1 - Math.sin(b.phase * 1.4) * 0.05;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(wobX, wobY);

    // Iridescent soap-bubble film!
    const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    bg.addColorStop(0, 'rgba(255,255,255,0.62)');
    bg.addColorStop(0.65, `hsla(${(b.hueShift + time * 24) % 360}, 92%, 86%, 0.18)`);
    bg.addColorStop(1, `hsla(${(b.hueShift + 110 + time * 24) % 360}, 96%, 80%, 0.48)`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Soft glass rim
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Crisp soap-bubble window reflections
    drawGlossHighlight(-r * 0.34, -r * 0.34, r * 0.25, r * 0.13, -0.7, 0.88);
    drawGlossHighlight(r * 0.32, r * 0.36, r * 0.12, r * 0.07, -0.7, 0.55);

    ctx.restore();
  }

  // Keep sky gently alive with floating helium soap bubbles
  if (bubbles.length < (isMobile() ? 10 : 15) && Math.random() < 0.04) {
    spawnBubble();
  }
}

function drawTreats(theme: HeliumTheme) {
  const outline = theme.outline;
  for (let i = treats.length - 1; i >= 0; i--) {
    const tr = treats[i];
    if (tr.eaten) {
      treats.splice(i, 1);
      continue;
    }

    tr.phase += 0.05;
    tr.vy += 0.025; // very floaty helium gravity!
    tr.vy *= 0.96;
    tr.vx *= 0.97;
    tr.x += tr.vx + Math.sin(tr.phase) * 0.22;
    tr.y += tr.vy;
    if (tr.y > H - 40) {
      tr.y = H - 40;
      tr.vy = -Math.abs(tr.vy) * 0.55;
    }

    const r = tr.r;
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.rotate(tr.rot + Math.sin(tr.phase) * 0.1);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (tr.kind === 'strawberry') {
      // Cute berry body
      ctx.fillStyle = '#ff5c8a';
      ctx.beginPath();
      ctx.moveTo(0, r * 1.05);
      ctx.bezierCurveTo(r * 1.05, r * 0.4, r * 0.95, -r * 0.72, 0, -r * 0.62);
      ctx.bezierCurveTo(-r * 0.95, -r * 0.72, -r * 1.05, r * 0.4, 0, r * 1.05);
      ctx.fill();
      ctx.stroke();
      // Golden seeds
      ctx.fillStyle = '#ffe680';
      [[-0.32, -0.1], [0.3, -0.12], [0, 0.2], [-0.25, 0.45], [0.25, 0.42]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx * r, sy * r, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      });
      // Green leafy crown
      ctx.fillStyle = '#6ee7a0';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.66, r * 0.34, r * 0.16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(r * 0.28, -r * 0.66, r * 0.34, r * 0.16, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (tr.kind === 'macaron') {
      // Cream filling
      ctx.fillStyle = '#fff5e6';
      drawRoundedRectPath(-r * 0.88, -r * 0.16, r * 1.76, r * 0.34, r * 0.17);
      ctx.fill();
      ctx.stroke();
      // Top & bottom pastel shells
      ctx.fillStyle = '#ff9ec8';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.26, r * 0.88, r * 0.44, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.28, r * 0.86, r * 0.36, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawGlossHighlight(-r * 0.3, -r * 0.46, r * 0.24, r * 0.09, -0.2, 0.8);
    } else if (tr.kind === 'star_cookie') {
      ctx.fillStyle = '#ffe066';
      drawStarPath(0, 0, 5, r * 1.05, r * 0.56);
      ctx.fill();
      ctx.stroke();
      // Cute tiny smile on cookie!
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.05, r * 0.08, 0, Math.PI * 2);
      ctx.arc(r * 0.2, -r * 0.05, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (tr.kind === 'heart_gummy') {
      ctx.fillStyle = '#ff85c0';
      drawHeartPath(0, r * 0.45, r * 1.15);
      ctx.fill();
      ctx.stroke();
      drawGlossHighlight(-r * 0.32, -r * 0.24, r * 0.18, r * 0.1, -0.5, 0.82);
    } else {
      // Peach jelly drop
      ctx.fillStyle = '#ffc196';
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#73e29a';
      ctx.beginPath();
      ctx.ellipse(r * 0.22, -r * 0.72, r * 0.3, r * 0.15, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGlossHighlight(-r * 0.28, -r * 0.22, r * 0.2, r * 0.1, -0.5, 0.82);
    }
    ctx.restore();
  }
}

function drawSparksAndRipples() {
  // Ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += (rp.maxR - rp.r) * 0.085 + 0.8;
    rp.alpha -= 0.022;
    if (rp.alpha <= 0) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.strokeStyle = rp.rainbow
      ? `hsla(${(time * 120 + rp.r * 1.5) % 360}, 95%, 82%, ${rp.alpha})`
      : `rgba(255, 255, 255, ${rp.alpha})`;
    ctx.lineWidth = rp.rainbow ? 3.5 : 2.2;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Silky pastel iridescent swipe wind-current ribbon!
  if (windTrail.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < windTrail.length; i++) {
      const a = windTrail[i - 1];
      const b = windTrail[i];
      const taper = (i / windTrail.length) * b.life;
      ctx.strokeStyle = `hsla(${b.hue}, 92%, 72%, ${b.life * 0.48})`;
      ctx.lineWidth = taper * 20;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${b.life * 0.72})`;
      ctx.lineWidth = taper * 7;
      ctx.stroke();
    }
    ctx.restore();
  }
  for (let i = windTrail.length - 1; i >= 0; i--) {
    windTrail[i].life -= 0.03;
    if (windTrail[i].life <= 0) windTrail.splice(i, 1);
  }

  // Crisp cartoon impact starburst rings on boops/tag/bubble bonks!
  for (let i = impactBursts.length - 1; i >= 0; i--) {
    const ib = impactBursts[i];
    ib.life -= 0.055;
    if (ib.life <= 0) {
      impactBursts.splice(i, 1);
      continue;
    }
    const grow = 1 + (1 - ib.life) * 0.85;
    ctx.save();
    ctx.translate(ib.x, ib.y);
    ctx.globalAlpha = ib.life;
    ctx.strokeStyle = ib.color;
    ctx.lineWidth = 3 * ib.life;
    ctx.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const r0 = ib.r * 0.65 * grow;
      const r1 = ib.r * 1.15 * grow;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hold-to-gather dreamy helium starlight halo
  if (pointer.holdOrb > 0.02) {
    const r = 36 + pointer.holdOrb * 58 + Math.sin(time * 6) * 4;
    ctx.save();
    ctx.translate(pointer.x, pointer.y);
    const og = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.3);
    og.addColorStop(0, `rgba(255,255,255,${0.55 * pointer.holdOrb})`);
    og.addColorStop(0.55, `hsla(${(time * 80) % 360}, 95%, 84%, ${0.32 * pointer.holdOrb})`);
    og.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(time * 0.8);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * pointer.holdOrb})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#fff9d6';
      drawStarPath(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, 4, 6.5 * pointer.holdOrb, 2.5 * pointer.holdOrb);
      ctx.fill();
    }
    ctx.restore();
  }

  // Pure vector sparks (ZERO text!)
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    if (s.kind === 'drop') s.vy += 0.06;
    if (s.kind === 'puff') {
      s.vx *= 0.94;
      s.vy *= 0.94;
    }
    s.life -= 0.02;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    const alpha = clamp(s.life / s.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = s.color;

    if (s.kind === 'heart') {
      drawHeartPath(0, 0, s.size);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (s.kind === 'star' || s.kind === 'sparkle') {
      const sz = s.kind === 'sparkle' ? s.size * (0.6 + Math.sin(time * 12 + i) * 0.4) : s.size;
      drawStarPath(0, 0, 4, sz, sz * 0.34);
      ctx.fill();
    } else if (s.kind === 'note') {
      // Pure drawn vector musical eighth note (no font glyphs!)
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(-2.5, 3, 4.2, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.2, 2);
      ctx.lineTo(1.2, -9);
      ctx.quadraticCurveTo(6.5, -7, 6, -2.5);
      ctx.stroke();
    } else if (s.kind === 'puff') {
      ctx.beginPath();
      ctx.arc(0, 0, s.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ============================================================
// PLAYFUL, HEART-MELTING AUTONOMOUS PET AI
// ============================================================

function updatePets() {
  const now = performance.now();
  const isHolding = pointer.down && pointer.grabbedPetId === null && now - pointer.downTime > 200;
  pointer.holdOrb = lerp(pointer.holdOrb, isHolding ? 1 : 0, 0.08);

  for (const p of pets) {
    // Calm, silky spring physics for squish & wobble tilt (clamped plump!)
    p.squishVel += -p.squish * 0.12;
    p.squishVel *= 0.76;
    p.squish = clamp(p.squish + p.squishVel, -0.15, 0.15);

    const targetTilt = clamp(p.vx * 0.055, -0.2, 0.2);
    p.tiltVel += (targetTilt - p.tilt) * 0.1;
    p.tiltVel *= 0.78;
    p.tilt += p.tiltVel;

    p.blush = Math.max(0, p.blush - 0.0045);

    if (p.moodTimer > 0) {
      p.moodTimer--;
      if (p.moodTimer === 0 && p.mood !== 'sleepy') p.mood = 'chill';
    }

    p.blinkTimer--;
    if (p.blinkTimer <= 0) {
      p.blinkTimer = 95 + Math.floor(Math.random() * 190);
    }

    if (p.surpriseTimer > 0) p.surpriseTimer--;

    // Run funny & heartwarming autonomous living acts!
    if (p.act !== 'none') {
      p.actTimer--;
      if (p.act === 'sneeze') {
        p.mood = 'sleepy'; // tight cute squint while inhaling!
        p.moodTimer = 10;
        p.vx *= 0.9;
        p.vy *= 0.9;
        if (p.actTimer === 16) {
          // ACHOO!! Pop out a giant shiny soap bubble + tiny recoil!
          p.mood = 'boop';
          p.moodTimer = 55;
          p.blush = 1;
          p.surpriseTimer = 28;
          p.squishVel = -0.3;
          p.vx -= p.facing * 1.15;
          spawnBubble(p.x + p.facing * p.r * 0.85, p.y - p.r * 0.05, 19 + Math.random() * 10, p.facing * 1.4, -0.75);
          spawnHeartBurst(p.x + p.facing * p.r * 0.7, p.y, 3);
          audio.playSneeze();
        }
        if (p.actTimer <= 0) {
          p.act = 'none';
          p.mood = 'happy';
          p.moodTimer = 85;
          p.actCooldown = 260 + Math.floor(Math.random() * 340);
        }
      } else if (p.act === 'dance') {
        p.mood = 'happy';
        p.moodTimer = 20;
        p.blush = 0.85;
        if (p.actTimer % 24 === 0) {
          p.vy -= 0.75;
          spawnSpark(p.x + (Math.random() - 0.5) * p.r, p.y - p.r * 0.9, 'note', Math.random() < 0.5 ? '#ff7eb6' : '#a78bfa', (Math.random() - 0.5) * 0.6, -1.0, 8);
        }
        if (p.actTimer <= 0) {
          p.act = 'none';
          p.actCooldown = 300 + Math.floor(Math.random() * 360);
        }
      } else if (p.act === 'tumble') {
        p.spinAngle += 0.17 * p.facing;
        if (p.actTimer <= 0) {
          p.spinAngle = 0;
          p.act = 'dizzy';
          p.actTimer = 78;
          p.mood = 'boop';
          p.moodTimer = 78;
        }
      } else if (p.act === 'dizzy') {
        p.vx *= 0.92;
        p.vy *= 0.92;
        if (p.actTimer <= 0) {
          p.act = 'none';
          p.mood = 'happy';
          p.moodTimer = 90;
          p.actCooldown = 260 + Math.floor(Math.random() * 320);
        }
      }
    } else {
      // Smoothly return spin angle to upright
      p.spinAngle *= 0.8;
      p.actCooldown--;
      if (p.actCooldown <= 0 && !p.dragged && p.ridingId === null && p.mood === 'chill') {
        const roll = Math.random();
        if (roll < 0.42) {
          // Dramatic bubble sneeze!
          p.act = 'sneeze';
          p.actTimer = 55;
        } else if (roll < 0.78) {
          // Contagious happy wiggle dance (nearby friends join in!)
          p.act = 'dance';
          p.actTimer = 115;
          audio.playGiggle();
          for (const f of pets) {
            if (f.id !== p.id && f.act === 'none' && f.mood !== 'sleepy' && Math.hypot(f.x - p.x, f.y - p.y) < Math.min(W, H) * 0.28) {
              f.act = 'dance';
              f.actTimer = 95;
            }
          }
        } else {
          // Clumsy accidental floating somersault!
          p.act = 'tumble';
          p.actTimer = 68;
          p.surpriseTimer = 36;
          p.mood = 'boop';
          p.moodTimer = 68;
          audio.playBloop(1.22);
        }
      }
    }

    if (p.dragged) continue;

    // Piggyback ride! Stay perched gently on host's head
    if (p.ridingId !== null) {
      const host = pets.find(pp => pp.id === p.ridingId);
      p.rideTimer--;
      if (!host || p.rideTimer <= 0 || host.dragged) {
        if (host) host.riderId = null;
        p.ridingId = null;
        p.vy = -1.4;
        p.squishVel = -0.18;
      } else {
        p.x = lerp(p.x, host.x, 0.28);
        p.y = lerp(p.y, host.y - host.r * 0.92 - p.r * 0.45, 0.28);
        p.facing = host.facing;
        p.mood = 'happy';
        p.moodTimer = 20;
        continue;
      }
    }

    // Occasionally blow a cute shiny helium soap bubble!
    p.bubbleTimer--;
    if (p.bubbleTimer <= 0 && p.mood === 'chill' && p.act === 'none') {
      p.bubbleTimer = 360 + Math.floor(Math.random() * 520);
      p.squishVel = -0.14;
      spawnBubble(p.x + p.facing * p.r * 0.65, p.y - p.r * 0.1, 10 + Math.random() * 10, p.facing * 0.6, -0.85);
    }

    // Cozy nap cycle
    p.napTimer--;
    if (p.napTimer <= 0) {
      if (p.mood === 'sleepy') {
        p.mood = 'chill';
        p.napTimer = 500 + Math.floor(Math.random() * 760);
      } else if (p.mood === 'chill' && p.act === 'none') {
        p.mood = 'sleepy';
        p.napTimer = 220 + Math.floor(Math.random() * 240);
      } else {
        p.napTimer = 200;
      }
    }

    // 1. Seek nearest dropped cartoon treat!
    let targetTreat: CartoonTreat | null = null;
    let bestTreatDist = Math.min(W, H) * 0.62;
    for (const tr of treats) {
      if (tr.eaten) continue;
      const d = Math.hypot(tr.x - p.x, tr.y - p.y);
      if (d < bestTreatDist) {
        bestTreatDist = d;
        targetTreat = tr;
      }
    }

    // Micro-hitstop freeze-frame on juicy boops/tags!
    if (p.hitstop > 0) {
      p.hitstop--;
      continue;
    }
    if (p.chewTimer > 0) p.chewTimer--;
    if (p.tagCooldown > 0) p.tagCooldown--;
    p.hopHeight *= 0.86;

    // Advance real swimming/hopping stroke cycle proportional to velocity!
    const currentSpeed = Math.hypot(p.vx, p.vy);
    p.strokePhase += 0.065 + currentSpeed * 0.065 + liveBeat.beatPulse * 0.04;
    if (currentSpeed > 1.15 && Math.random() < 0.085) {
      // Cute tiny wake bubble or puff cloud behind fast-swimming pets!
      spawnSpark(
        p.x - p.vx * 11 + (Math.random() - 0.5) * p.r * 0.6,
        p.y - p.vy * 11 + (Math.random() - 0.5) * p.r * 0.4,
        p.species === 'octo' || p.species === 'axolotl' ? 'drop' : 'puff',
        p.species === 'octo' || p.species === 'axolotl' ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.6)',
        -p.vx * 0.14,
        -0.3 - Math.random() * 0.25,
        3.5 + Math.random() * 3.5
      );
    }

    if (targetTreat && p.mood !== 'sleepy' && p.act === 'none') {
      const dx = targetTreat.x - p.x;
      const dy = targetTreat.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      // Rhythmic diving swim-boost toward snack!
      const boost = 0.068 + Math.max(0, Math.sin(p.strokePhase)) * 0.045;
      p.vx += (dx / d) * boost;
      p.vy += (dy / d) * boost;
      if (d < p.r + targetTreat.r * 0.78) {
        targetTreat.eaten = true;
        p.mood = 'chomp';
        p.moodTimer = 105;
        p.chewTimer = 42; // 3 cute rhythmic jaw-munch squishes!
        p.blush = 1;
        p.squishVel = -0.26;
        p.hopHeight = 9;
        impactBursts.push({ x: targetTreat.x, y: targetTreat.y, r: targetTreat.r * 1.1, life: 1, color: '#ffd166' });
        audio.playChomp();
        spawnHeartBurst(p.x, p.y - p.r * 0.5, 4);
        // Share the snack joy with any friend right next to me!
        for (const f of pets) {
          if (f.id !== p.id && Math.hypot(f.x - p.x, f.y - p.y) < p.r * 3.4) {
            f.mood = 'chomp';
            f.moodTimer = 95;
            f.chewTimer = 38;
            f.blush = 1;
            f.hopHeight = 7;
            f.squishVel = -0.2;
            spawnSpark((p.x + f.x) / 2, Math.min(p.y, f.y) - p.r * 0.85, 'heart', '#ff7eb6', 0, -1.0, 10);
          }
        }
      }
    } else if (isHolding) {
      // 2. Circle joyfully around the hold-to-gather starlight halo!
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      p.mood = 'happy';
      p.moodTimer = 40;
      if (d > 82) {
        p.vx += (dx / d) * 0.08;
        p.vy += (dy / d) * 0.08;
      } else {
        // Joyful carousel orbit synced to the music!
        const orbit = 0.068 + liveBeat.beatPulse * 0.025;
        p.vx += (-dy / d) * orbit;
        p.vy += (dx / d) * orbit;
      }
    } else if (p.mood === 'sleepy') {
      // Gentle floating sleep drift
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.vy += Math.sin(time * 1.4 + p.bobPhase) * 0.012;
    } else {
      // 3. Real Multi-Pet Playing Choreography: Tag, Bubble Keepy-Uppy, Circle Dance!
      p.playTimer--;
      if (p.playTimer <= 0) {
        p.playTimer = 180 + Math.floor(Math.random() * 240);
        const others = pets.filter(o => o.id !== p.id && o.mood !== 'sleepy' && o.ridingId === null && o.act === 'none');
        const roll = Math.random();
        if (roll < 0.34 && bubbles.length > 0) {
          // Bubble Keepy-Uppy Volleyball!
          const b = bubbles[Math.floor(Math.random() * bubbles.length)];
          p.playMode = 'bubble_play';
          p.targetBubbleId = b.id;
          p.playTargetId = null;
          p.mood = 'playful';
          p.moodTimer = 140;
        } else if (roll < 0.68 && others.length > 0) {
          // Playful Tag Chase!
          const tgt = others[Math.floor(Math.random() * others.length)];
          p.playMode = 'tag';
          p.playTargetId = tgt.id;
          p.mood = 'playful';
          p.moodTimer = 140;
        } else if (roll < 0.9 && others.length > 0) {
          // Ring-Around-the-Rosie Carousel Circle Dance with a friend!
          const buddy = others[Math.floor(Math.random() * others.length)];
          const cx = clamp((p.x + buddy.x) * 0.5, 110, W - 110);
          const cy = clamp((p.y + buddy.y) * 0.5, 110, H - 110);
          p.playMode = 'circle';
          p.circleX = cx;
          p.circleY = cy;
          p.circleAngle = Math.atan2(p.y - cy, p.x - cx);
          p.mood = 'happy';
          p.moodTimer = 160;
          buddy.playMode = 'circle';
          buddy.circleX = cx;
          buddy.circleY = cy;
          buddy.circleAngle = p.circleAngle + Math.PI;
          buddy.playTimer = p.playTimer;
          buddy.mood = 'happy';
          buddy.moodTimer = 160;
        } else {
          p.playMode = 'wander';
          p.playTargetId = null;
          p.targetBubbleId = null;
        }
      }

      if (p.playMode === 'bubble_play') {
        const b = bubbles.find(bb => bb.id === p.targetBubbleId && bb.popping === 0);
        if (b) {
          const dx = b.x - p.x;
          const dy = b.y + b.r * 0.7 - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const push = 0.055 + Math.max(0, Math.sin(p.strokePhase)) * 0.03;
          p.vx += (dx / d) * push;
          p.vy += (dy / d) * push;
          // BONK the bubble playfully upward!
          if (d < p.r + b.r + 6) {
            b.vy = -1.85 - Math.random() * 0.65;
            b.vx = (Math.random() - 0.5) * 1.9;
            p.squishVel = -0.28;
            p.hopHeight = 10;
            p.mood = 'happy';
            p.moodTimer = 70;
            p.playMode = 'wander';
            impactBursts.push({ x: b.x, y: b.y + b.r * 0.5, r: b.r * 0.9, life: 0.9, color: '#ffffff' });
            audio.playPop(1.08);
          }
        } else {
          p.playMode = 'wander';
        }
      } else if (p.playMode === 'circle') {
        // Synchronized joyful swimming carousel dance!
        p.circleAngle += 0.036 + liveBeat.beatPulse * 0.018;
        const rad = Math.min(72, Math.min(W, H) * 0.16);
        const tx = p.circleX + Math.cos(p.circleAngle) * rad;
        const ty = p.circleY + Math.sin(p.circleAngle) * rad;
        p.vx += (tx - p.x) * 0.016;
        p.vy += (ty - p.y) * 0.016;
        if (Math.random() < 0.025) {
          spawnSpark(p.x, p.y - p.r * 0.9, 'note', Math.random() < 0.5 ? '#ff7eb6' : '#a78bfa', (Math.random() - 0.5) * 0.5, -1.1, 7.5);
        }
      } else if (p.playMode === 'tag' && p.playTargetId !== null) {
        const target = pets.find(o => o.id === p.playTargetId);
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const strokeBoost = 0.048 + Math.max(0, Math.sin(p.strokePhase)) * 0.038;
          p.vx += (dx / d) * strokeBoost;
          p.vy += (dy / d) * strokeBoost;
          // TAG! Hitstop micro-freeze + comic burst + giggle + role swap!
          if (d < p.r + target.r + 8 && p.tagCooldown === 0) {
            p.tagCooldown = 140;
            target.tagCooldown = 90;
            p.hitstop = 3;
            target.hitstop = 4;
            target.surpriseTimer = 38;
            target.mood = 'boop';
            target.moodTimer = 70;
            target.squishVel = -0.32;
            p.squishVel = -0.24;
            // Bounce apart cleanly!
            const nx = dx / d;
            const ny = dy / d;
            p.vx -= nx * 1.4;
            p.vy -= ny * 1.4;
            target.vx += nx * 1.9;
            target.vy += ny * 1.9;
            // Swap who's "IT"!
            target.playMode = 'tag';
            target.playTargetId = p.id;
            target.playTimer = 180;
            p.playMode = 'wander';
            p.playTargetId = null;
            impactBursts.push({ x: (p.x + target.x) * 0.5, y: (p.y + target.y) * 0.5, r: 24, life: 1, color: '#ff85b8' });
            spawnSpark((p.x + target.x) * 0.5, (p.y + target.y) * 0.5 - 12, 'heart', '#ff7eb6', 0, -1.2, 8.5);
            audio.playGiggle();
          }
        } else {
          p.playMode = 'wander';
        }
      } else {
        // Real graceful figure-8 swimming glide (pulses forward on species stroke!)
        const swimKick = 0.014 + Math.max(0, Math.sin(p.strokePhase)) * 0.018;
        p.vx += Math.sin(time * 0.55 + p.bobPhase) * swimKick;
        p.vy += Math.cos(time * 0.45 + p.earPhase) * swimKick;
      }
    }

    // Pet-to-pet trampoline belly-boop bounce & rare piggyback surprise!
    for (const o of pets) {
      if (o.id <= p.id || o.dragged || o.ridingId !== null || p.ridingId !== null) continue;
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = p.r + o.r - 4;
      if (d < minD) {
        const nx = dx / d;
        const ny = dy / d;
        const relSpd = Math.hypot(p.vx - o.vx, p.vy - o.vy);
        const push = (minD - d) * 0.085 + (relSpd > 0.8 ? 0.35 : 0);
        p.vx -= nx * push;
        p.vy -= ny * push;
        o.vx += nx * push;
        o.vy += ny * push;

        if (relSpd > 0.9 || Math.random() < 0.02) {
          p.squishVel = -0.26;
          o.squishVel = -0.26;
          p.hopHeight = Math.max(p.hopHeight, 5);
          o.hopHeight = Math.max(o.hopHeight, 5);
          p.blush = Math.max(p.blush, 0.85);
          o.blush = Math.max(o.blush, 0.85);
          if (relSpd > 1.2) {
            impactBursts.push({ x: (p.x + o.x) / 2, y: (p.y + o.y) / 2, r: 18, life: 0.9, color: '#ffffff' });
          }
          spawnSpark((p.x + o.x) / 2, (p.y + o.y) / 2 - p.r * 0.5, 'heart', '#ff85b8', (Math.random() - 0.5) * 0.6, -1.1, 7.5);
          if (Math.random() < 0.4) audio.playBloop(1.1);
        }

        // Rare adorable piggyback float!
        if (p.riderId === null && o.riderId === null && p.mood !== 'sleepy' && o.mood !== 'sleepy' && Math.random() < 0.0028) {
          const host = p.r >= o.r ? p : o;
          const rider = host === p ? o : p;
          host.riderId = rider.id;
          rider.ridingId = host.id;
          rider.rideTimer = 240 + Math.floor(Math.random() * 180);
          spawnHeartBurst(host.x, host.y - host.r, 4);
          audio.playBloop(1.25);
        }
      }
    }

    // Silent comforting companionship: if you rest gently nearby, friends drift quietly closer to keep you company
    if (pointer.active && !pointer.down && !targetTreat && p.mood !== 'sleepy' && p.playMode === 'wander') {
      const pdx = pointer.x - p.x;
      const pdy = pointer.y - p.y;
      const pd = Math.hypot(pdx, pdy) || 1;
      if (pd > p.r * 2.4 && pd < Math.min(W, H) * 0.28) {
        p.vx += (pdx / pd) * 0.012;
        p.vy += (pdy / pd) * 0.012;
        p.blush = Math.max(p.blush, 0.35);
      }
    }

    // Playful bubble bonk when brushing past a soap bubble (pop rarely so bubbles bounce longer!)
    for (const b of bubbles) {
      if (b.popping === 0 && Math.hypot(b.x - p.x, b.y - p.y) < p.r + b.r * 0.55) {
        if (Math.random() < 0.015) {
          popBubble(b);
          p.mood = 'happy';
          p.moodTimer = 75;
          p.squishVel = -0.14;
        } else {
          // Gentle elastic bubble bounce!
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx += (dx / d) * 0.18;
          b.vy += (dy / d) * 0.18 - 0.05;
        }
      }
    }

    // Smooth swimming speed clamp + gentle helium drag
    const spd = Math.hypot(p.vx, p.vy);
    const maxSpd = p.mood === 'chomp' || isHolding ? 2.6 : p.playMode === 'tag' || p.playMode === 'bubble_play' ? 2.15 : p.playMode === 'circle' ? 1.85 : 1.15;
    if (spd > maxSpd) {
      p.vx = (p.vx / spd) * maxSpd;
      p.vy = (p.vy / spd) * maxSpd;
    }
    p.vx *= 0.972;
    p.vy *= 0.972;
    p.x += p.vx;
    p.y += p.vy + Math.sin(p.strokePhase * 0.8 + p.bobPhase) * 0.28;

    if (Math.abs(p.vx) > 0.16) p.facing = p.vx > 0 ? 1 : -1;

    // Soft pillowy screen edges
    const margin = p.r + 16;
    if (p.x < margin) {
      p.x = margin;
      p.vx = Math.abs(p.vx) * 0.65 + 0.18;
      p.squishVel = -0.11;
    }
    if (p.x > W - margin) {
      p.x = W - margin;
      p.vx = -Math.abs(p.vx) * 0.65 - 0.18;
      p.squishVel = -0.11;
    }
    if (p.y < margin + 12) {
      p.y = margin + 12;
      p.vy = Math.abs(p.vy) * 0.65 + 0.18;
      p.squishVel = -0.11;
    }
    if (p.y > H - margin) {
      p.y = H - margin;
      p.vy = -Math.abs(p.vy) * 0.65 - 0.18;
      p.squishVel = -0.11;
    }
  }
}

// ============================================================
// CARTOON EPISODE EVENTS DIRECTOR & RENDERERS
// ============================================================

function popGiantRideBubble() {
  if (!bubbleRide.active) return;
  const rider = pets.find(p => p.id === bubbleRide.petId);
  if (rider) {
    rider.mood = 'happy';
    rider.moodTimer = 140;
    rider.surpriseTimer = 36;
    rider.vy = -1.6;
    rider.squishVel = -0.3;
  }
  ripples.push({ x: bubbleRide.x, y: bubbleRide.y, r: bubbleRide.r * 0.6, maxR: bubbleRide.r * 2.8, alpha: 0.9, rainbow: true });
  impactBursts.push({ x: bubbleRide.x, y: bubbleRide.y, r: bubbleRide.r * 1.15, life: 1, color: '#ffffff' });
  spawnHeartBurst(bubbleRide.x, bubbleRide.y, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    spawnSpark(bubbleRide.x + Math.cos(a) * bubbleRide.r * 0.7, bubbleRide.y + Math.sin(a) * bubbleRide.r * 0.7, 'star', `hsl(${i * 45}, 95%, 80%)`, Math.cos(a) * 2.2, Math.sin(a) * 2.2 - 0.8, 7);
  }
  audio.playPop(0.85);
  audio.playGiggle();
  bubbleRide.active = false;
  bubbleRide.petId = null;
  activeEvent = 'none';
  nextEventTimer = 460 + Math.floor(Math.random() * 260);
}

function startCartoonEvent(forced?: EventKind) {
  const order: EventKind[] = ['peekaboo', 'trampoline', 'conga', 'bubble_ride'];
  const kind = forced ?? order[eventCursor++ % order.length];
  activeEvent = kind;

  if (kind === 'peekaboo') {
    const sides: ('bottom' | 'left' | 'right')[] = ['bottom', 'left', 'right'];
    const side = sides[Math.floor(Math.random() * sides.length)];
    const spPool: PetSpecies[] = ['kitty', 'bunny', 'bear', 'duck', 'sheep', 'axolotl'];
    screenPeek.active = true;
    screenPeek.side = side;
    screenPeek.species = spPool[Math.floor(Math.random() * spPool.length)];
    screenPeek.colorIdx = Math.floor(Math.random() * 7);
    screenPeek.progress = 0;
    screenPeek.timer = 175;
    screenPeek.phase = 'peek';
    screenPeek.r = clamp(Math.min(W, H) * (isMobile() ? 0.25 : 0.22), 92, 175);
    screenPeek.boopSquish = 0;
    screenPeek.boopSquishVel = 0;
    screenPeek.smudged = false;
    screenPeek.boopedByUser = false;
    audio.playWhistle();
  } else if (kind === 'trampoline') {
    jellyDome.active = true;
    jellyDome.x = W * 0.5;
    jellyDome.rx = clamp(W * (isMobile() ? 0.34 : 0.16), 115, 200);
    jellyDome.ry = jellyDome.rx * 0.52;
    jellyDome.y = H - jellyDome.ry * 0.9;
    jellyDome.rise = 0;
    jellyDome.timer = 520;
    jellyDome.wobble = 0;
    jellyDome.wobbleVel = 0.22;
    jellyDome.hue = [330, 275, 195, 35][Math.floor(Math.random() * 4)];
    audio.playBoing();
    for (const p of pets) {
      if (p.mood !== 'sleepy') {
        p.surpriseTimer = 26;
        p.mood = 'happy';
        p.moodTimer = 110;
      }
    }
  } else if (kind === 'conga') {
    const candidates = pets.filter(p => !p.dragged && p.ridingId === null && p.mood !== 'sleepy');
    const count = Math.min(candidates.length, isMobile() ? 4 : 5);
    if (count < 2) {
      activeEvent = 'none';
      nextEventTimer = 200;
      return;
    }
    conga.active = true;
    conga.ids = candidates.slice(0, count).map(p => p.id);
    conga.timer = 440;
    conga.phase = 0;
    conga.dir = Math.random() < 0.5 ? 1 : -1;
    audio.playWhistle();
  } else if (kind === 'bubble_ride') {
    const rider = pets.find(p => !p.dragged && p.ridingId === null);
    if (!rider) {
      activeEvent = 'none';
      nextEventTimer = 200;
      return;
    }
    bubbleRide.active = true;
    bubbleRide.petId = rider.id;
    bubbleRide.r = rider.r * 1.95;
    bubbleRide.x = W * (0.25 + Math.random() * 0.5);
    bubbleRide.y = H + bubbleRide.r;
    bubbleRide.vx = (Math.random() < 0.5 ? 1 : -1) * 0.65;
    bubbleRide.vy = -0.68;
    bubbleRide.phase = 0;
    bubbleRide.timer = 520;
    rider.mood = 'happy';
    rider.moodTimer = 200;
    audio.playChime(0.4);
  }
}

function updateCartoonEvents() {
  if (activeEvent === 'none') {
    nextEventTimer--;
    if (nextEventTimer <= 0) {
      startCartoonEvent();
    }
  }

  // 1. Update Peek-a-Boo Jump-Scare
  if (screenPeek.active) {
    screenPeek.timer--;
    screenPeek.boopSquishVel += -screenPeek.boopSquish * 0.16;
    screenPeek.boopSquishVel *= 0.78;
    screenPeek.boopSquish = clamp(screenPeek.boopSquish + screenPeek.boopSquishVel, -0.18, 0.18);

    if (screenPeek.phase === 'peek') {
      screenPeek.progress = lerp(screenPeek.progress, 0.42, 0.08);
      if (screenPeek.timer < 128) {
        // Surprise BOOP right against the glass!!
        screenPeek.phase = 'boop';
        screenPeek.boopSquishVel = -0.34;
        audio.playPeekaboo();
        // Little background friends get hilariously startled!
        for (const p of pets) {
          if (p.mood !== 'sleepy') {
            p.surpriseTimer = 38;
            p.mood = 'boop';
            p.moodTimer = 46;
            p.squishVel = -0.2;
          }
        }
      }
    } else if (screenPeek.phase === 'boop') {
      screenPeek.progress = lerp(screenPeek.progress, 1.0, 0.26);
      if (!screenPeek.smudged && screenPeek.progress > 0.85) {
        screenPeek.smudged = true;
        smudges.push({ x: screenPeek.x, y: screenPeek.y + screenPeek.r * 0.08, r: screenPeek.r * 0.28, life: 1 });
        impactBursts.push({ x: screenPeek.x, y: screenPeek.y, r: screenPeek.r * 0.95, life: 1, color: '#ff9ec8' });
        spawnHeartBurst(screenPeek.x, screenPeek.y - screenPeek.r * 0.55, 6);
      }
      if (screenPeek.timer < 38) {
        screenPeek.phase = 'out';
      }
    } else {
      screenPeek.progress = lerp(screenPeek.progress, 0, 0.14);
      if (screenPeek.timer <= 0 || screenPeek.progress < 0.03) {
        screenPeek.active = false;
        activeEvent = 'none';
        nextEventTimer = 260 + Math.floor(Math.random() * 140);
      }
    }

    const r = screenPeek.r;
    if (screenPeek.side === 'bottom') {
      screenPeek.x = W * 0.5;
      screenPeek.y = lerp(H + r * 1.35, H - r * 0.9, screenPeek.progress);
    } else if (screenPeek.side === 'left') {
      screenPeek.x = lerp(-r * 1.35, r * 0.72, screenPeek.progress);
      screenPeek.y = H * 0.52;
    } else {
      screenPeek.x = lerp(W + r * 1.35, W - r * 0.72, screenPeek.progress);
      screenPeek.y = H * 0.52;
    }
  }

  // 2. Update Giant Jelly Trampoline Dome
  if (jellyDome.active) {
    jellyDome.timer--;
    const targetRise = jellyDome.timer < 55 ? 0 : 1;
    jellyDome.rise = lerp(jellyDome.rise, targetRise, 0.08);
    jellyDome.wobbleVel += -jellyDome.wobble * 0.15;
    jellyDome.wobbleVel *= 0.84;
    jellyDome.wobble = clamp(jellyDome.wobble + jellyDome.wobbleVel, -0.22, 0.22);
    jellyDome.y = H - jellyDome.ry * 0.78 * jellyDome.rise + (1 - jellyDome.rise) * jellyDome.ry * 1.4;

    // Guide nearby pets to gleefully leap & bounce off the giant jelly!
    if (jellyDome.rise > 0.7) {
      for (const p of pets) {
        if (p.dragged || p.ridingId !== null || p.mood === 'sleepy') continue;
        const dx = jellyDome.x - p.x;
        const topY = jellyDome.y - jellyDome.ry * 0.92;
        if (Math.abs(dx) < jellyDome.rx * 1.65) {
          p.vx += dx * 0.0022;
          p.vy += 0.045; // playful gravity toward trampoline!
          if (Math.abs(dx) < jellyDome.rx * 0.95 && p.y + p.r > topY && p.y < jellyDome.y + 10 && p.vy > 0) {
            p.y = topY - p.r;
            p.vy = -4.2 - Math.random() * 1.4;
            p.vx += (Math.random() - 0.5) * 1.6;
            p.squishVel = -0.32;
            p.mood = 'happy';
            p.moodTimer = 90;
            jellyDome.wobbleVel += 0.26;
            impactBursts.push({ x: p.x, y: topY, r: p.r * 0.85, life: 0.9, color: '#ffffff' });
            spawnSpark(p.x, topY - 12, 'heart', '#ff85b8', (Math.random() - 0.5) * 0.8, -1.4, 8);
            if (Math.random() < 0.7) audio.playBoing();
          }
        }
      }
    }

    if (jellyDome.timer <= 0) {
      jellyDome.active = false;
      activeEvent = 'none';
      nextEventTimer = 260 + Math.floor(Math.random() * 140);
    }
  }

  // 3. Update Dancing Conga Train!
  if (conga.active) {
    conga.timer--;
    conga.phase += 0.045 + liveBeat.beatPulse * 0.015;
    const headX = W * 0.5 + Math.sin(conga.phase * 0.55) * W * 0.34 * conga.dir;
    const headY = H * 0.5 + Math.sin(conga.phase * 1.1) * H * 0.2;
    conga.ids.forEach((id, i) => {
      const p = pets.find(pp => pp.id === id);
      if (!p || p.dragged) return;
      const lag = i * 0.34;
      const tx = W * 0.5 + Math.sin((conga.phase - lag) * 0.55) * W * 0.34 * conga.dir;
      const ty = H * 0.5 + Math.sin((conga.phase - lag) * 1.1) * H * 0.2;
      p.x = lerp(p.x, tx, 0.14);
      p.y = lerp(p.y, ty, 0.14);
      p.facing = Math.cos((conga.phase - lag) * 0.55) * conga.dir >= 0 ? 1 : -1;
      p.mood = 'happy';
      p.moodTimer = 25;
      p.blush = 0.85;
      if (i === 0 && Math.random() < 0.06) {
        spawnSpark(headX, headY - p.r * 0.9, 'note', '#ff7eb6', (Math.random() - 0.5) * 0.7, -1.2, 8.5);
      }
    });
    if (conga.timer <= 0) {
      conga.active = false;
      activeEvent = 'none';
      nextEventTimer = 260 + Math.floor(Math.random() * 140);
    }
  }

  // 4. Update Giant Soap Bubble Ride!
  if (bubbleRide.active) {
    bubbleRide.timer--;
    bubbleRide.phase += 0.035;
    bubbleRide.x += bubbleRide.vx + Math.sin(bubbleRide.phase) * 0.35;
    bubbleRide.y += bubbleRide.vy;
    if (bubbleRide.x < bubbleRide.r + 30) bubbleRide.vx = Math.abs(bubbleRide.vx);
    if (bubbleRide.x > W - bubbleRide.r - 30) bubbleRide.vx = -Math.abs(bubbleRide.vx);

    const rider = pets.find(p => p.id === bubbleRide.petId);
    if (rider && !rider.dragged) {
      rider.x = lerp(rider.x, bubbleRide.x, 0.28);
      rider.y = lerp(rider.y, bubbleRide.y + 4, 0.28);
      rider.mood = 'happy';
      rider.moodTimer = 25;
      rider.blush = 0.9;
    }

    if (bubbleRide.y < bubbleRide.r + 20 || bubbleRide.timer <= 0) {
      popGiantRideBubble();
    }
  }

  // Fade translucent glass nose-boop smudges softly
  for (let i = smudges.length - 1; i >= 0; i--) {
    smudges[i].life -= 0.008;
    if (smudges[i].life <= 0) smudges.splice(i, 1);
  }
}

function drawJellyDome() {
  if (!jellyDome.active) return;
  const rx = jellyDome.rx * (1 + jellyDome.wobble + liveBeat.beatPulse * 0.04);
  const ry = jellyDome.ry * (1 - jellyDome.wobble * 0.9 + liveBeat.beatPulse * 0.03);
  const x = jellyDome.x;
  const y = jellyDome.y;

  ctx.save();
  ctx.translate(x, y);

  // Soft pillow shadow
  ctx.fillStyle = 'rgba(130, 80, 155, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, ry * 0.35, rx * 1.05, ry * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Translucent glossy giant pudding jelly dome!
  const jg = ctx.createRadialGradient(-rx * 0.28, -ry * 0.65, rx * 0.08, 0, -ry * 0.15, rx * 1.15);
  jg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  jg.addColorStop(0.32, `hsla(${jellyDome.hue}, 96%, 80%, 0.78)`);
  jg.addColorStop(0.85, `hsla(${(jellyDome.hue + 20) % 360}, 92%, 68%, 0.84)`);
  jg.addColorStop(1, `hsla(${(jellyDome.hue + 35) % 360}, 85%, 60%, 0.9)`);
  ctx.fillStyle = jg;
  ctx.strokeStyle = currentTheme().outline;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-rx, ry * 0.28);
  ctx.bezierCurveTo(-rx * 1.02, -ry * 1.08, rx * 1.02, -ry * 1.08, rx, ry * 0.28);
  ctx.quadraticCurveTo(0, ry * 0.48, -rx, ry * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream whipped topping ridge at the base
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(i * rx * 0.25, ry * 0.26, ry * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big glossy jelly window highlight!
  drawGlossHighlight(-rx * 0.36, -ry * 0.44, rx * 0.26, ry * 0.16, -0.35, 0.78);
  drawGlossHighlight(-rx * 0.1, -ry * 0.62, rx * 0.08, ry * 0.06, -0.2, 0.85);
  // Happy cute tiny face on the giant jelly trampoline too!!
  drawBlush(-rx * 0.36, -ry * 0.02, rx * 0.12, 0.5);
  drawBlush(rx * 0.36, -ry * 0.02, rx * 0.12, 0.5);
  drawCartoonEyes(Math.abs(jellyDome.wobble) > 0.06 ? 'happy' : 'chill', 0, rx * 0.22, -ry * 0.16, rx * 0.085, currentTheme().outline, currentTheme().iris);
  drawCuteMouth('happy', 0, -ry * 0.02, rx * 0.5, currentTheme().outline, false);

  ctx.restore();
}

function drawBubbleRideOverlay() {
  if (!bubbleRide.active) return;
  const r = bubbleRide.r * (1 + Math.sin(bubbleRide.phase * 2) * 0.03 + liveBeat.beatPulse * 0.025);
  ctx.save();
  ctx.translate(bubbleRide.x, bubbleRide.y);
  const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  bg.addColorStop(0, 'rgba(255,255,255,0.45)');
  bg.addColorStop(0.65, `hsla(${(time * 36) % 360}, 95%, 86%, 0.16)`);
  bg.addColorStop(1, `hsla(${(time * 36 + 120) % 360}, 96%, 80%, 0.55)`);
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Crisp glass crescent reflection
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();
}

function drawSmudges() {
  for (const s of smudges) {
    ctx.save();
    ctx.globalAlpha = s.life * 0.34;
    const g = ctx.createRadialGradient(s.x, s.y, s.r * 0.15, s.x, s.y, s.r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.65, 'rgba(240,235,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawScreenPeek(theme: HeliumTheme) {
  if (!screenPeek.active) return;
  const dummy: JellyPet = {
    id: -1,
    species: screenPeek.species,
    accessory: screenPeek.species === 'bunny' ? 'bow' : screenPeek.species === 'sheep' ? 'star' : 'none',
    x: screenPeek.x,
    y: screenPeek.y,
    vx: 0,
    vy: 0,
    r: screenPeek.r,
    colorIdx: screenPeek.colorIdx,
    squish: screenPeek.boopSquish + (screenPeek.phase === 'boop' ? 0.08 : 0),
    squishVel: 0,
    tilt: screenPeek.side === 'left' ? 0.35 : screenPeek.side === 'right' ? -0.35 : Math.sin(time * 5) * 0.07,
    tiltVel: 0,
    bobPhase: 0,
    earPhase: 0,
    mood: screenPeek.boopedByUser ? 'happy' : screenPeek.phase === 'peek' ? 'chill' : 'boop',
    moodTimer: 100,
    blush: 1,
    blinkTimer: 99,
    playTargetId: null,
    playTimer: 0,
    napTimer: 999,
    bubbleTimer: 999,
    facing: screenPeek.side === 'right' ? -1 : 1,
    riderId: null,
    ridingId: null,
    rideTimer: 0,
    dragged: false,
    lastPetTime: 0,
    act: 'none',
    actTimer: 0,
    actCooldown: 999,
    spinAngle: 0,
    surpriseTimer: screenPeek.phase === 'boop' && !screenPeek.boopedByUser ? 24 : 0,
    strokePhase: time * 4,
    playMode: 'wander',
    circleAngle: 0,
    circleX: 0,
    circleY: 0,
    targetBubbleId: null,
    chewTimer: 0,
    tagCooldown: 0,
    hitstop: 0,
    hopHeight: 0
  };
  drawJellyPet(dummy, theme);
}

// Main animation loop
function animate() {
  time += 0.016;
  liveBeat = audio.getBeatState();
  if (themeBlend < 1) {
    themeBlend = Math.min(1, themeBlend + 0.03);
  }

  drawBackground();
  drawPetals();
  drawBubbles();
  drawJellyDome();
  drawTreats(currentTheme());

  updatePets();
  updateCartoonEvents();

  // Draw host pets first, riders on top so piggyback looks crystal clear!
  const sorted = [...pets].sort((a, b) => {
    const ar = a.ridingId !== null ? 1 : 0;
    const br = b.ridingId !== null ? 1 : 0;
    if (ar !== br) return ar - br;
    return a.y - b.y;
  });
  const theme = currentTheme();
  for (const p of sorted) {
    drawJellyPet(p, theme);
  }

  drawBubbleRideOverlay();
  drawSmudges();
  drawScreenPeek(theme);
  drawSparksAndRipples();

  requestAnimationFrame(animate);
}

updateThemeMeta();
animate();
