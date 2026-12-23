import './style.css';
import { CalmAudio } from './audio';

interface JellyTheme {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  blobColors: [number, number, number][];
  petColors: [number, number, number][];
  accent: string;
}

const THEMES: JellyTheme[] = [
  {
    // Dreamy Berry & Sky Jelly
    bgTop: '#0b0618',
    bgMid: '#120a26',
    bgBottom: '#08182e',
    blobColors: [
      [244, 114, 182],
      [167, 139, 250],
      [103, 232, 249],
      [251, 146, 60]
    ],
    petColors: [
      [255, 166, 209],
      [165, 243, 252],
      [196, 181, 253],
      [254, 240, 138],
      [134, 239, 172],
      [253, 186, 116]
    ],
    accent: '244, 114, 182'
  },
  {
    // Matcha & Mint Mochi Jelly
    bgTop: '#041210',
    bgMid: '#071f1b',
    bgBottom: '#0a1829',
    blobColors: [
      [52, 211, 153],
      [94, 234, 212],
      [167, 243, 208],
      [125, 211, 252]
    ],
    petColors: [
      [167, 243, 208],
      [103, 232, 249],
      [254, 240, 138],
      [251, 207, 232],
      [196, 181, 253],
      [110, 231, 183]
    ],
    accent: '52, 211, 153'
  },
  {
    // Peach Soda & Mango Pudding
    bgTop: '#160910',
    bgMid: '#240f19',
    bgBottom: '#130b24',
    blobColors: [
      [251, 146, 60],
      [244, 114, 182],
      [253, 224, 71],
      [192, 132, 252]
    ],
    petColors: [
      [253, 186, 116],
      [255, 166, 209],
      [254, 240, 138],
      [196, 181, 253],
      [165, 243, 252],
      [252, 165, 165]
    ],
    accent: '251, 146, 60'
  },
  {
    // Midnight Gummy Aurora
    bgTop: '#040614',
    bgMid: '#0b102b',
    bgBottom: '#140924',
    blobColors: [
      [56, 189, 248],
      [192, 132, 252],
      [244, 114, 182],
      [52, 211, 153]
    ],
    petColors: [
      [125, 211, 252],
      [216, 180, 254],
      [249, 168, 212],
      [110, 231, 183],
      [253, 224, 71],
      [253, 186, 116]
    ],
    accent: '125, 211, 252'
  }
];

type PetSpecies = 'mochi_cat' | 'pudding_bear' | 'axolotl' | 'star_bunny' | 'crown_octo' | 'duck_mochi';
type PetMood = 'chill' | 'happy' | 'boop' | 'sleepy' | 'playful';

interface BgJellyBlob {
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

interface JellyPet {
  id: number;
  species: PetSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  colorIdx: number;
  squish: number;
  squishVel: number;
  tilt: number;
  hopPhase: number;
  mood: PetMood;
  moodTimer: number;
  blinkTimer: number;
  playTargetId: number | null;
  playTimer: number;
  napTimer: number;
  facing: number;
}

interface JellyTreat {
  x: number;
  y: number;
  vy: number;
  r: number;
  colorIdx: number;
  phase: number;
  eaten: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  thick?: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'heart' | 'star' | 'note' | 'zzz' | 'dot';
  color: string;
}

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const audio = new CalmAudio();

let W = Math.max(window.innerWidth, document.documentElement.clientWidth || 0);
let H = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
let dpr = Math.min(2, window.devicePixelRatio || 1);
let themeIdx = Math.floor(Math.random() * THEMES.length);
let lastTapTime = 0;
let nextPetId = 1;

const pointer = {
  x: W * 0.5,
  y: H * 0.5,
  px: W * 0.5,
  py: H * 0.5,
  vx: 0,
  vy: 0,
  active: false,
  down: false,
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

// Giant glossy background jelly blobs
const bgBlobs: BgJellyBlob[] = Array.from({ length: 7 }, (_, i) => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 0.35,
  vy: (Math.random() - 0.5) * 0.35,
  r: Math.min(W, H) * (0.16 + Math.random() * 0.14),
  phase: Math.random() * Math.PI * 2,
  speed: 0.008 + Math.random() * 0.008,
  colorIdx: i % 4,
  wobble: 0,
  wobbleVel: 0
}));

const SPECIES: PetSpecies[] = ['mochi_cat', 'pudding_bear', 'axolotl', 'star_bunny', 'crown_octo', 'duck_mochi'];

function createPet(x: number, y: number, species?: PetSpecies, r?: number): JellyPet {
  const chosen = species || SPECIES[Math.floor(Math.random() * SPECIES.length)];
  return {
    id: nextPetId++,
    species: chosen,
    x,
    y,
    vx: (Math.random() - 0.5) * 1.1,
    vy: (Math.random() - 0.5) * 0.9,
    r: r || (22 + Math.random() * 11),
    colorIdx: Math.floor(Math.random() * 6),
    squish: 0,
    squishVel: -0.25,
    tilt: 0,
    hopPhase: Math.random() * Math.PI * 2,
    mood: 'chill',
    moodTimer: 0,
    blinkTimer: 60 + Math.floor(Math.random() * 160),
    playTargetId: null,
    playTimer: 90 + Math.floor(Math.random() * 200),
    napTimer: 400 + Math.floor(Math.random() * 700),
    facing: Math.random() < 0.5 ? -1 : 1
  };
}

const pets: JellyPet[] = Array.from({ length: 12 }, (_, i) =>
  createPet(
    W * (0.12 + Math.random() * 0.76),
    H * (0.15 + Math.random() * 0.7),
    SPECIES[i % SPECIES.length]
  )
);

const treats: JellyTreat[] = Array.from({ length: 5 }, () => ({
  x: W * (0.15 + Math.random() * 0.7),
  y: H * (0.15 + Math.random() * 0.7),
  vy: 0,
  r: 7 + Math.random() * 3,
  colorIdx: Math.floor(Math.random() * 6),
  phase: Math.random() * Math.PI * 2,
  eaten: false
}));

const ripples: Ripple[] = [];
const sparks: Spark[] = [];

function spawnSparks(
  x: number,
  y: number,
  count: number,
  color: string,
  kind: Spark['kind'] = 'heart'
) {
  for (let i = 0; i < count; i++) {
    sparks.push({
      x: x + (Math.random() - 0.5) * 22,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -0.75 - Math.random() * 1.25,
      life: 1,
      kind,
      color
    });
  }
  if (sparks.length > 130) sparks.splice(0, sparks.length - 130);
}

function spawnRipple(x: number, y: number, maxR = 150, thick = false) {
  ripples.push({ x, y, r: 8, maxR, alpha: thick ? 0.85 : 0.6, thick });
  if (ripples.length > 30) ripples.shift();
}

function enterTrueFullscreen() {
  audio.unlock();
  if (!document.fullscreenElement) {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  }
}

function triggerPartyWave(x: number, y: number) {
  themeIdx = (themeIdx + 1) % THEMES.length;
  const theme = THEMES[themeIdx];
  spawnRipple(x, y, Math.max(W, H) * 0.75, true);
  audio.playBloomChord();

  for (const b of bgBlobs) {
    b.wobbleVel += 0.25;
  }
  for (const p of pets) {
    p.squishVel -= 0.48;
    p.vy -= 1.4;
    p.mood = 'happy';
    p.moodTimer = 110;
    const [r, g, b] = theme.petColors[p.colorIdx % theme.petColors.length];
    spawnSparks(p.x, p.y - p.r * 0.6, 3, `rgb(${r},${g},${b})`, 'star');
  }
  for (let i = 0; i < 4; i++) {
    if (treats.length < 12) {
      treats.push({
        x: W * (0.15 + Math.random() * 0.7),
        y: H * (0.15 + Math.random() * 0.7),
        vy: 0,
        r: 7 + Math.random() * 3,
        colorIdx: Math.floor(Math.random() * 6),
        phase: Math.random() * Math.PI * 2,
        eaten: false
      });
    }
  }
}

function interactAt(x: number, y: number, isClick: boolean) {
  const theme = THEMES[themeIdx];
  let hitPet = false;

  for (const b of bgBlobs) {
    if (Math.hypot(b.x - x, b.y - y) < b.r) {
      b.wobbleVel += isClick ? 0.18 : 0.04;
    }
  }

  for (const p of pets) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < p.r * 1.55) {
      hitPet = true;
      const [r, g, b] = theme.petColors[p.colorIdx % theme.petColors.length];
      if (isClick) {
        p.squishVel -= 0.55;
        p.vy -= 1.2;
        p.mood = 'boop';
        p.moodTimer = 85;
        p.napTimer = 500;
        spawnSparks(p.x, p.y - p.r * 0.6, 5, `rgb(${r},${g},${b})`, 'heart');
        audio.playBloop(1.1 + Math.random() * 0.35);
      } else if (p.mood !== 'happy') {
        p.squishVel -= 0.16;
        p.mood = 'happy';
        p.moodTimer = 70;
        p.napTimer = 450;
        spawnSparks(p.x, p.y - p.r * 0.7, 2, `rgb(${r},${g},${b})`, 'heart');
      }
    }
  }

  if (isClick && !hitPet) {
    // Drop a squishy glowing treat or occasionally pop a surprise baby pet!
    if (pets.length < 16 && Math.random() < 0.25) {
      const baby = createPet(x, y, undefined, 18 + Math.random() * 9);
      baby.squishVel = -0.5;
      baby.mood = 'happy';
      baby.moodTimer = 90;
      pets.push(baby);
      const [r, g, b] = theme.petColors[baby.colorIdx % theme.petColors.length];
      spawnSparks(x, y, 6, `rgb(${r},${g},${b})`, 'heart');
      audio.playBloop(1.4);
    } else if (treats.length < 14) {
      treats.push({
        x,
        y,
        vy: 0,
        r: 7 + Math.random() * 3.5,
        colorIdx: Math.floor(Math.random() * 6),
        phase: Math.random() * Math.PI * 2,
        eaten: false
      });
    }
  }
}

canvas.addEventListener('pointermove', (e) => {
  pointer.px = pointer.x;
  pointer.py = pointer.y;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.vx = pointer.x - pointer.px;
  pointer.vy = pointer.y - pointer.py;
  pointer.active = true;
  pointer.lastMove = performance.now();

  interactAt(e.clientX, e.clientY, false);

  if (Math.random() < 0.42) {
    const theme = THEMES[themeIdx];
    spawnSparks(e.clientX, e.clientY, 1, `rgb(${theme.accent})`, 'dot');
  }
});

canvas.addEventListener('pointerdown', (e) => {
  enterTrueFullscreen();
  const now = performance.now();
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  pointer.down = true;
  pointer.lastMove = now;

  if (now - lastTapTime < 280) {
    triggerPartyWave(e.clientX, e.clientY);
  } else {
    spawnRipple(e.clientX, e.clientY);
    audio.playChime(e.clientY / Math.max(1, H));
    interactAt(e.clientX, e.clientY, true);
  }
  lastTapTime = now;
});

window.addEventListener('pointerup', () => {
  pointer.down = false;
});

function drawBgJelly(theme: JellyTheme, time: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(0.5, theme.bgMid);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  for (const b of bgBlobs) {
    b.phase += b.speed;
    b.wobbleVel += -b.wobble * 0.08;
    b.wobbleVel *= 0.9;
    b.wobble += b.wobbleVel;

    b.x += b.vx;
    b.y += b.vy;
    if (b.x < b.r * 0.3 || b.x > W - b.r * 0.3) {
      b.vx *= -1;
      b.wobbleVel += 0.08;
    }
    if (b.y < b.r * 0.3 || b.y > H - b.r * 0.3) {
      b.vy *= -1;
      b.wobbleVel += 0.08;
    }

    const [r, g, bl] = theme.blobColors[b.colorIdx % theme.blobColors.length];
    const rx = b.r * (1 + Math.sin(b.phase) * 0.08 + b.wobble * 0.22);
    const ry = b.r * (1 - Math.sin(b.phase) * 0.08 - b.wobble * 0.22);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.sin(time * 0.0003 + b.phase) * 0.2);

    const blobGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, rx * 0.1, 0, 0, Math.max(rx, ry));
    blobGrad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.22)`);
    blobGrad.addColorStop(0.6, `rgba(${r}, ${g}, ${bl}, 0.09)`);
    blobGrad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
    ctx.fillStyle = blobGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle glossy gel highlight arc on the background jelly blob
    ctx.strokeStyle = `rgba(255, 255, 255, 0.06)`;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.18, -ry * 0.22, rx * 0.32, ry * 0.16, -0.45, Math.PI * 1.1, Math.PI * 1.75);
    ctx.stroke();

    ctx.restore();
  }
}

function updateAndDrawTreats(theme: JellyTheme) {
  for (let i = treats.length - 1; i >= 0; i--) {
    const t = treats[i];
    if (t.eaten) {
      treats.splice(i, 1);
      continue;
    }
    t.phase += 0.07;
    const bobY = t.y + Math.sin(t.phase) * 3;
    const [r, g, b] = theme.petColors[t.colorIdx % theme.petColors.length];

    const glow = ctx.createRadialGradient(t.x, bobY, 1, t.x, bobY, t.r * 2.4);
    glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.75)`);
    glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(t.x, bobY, t.r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.92)`;
    ctx.beginPath();
    ctx.arc(t.x, bobY, t.r, 0, Math.PI * 2);
    ctx.fill();

    // Glossy pearl shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.32, bobY - t.r * 0.32, t.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

function updatePetAI(p: JellyPet, theme: JellyTheme) {
  const [r, g, b] = theme.petColors[p.colorIdx % theme.petColors.length];

  if (p.moodTimer > 0) {
    p.moodTimer--;
    if (p.moodTimer === 0) p.mood = 'chill';
  }
  p.blinkTimer--;
  if (p.blinkTimer < -6) p.blinkTimer = 100 + Math.floor(Math.random() * 170);

  // Nap cycle
  p.napTimer--;
  if (p.napTimer <= 0 && p.mood === 'chill') {
    p.mood = 'sleepy';
    p.moodTimer = 240;
    p.napTimer = 600 + Math.floor(Math.random() * 700);
  }
  if (p.mood === 'sleepy' && Math.random() < 0.02) {
    spawnSparks(p.x + p.r * 0.4, p.y - p.r * 0.8, 1, 'rgba(226, 232, 240, 0.85)', 'zzz');
  }

  // Play tag cycle
  p.playTimer--;
  if (p.playTimer <= 0 && p.mood !== 'sleepy') {
    p.playTimer = 160 + Math.floor(Math.random() * 240);
    if (p.playTargetId === null && pets.length > 1 && Math.random() < 0.6) {
      const others = pets.filter((o) => o.id !== p.id && o.mood !== 'sleepy');
      if (others.length > 0) {
        const buddy = others[Math.floor(Math.random() * others.length)];
        p.playTargetId = buddy.id;
        p.mood = 'playful';
        p.moodTimer = 150;
        spawnSparks(p.x, p.y - p.r, 2, `rgb(${r},${g},${b})`, 'note');
      }
    } else {
      p.playTargetId = null;
    }
  }

  // 1. Seek nearest treat if awake
  let nearestTreat: JellyTreat | null = null;
  let nearestTreatDist = 260;
  if (p.mood !== 'sleepy') {
    for (const t of treats) {
      if (t.eaten) continue;
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (d < nearestTreatDist) {
        nearestTreatDist = d;
        nearestTreat = t;
      }
    }
  }

  if (nearestTreat) {
    const dx = nearestTreat.x - p.x;
    const dy = nearestTreat.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.vx += (dx / d) * 0.09;
    p.vy += (dy / d) * 0.09;
    if (d < p.r + nearestTreat.r) {
      nearestTreat.eaten = true;
      p.squishVel -= 0.45;
      p.mood = 'happy';
      p.moodTimer = 90;
      spawnSparks(p.x, p.y - p.r * 0.5, 6, `rgb(${r},${g},${b})`, 'heart');
      audio.playBloop(1.3);
    }
  } else if (pointer.down && pointer.active && p.mood !== 'sleepy') {
    // 2. Swim curiously toward held light orb
    const dx = pointer.x - p.x;
    const dy = pointer.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 48 && d < 420) {
      p.vx += (dx / d) * 0.065;
      p.vy += (dy / d) * 0.065;
    }
  } else if (p.playTargetId !== null && p.mood !== 'sleepy') {
    // 3. Play tag with buddy!
    const buddy = pets.find((o) => o.id === p.playTargetId);
    if (buddy) {
      const dx = buddy.x - p.x;
      const dy = buddy.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > p.r + buddy.r + 6) {
        p.vx += (dx / d) * 0.055;
        p.vy += (dy / d) * 0.055;
      }
    } else {
      p.playTargetId = null;
    }
  } else if (p.mood !== 'sleepy') {
    // 4. Gentle wandering / bunny hops
    p.hopPhase += p.species === 'star_bunny' ? 0.07 : 0.035;
    if (Math.random() < 0.02) {
      p.vx += (Math.random() - 0.5) * 0.45;
      p.vy += (Math.random() - 0.5) * 0.4;
    }
    if (p.species === 'star_bunny' && Math.sin(p.hopPhase) > 0.96) {
      p.vy -= 0.7;
      p.squishVel -= 0.22;
    }
  }

  // Pet-to-pet soft collision & affectionate nuzzle!
  for (const other of pets) {
    if (other.id <= p.id) continue;
    const dx = other.x - p.x;
    const dy = other.y - p.y;
    const d = Math.hypot(dx, dy) || 0.1;
    const minDist = p.r + other.r;
    if (d < minDist) {
      const overlap = (minDist - d) * 0.08;
      const nx = dx / d;
      const ny = dy / d;
      p.vx -= nx * overlap;
      p.vy -= ny * overlap;
      other.vx += nx * overlap;
      other.vy += ny * overlap;

      if (Math.abs(p.squishVel) < 0.1 && Math.abs(other.squishVel) < 0.1) {
        p.squishVel -= 0.24;
        other.squishVel -= 0.24;
        if (p.mood === 'sleepy') p.mood = 'happy';
        if (other.mood === 'sleepy') other.mood = 'happy';
        p.mood = 'happy';
        other.mood = 'happy';
        p.moodTimer = 70;
        other.moodTimer = 70;
        spawnSparks((p.x + other.x) * 0.5, (p.y + other.y) * 0.5 - 12, 2, `rgb(${r},${g},${b})`, 'heart');
        if (Math.random() < 0.35) audio.playBloop(1.0 + Math.random() * 0.4);
      }
    }
  }

  // Soft spring squish & motion damping
  p.squishVel += -p.squish * 0.18;
  p.squishVel *= 0.84;
  p.squish += p.squishVel;

  const damp = p.mood === 'sleepy' ? 0.94 : 0.975;
  p.vx *= damp;
  p.vy *= damp;

  const maxSpeed = nearestTreat || p.playTargetId ? 2.4 : 1.5;
  const spd = Math.hypot(p.vx, p.vy);
  if (spd > maxSpeed) {
    p.vx = (p.vx / spd) * maxSpeed;
    p.vy = (p.vy / spd) * maxSpeed;
  }

  if (Math.abs(p.vx) > 0.15) {
    p.facing = p.vx > 0 ? 1 : -1;
  }
  p.tilt += (p.vx * 0.08 - p.tilt) * 0.12;

  p.x += p.vx;
  p.y += p.vy;

  // Bouncy soft screen walls (so pets squish against screen edges!)
  const pad = p.r + 12;
  if (p.x < pad) {
    p.x = pad;
    p.vx = Math.abs(p.vx) * 0.8 + 0.3;
    p.squishVel += 0.25;
  } else if (p.x > W - pad) {
    p.x = W - pad;
    p.vx = -Math.abs(p.vx) * 0.8 - 0.3;
    p.squishVel += 0.25;
  }
  if (p.y < pad) {
    p.y = pad;
    p.vy = Math.abs(p.vy) * 0.8 + 0.3;
    p.squishVel -= 0.25;
  } else if (p.y > H - pad) {
    p.y = H - pad;
    p.vy = -Math.abs(p.vy) * 0.8 - 0.3;
    p.squishVel -= 0.25;
  }
}

function drawPet(p: JellyPet, theme: JellyTheme, time: number) {
  const [r, g, b] = theme.petColors[p.colorIdx % theme.petColors.length];
  const rw = p.r * (1 - p.squish * 0.38);
  const rh = p.r * (0.9 + p.squish * 0.38);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);

  // Soft jelly aura
  const aura = ctx.createRadialGradient(0, 0, rw * 0.2, 0, 0, rw * 1.55);
  aura.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.35)`);
  aura.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, rw * 1.55, 0, Math.PI * 2);
  ctx.fill();

  // Species back accessories (ears, tail, gills, wings)
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.7)`;
  ctx.strokeStyle = `rgba(255, 255, 255, 0.55)`;
  ctx.lineWidth = 1.4;

  if (p.species === 'mochi_cat') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * rw * 0.34, -rh * 0.68);
      ctx.lineTo(dir * rw * 0.68, -rh * 1.24);
      ctx.lineTo(dir * rw * 0.82, -rh * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Wiggly tail
    ctx.beginPath();
    ctx.moveTo(-p.facing * rw * 0.85, rh * 0.3);
    ctx.quadraticCurveTo(
      -p.facing * rw * 1.4,
      rh * (0.1 + Math.sin(time * 0.006 + p.id) * 0.25),
      -p.facing * rw * 1.25,
      -rh * 0.25
    );
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.85)`;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  } else if (p.species === 'pudding_bear') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * rw * 0.66, -rh * 0.72, rw * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.species === 'star_bunny') {
    for (const dir of [-1, 1]) {
      const wiggle = Math.sin(time * 0.005 + p.id + dir) * 0.14;
      ctx.save();
      ctx.translate(dir * rw * 0.38, -rh * 0.75);
      ctx.rotate(dir * 0.18 + wiggle);
      ctx.beginPath();
      ctx.ellipse(0, -rh * 0.45, rw * 0.2, rh * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (p.species === 'axolotl') {
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      for (const ang of [-0.35, 0, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(dir * rw * 0.88, ang * rh * 0.5);
        ctx.lineTo(dir * rw * 1.28, ang * rh * 0.85);
        ctx.stroke();
      }
    }
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  } else if (p.species === 'crown_octo') {
    // Tiny wiggly jelly legs
    for (let l = -2; l <= 2; l++) {
      const wag = Math.sin(time * 0.008 + l + p.id) * 4;
      ctx.beginPath();
      ctx.moveTo(l * rw * 0.26, rh * 0.7);
      ctx.quadraticCurveTo(l * rw * 0.32 + wag, rh * 1.1, l * rw * 0.22 + wag, rh * 1.28);
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.8)`;
      ctx.stroke();
    }
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  } else if (p.species === 'duck_mochi') {
    const flap = Math.sin(time * 0.012 + p.id) * 0.35;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * rw * 0.92, rh * 0.05);
      ctx.rotate(dir * flap);
      ctx.beginPath();
      ctx.ellipse(dir * 4, 0, rw * 0.22, rh * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Squishy glossy jelly body (pudding / mochi silhouette)
  ctx.beginPath();
  ctx.moveTo(-rw, rh * 0.2);
  ctx.bezierCurveTo(-rw, -rh * 1.08, rw, -rh * 1.08, rw, rh * 0.2);
  ctx.bezierCurveTo(rw, rh * 0.95, -rw, rh * 0.95, -rw, rh * 0.2);
  ctx.closePath();

  const bodyGrad = ctx.createRadialGradient(-rw * 0.28, -rh * 0.35, rw * 0.1, 0, 0, rw * 1.25);
  bodyGrad.addColorStop(0, `rgba(255, 255, 255, 0.45)`);
  bodyGrad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.88)`);
  bodyGrad.addColorStop(1, `rgba(${Math.max(0, r - 40)}, ${Math.max(0, g - 40)}, ${Math.max(0, b - 40)}, 0.72)`);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 255, 255, 0.65)`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Caramel/berry pudding cap on pudding_bear or crown on crown_octo
  if (p.species === 'pudding_bear') {
    ctx.fillStyle = 'rgba(180, 83, 9, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, -rh * 0.58, rw * 0.62, rh * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.species === 'crown_octo') {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
    ctx.beginPath();
    ctx.moveTo(-rw * 0.28, -rh * 0.78);
    ctx.lineTo(-rw * 0.34, -rh * 1.18);
    ctx.lineTo(-rw * 0.12, -rh * 0.96);
    ctx.lineTo(0, -rh * 1.25);
    ctx.lineTo(rw * 0.12, -rh * 0.96);
    ctx.lineTo(rw * 0.34, -rh * 1.18);
    ctx.lineTo(rw * 0.28, -rh * 0.78);
    ctx.closePath();
    ctx.fill();
  }

  // Glossy jelly specular highlight (essential jelly look!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-rw * 0.34, -rh * 0.44, rw * 0.22, rh * 0.11, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-rw * 0.54, -rh * 0.25, rw * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Rosy blushing cheeks
  const eyeX = rw * 0.32;
  const eyeY = -rh * 0.04;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.45, eyeY + 5, 4.8, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.45, eyeY + 5, 4.8, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kawaii expressive eyes & mouth
  ctx.strokeStyle = '#1e1b2e';
  ctx.fillStyle = '#1e1b2e';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';

  if (p.mood === 'happy' || p.mood === 'playful') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY + 2, 3.3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (p.mood === 'boop') {
    ctx.beginPath();
    ctx.moveTo(-eyeX - 3.5, eyeY - 2.5);
    ctx.lineTo(-eyeX + 2.5, eyeY);
    ctx.lineTo(-eyeX - 3.5, eyeY + 2.5);
    ctx.moveTo(eyeX + 3.5, eyeY - 2.5);
    ctx.lineTo(eyeX - 2.5, eyeY);
    ctx.lineTo(eyeX + 3.5, eyeY + 2.5);
    ctx.stroke();
  } else if (p.mood === 'sleepy' || p.blinkTimer < 0) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY - 1, 3.1, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * eyeX - 0.9, eyeY - 0.9, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b2e';
    }
  }

  // Cute mouth or duck beak
  if (p.species === 'duck_mochi') {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(0, eyeY + 4, 4.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    if (p.mood === 'boop') {
      ctx.arc(0, eyeY + 5, 2.2, 0, Math.PI * 2);
    } else {
      ctx.arc(-2.1, eyeY + 3.5, 2.1, 0, Math.PI);
      ctx.arc(2.1, eyeY + 3.5, 2.1, 0, Math.PI);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawRipplesAndSparks(theme: JellyTheme) {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += rp.thick ? 3.6 : 1.9;
    rp.alpha *= rp.thick ? 0.96 : 0.97;
    if (rp.alpha < 0.015 || rp.r > rp.maxR) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(${theme.accent}, ${rp.alpha})`;
    ctx.lineWidth = rp.thick ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life -= s.kind === 'zzz' ? 0.011 : 0.017;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = s.life;
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y);
    if (s.kind === 'heart') {
      ctx.font = '13px sans-serif';
      ctx.fillText('♡', -5, 4);
    } else if (s.kind === 'star') {
      ctx.font = '12px sans-serif';
      ctx.fillText('✦', -5, 4);
    } else if (s.kind === 'note') {
      ctx.font = '12px sans-serif';
      ctx.fillText('♪', -4, 4);
    } else if (s.kind === 'zzz') {
      ctx.font = '11px sans-serif';
      ctx.fillText('z', -3, 4);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function animate(time: number) {
  const theme = THEMES[themeIdx];
  drawBgJelly(theme, time);

  if (pointer.down && pointer.active) {
    const orb = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, 120);
    orb.addColorStop(0, `rgba(${theme.accent}, 0.32)`);
    orb.addColorStop(1, `rgba(${theme.accent}, 0)`);
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 120, 0, Math.PI * 2);
    ctx.fill();
  }

  updateAndDrawTreats(theme);

  for (const p of pets) {
    updatePetAI(p, theme);
  }
  pets.sort((a, b) => a.y - b.y);
  for (const p of pets) {
    drawPet(p, theme, time);
  }

  drawRipplesAndSparks(theme);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
