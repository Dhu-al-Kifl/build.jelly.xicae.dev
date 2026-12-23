import './style.css';
import { CalmAudio } from './audio';

interface Palette {
  name: string;
  bgTop: string;
  bgBottom: string;
  jellyColors: [number, number, number][];
  fishColor: string;
  rippleColor: string;
}

const PALETTES: Palette[] = [
  {
    name: 'Abyssal',
    bgTop: '#02040c',
    bgBottom: '#041226',
    jellyColors: [
      [103, 232, 249],
      [167, 139, 250],
      [244, 114, 182],
      [110, 231, 183]
    ],
    fishColor: 'rgba(165, 243, 252, 0.72)',
    rippleColor: '103, 232, 249'
  },
  {
    name: 'Moonlit Jade',
    bgTop: '#010707',
    bgBottom: '#041f1c',
    jellyColors: [
      [52, 211, 153],
      [94, 234, 212],
      [167, 243, 208],
      [103, 232, 249]
    ],
    fishColor: 'rgba(167, 243, 208, 0.72)',
    rippleColor: '52, 211, 153'
  },
  {
    name: 'Cotton Candy',
    bgTop: '#07030d',
    bgBottom: '#1a0a24',
    jellyColors: [
      [244, 114, 182],
      [192, 132, 252],
      [125, 211, 252],
      [253, 186, 116]
    ],
    fishColor: 'rgba(251, 207, 232, 0.75)',
    rippleColor: '244, 114, 182'
  },
  {
    name: 'Warm Twilight',
    bgTop: '#070307',
    bgBottom: '#1b0d14',
    jellyColors: [
      [251, 146, 60],
      [244, 114, 182],
      [253, 224, 71],
      [192, 132, 252]
    ],
    fishColor: 'rgba(253, 186, 116, 0.72)',
    rippleColor: '251, 146, 60'
  }
];

type JellyMood = 'chill' | 'happy' | 'boop';
type JellyVariant = 'mochi' | 'crown' | 'noodle' | 'cat';

interface TentacleNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

interface Jellyfish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  targetAngle: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  colorIdx: number;
  variant: JellyVariant;
  squish: number;
  squishVel: number;
  mood: JellyMood;
  moodTimer: number;
  blinkTimer: number;
  tentacles: TentacleNode[][];
  tentacleSegLen: number;
}

interface DumboBlob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  flapPhase: number;
  puff: number;
  colorIdx: number;
  happyTimer: number;
}

interface NoodleEel {
  nodes: { x: number; y: number }[];
  vx: number;
  vy: number;
  phase: number;
  colorIdx: number;
}

interface Fish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  speed: number;
}

interface Bubble {
  x: number;
  y: number;
  vy: number;
  r: number;
  wobble: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface HeartSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'heart' | 'star' | 'dot';
  color: string;
}

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const promptEl = document.getElementById('sanctuary-prompt')!;
const audio = new CalmAudio();

let W = window.innerWidth;
let H = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let paletteIdx = 0;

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
  W = window.innerWidth;
  H = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const VARIANTS: JellyVariant[] = ['mochi', 'cat', 'crown', 'noodle'];

function createJellyfish(x: number, y: number, radius: number, colorIdx: number, variant?: JellyVariant): Jellyfish {
  const chosen = variant || VARIANTS[Math.floor(Math.random() * VARIANTS.length)];
  const numTentacles = chosen === 'noodle' ? 6 : radius > 34 ? 10 : 7;
  const numNodes = chosen === 'noodle' ? 24 : radius > 34 ? 15 : 11;
  const segLen = chosen === 'noodle' ? radius * 0.28 : radius * 0.23;
  const tentacles: TentacleNode[][] = [];
  for (let t = 0; t < numTentacles; t++) {
    const chain: TentacleNode[] = [];
    for (let n = 0; n < numNodes; n++) {
      chain.push({ x, y: y + n * segLen, ox: x, oy: y + n * segLen });
    }
    tentacles.push(chain);
  }
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 0.35,
    vy: -0.22 - Math.random() * 0.28,
    angle: (Math.random() - 0.5) * 0.5,
    targetAngle: (Math.random() - 0.5) * 0.5,
    radius,
    phase: Math.random() * Math.PI * 2,
    pulseSpeed: 0.024 + Math.random() * 0.012,
    colorIdx,
    variant: chosen,
    squish: 0,
    squishVel: 0,
    mood: 'chill',
    moodTimer: 0,
    blinkTimer: 60 + Math.floor(Math.random() * 180),
    tentacles,
    tentacleSegLen: segLen
  };
}

const jellies: Jellyfish[] = Array.from({ length: 8 }, (_, i) =>
  createJellyfish(
    Math.random() * W,
    Math.random() * H,
    24 + (i % 4) * 9 + Math.random() * 5,
    i % 4,
    VARIANTS[i % VARIANTS.length]
  )
);

const dumbos: DumboBlob[] = Array.from({ length: 4 }, (_, i) => ({
  x: (W * (i + 1)) / 5,
  y: H * (0.3 + Math.random() * 0.45),
  vx: (Math.random() - 0.5) * 0.6,
  vy: (Math.random() - 0.5) * 0.4,
  r: 16 + Math.random() * 6,
  flapPhase: Math.random() * Math.PI * 2,
  puff: 0,
  colorIdx: (i + 1) % 4,
  happyTimer: 0
}));

const eels: NoodleEel[] = Array.from({ length: 3 }, (_, i) => {
  const sx = Math.random() * W;
  const sy = Math.random() * H;
  return {
    nodes: Array.from({ length: 18 }, (_, n) => ({ x: sx - n * 9, y: sy })),
    vx: 1.1,
    vy: 0.3,
    phase: i * 2.1,
    colorIdx: i % 4
  };
});

const fishes: Fish[] = Array.from({ length: 26 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 1.4,
  vy: (Math.random() - 0.5) * 0.7,
  size: 5 + Math.random() * 4.5,
  phase: Math.random() * Math.PI * 2,
  speed: 0.95 + Math.random() * 0.5
}));

const bubbles: Bubble[] = Array.from({ length: 18 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vy: -0.35 - Math.random() * 0.55,
  r: 4 + Math.random() * 8,
  wobble: Math.random() * Math.PI * 2
}));

const ripples: Ripple[] = [];
const sparks: HeartSpark[] = [];

function spawnSparks(x: number, y: number, count: number, color: string, kind: 'heart' | 'star' | 'dot' = 'heart') {
  for (let i = 0; i < count; i++) {
    sparks.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 1.1,
      vy: -0.7 - Math.random() * 1.2,
      life: 1,
      kind,
      color
    });
  }
  if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
}

function spawnRipple(x: number, y: number) {
  ripples.push({ x, y, r: 6, alpha: 0.65 });
  if (ripples.length > 26) ripples.shift();
}

function enterFullscreen() {
  promptEl.classList.add('fade-out');
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

function interactAt(x: number, y: number, isClick: boolean) {
  const pal = PALETTES[paletteIdx];
  // Check bubble pops
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (Math.hypot(b.x - x, b.y - y) < b.r + 16) {
      spawnRipple(b.x, b.y);
      spawnSparks(b.x, b.y, 4, `rgb(${pal.rippleColor})`, 'star');
      audio.playBloop(0.85 + Math.random() * 0.55);
      b.y = H + 20 + Math.random() * 60;
      b.x = Math.random() * W;
    }
  }

  // Pet / squish jellies
  for (const j of jellies) {
    const d = Math.hypot(j.x - x, j.y - y);
    if (d < j.radius * 1.45) {
      const [r, g, b] = pal.jellyColors[j.colorIdx % pal.jellyColors.length];
      if (isClick) {
        j.squishVel -= 0.42;
        j.mood = 'boop';
        j.moodTimer = 75;
        spawnSparks(j.x, j.y - j.radius * 0.5, 4, `rgb(${r},${g},${b})`, 'heart');
        audio.playBloop(1.15);
      } else if (j.mood !== 'happy') {
        j.squishVel -= 0.14;
        j.mood = 'happy';
        j.moodTimer = 60;
        spawnSparks(j.x, j.y - j.radius * 0.6, 2, `rgb(${r},${g},${b})`, 'heart');
      }
    }
  }

  // Puff dumbo octopuses
  for (const db of dumbos) {
    if (Math.hypot(db.x - x, db.y - y) < db.r * 2.1) {
      db.puff = Math.min(1, db.puff + (isClick ? 0.85 : 0.25));
      db.happyTimer = 70;
      if (isClick) {
        const [r, g, b] = pal.jellyColors[db.colorIdx % pal.jellyColors.length];
        spawnSparks(db.x, db.y - db.r, 3, `rgb(${r},${g},${b})`, 'heart');
        audio.playBloop(1.35);
      }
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

  if (Math.random() < 0.3) {
    const pal = PALETTES[paletteIdx];
    spawnSparks(e.clientX, e.clientY, 1, `rgb(${pal.rippleColor})`, 'dot');
  }
});

canvas.addEventListener('pointerdown', (e) => {
  enterFullscreen();
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  pointer.down = true;
  pointer.lastMove = performance.now();
  spawnRipple(e.clientX, e.clientY);
  audio.playRippleChime(e.clientY / Math.max(1, H));
  interactAt(e.clientX, e.clientY, true);
});

window.addEventListener('pointerup', () => {
  pointer.down = false;
});

// Controls
const btnSound = document.getElementById('btn-sound')!;
const btnBreathe = document.getElementById('btn-breathe')!;
const btnSpawn = document.getElementById('btn-spawn')!;
const btnPalette = document.getElementById('btn-palette')!;
const btnFs = document.getElementById('btn-fs')!;
const breathGuide = document.getElementById('breath-guide')!;
const breathRing = document.querySelector('.breath-ring') as HTMLElement;
const breathLabel = document.getElementById('breath-label')!;

btnSound.addEventListener('click', (e) => {
  e.stopPropagation();
  const on = audio.toggle();
  btnSound.textContent = on ? 'Sound: On' : 'Sound: Off';
  btnSound.classList.toggle('active', on);
});

let breathTimer: number | null = null;
let breathActive = false;
btnBreathe.addEventListener('click', (e) => {
  e.stopPropagation();
  breathActive = !breathActive;
  btnBreathe.classList.toggle('active', breathActive);
  breathGuide.classList.toggle('hidden', !breathActive);
  if (breathTimer) clearInterval(breathTimer);
  if (breathActive) {
    let step = 0;
    const cycle = () => {
      if (step === 0) {
        breathLabel.textContent = 'Inhale';
        breathRing.style.transform = 'scale(1.42)';
      } else if (step === 1) {
        breathLabel.textContent = 'Hold';
      } else {
        breathLabel.textContent = 'Exhale';
        breathRing.style.transform = 'scale(0.82)';
      }
      step = (step + 1) % 3;
    };
    cycle();
    breathTimer = window.setInterval(cycle, 4000);
  }
});

btnSpawn.addEventListener('click', (e) => {
  e.stopPropagation();
  const nj = createJellyfish(
    W * (0.25 + Math.random() * 0.5),
    H * (0.25 + Math.random() * 0.5),
    22 + Math.random() * 20,
    Math.floor(Math.random() * 4)
  );
  nj.squishVel = -0.35;
  jellies.push(nj);
  if (jellies.length > 14) jellies.shift();
  const pal = PALETTES[paletteIdx];
  const [r, g, b] = pal.jellyColors[nj.colorIdx % pal.jellyColors.length];
  spawnSparks(nj.x, nj.y, 6, `rgb(${r},${g},${b})`, 'heart');
  audio.playBloop(1.25);
});

btnPalette.addEventListener('click', (e) => {
  e.stopPropagation();
  paletteIdx = (paletteIdx + 1) % PALETTES.length;
  btnPalette.textContent = PALETTES[paletteIdx].name;
});

btnFs.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

function updateAndDrawJelly(j: Jellyfish, pal: Palette, time: number) {
  j.phase += j.pulseSpeed;
  const pulse = Math.sin(j.phase);
  const thrust = Math.max(0, Math.cos(j.phase));

  // Spring squish physics for jello bounce!
  j.squishVel += -j.squish * 0.16;
  j.squishVel *= 0.84;
  j.squish += j.squishVel;

  if (j.moodTimer > 0) {
    j.moodTimer--;
    if (j.moodTimer === 0) j.mood = 'chill';
  }
  j.blinkTimer--;
  if (j.blinkTimer < -6) j.blinkTimer = 110 + Math.floor(Math.random() * 190);

  if (Math.random() < 0.012) {
    j.targetAngle = (Math.random() - 0.5) * 1.1;
  }
  j.angle += (j.targetAngle - j.angle) * 0.016;

  const speed = 0.02 + thrust * 0.048;
  j.vx += Math.sin(j.angle) * speed;
  j.vy -= Math.cos(j.angle) * speed;

  // Hold-pointer attraction / move repulsion
  if (pointer.active && performance.now() - pointer.lastMove < 4000) {
    const dx = j.x - pointer.x;
    const dy = j.y - pointer.y;
    const dist = Math.hypot(dx, dy);
    if (pointer.down && dist > 60 && dist < 340) {
      j.vx -= (dx / dist) * 0.045;
      j.vy -= (dy / dist) * 0.045;
    } else if (!pointer.down && dist < 130 && dist > 1) {
      const f = (1 - dist / 130) * 0.05;
      j.vx += (dx / dist) * f + pointer.vx * 0.008;
      j.vy += (dy / dist) * f + pointer.vy * 0.008;
    }
  }

  j.vx *= 0.975;
  j.vy *= 0.975;
  j.vy += 0.012;
  j.x += j.vx;
  j.y += j.vy;

  const pad = j.radius * 3.5;
  if (j.y < -pad) j.y = H + pad * 0.6;
  if (j.y > H + pad) j.y = -pad * 0.6;
  if (j.x < -pad) j.x = W + pad * 0.5;
  if (j.x > W + pad) j.x = -pad * 0.5;

  const bellW = j.radius * (1 + pulse * 0.13 - j.squish * 0.35);
  const bellH = j.radius * (0.78 - pulse * 0.09 + j.squish * 0.35);
  const [r, g, b] = pal.jellyColors[j.colorIdx % pal.jellyColors.length];

  // Verlet tentacles
  const cosA = Math.cos(j.angle);
  const sinA = Math.sin(j.angle);
  for (let t = 0; t < j.tentacles.length; t++) {
    const chain = j.tentacles[t];
    const frac = (t / Math.max(1, j.tentacles.length - 1)) * 2 - 1;
    const anchorLocalX = frac * bellW * 0.7;
    const anchorLocalY = bellH * 0.24;
    chain[0].x = j.x + anchorLocalX * cosA - anchorLocalY * sinA;
    chain[0].y = j.y + anchorLocalX * sinA + anchorLocalY * cosA;

    for (let n = 1; n < chain.length; n++) {
      const node = chain[n];
      const vx = (node.x - node.ox) * 0.92;
      const vy = (node.y - node.oy) * 0.92;
      node.ox = node.x;
      node.oy = node.y;
      const drift = Math.sin(time * 0.0018 + t * 0.7 + n * 0.35) * 0.17;
      node.x += vx + drift;
      node.y += vy + 0.18;

      if (pointer.active && performance.now() - pointer.lastMove < 3500) {
        const pdx = node.x - pointer.x;
        const pdy = node.y - pointer.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < 95 && pdist > 1) {
          const push = (1 - pdist / 95) * 1.25;
          node.x += (pdx / pdist) * push;
          node.y += (pdy / pdist) * push;
        }
      }
    }

    for (let iter = 0; iter < 3; iter++) {
      for (let n = 1; n < chain.length; n++) {
        const a = chain[n - 1];
        const bNode = chain[n];
        const dx = bNode.x - a.x;
        const dy = bNode.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const diff = (dist - j.tentacleSegLen) / dist;
        if (n === 1) {
          bNode.x -= dx * diff;
          bNode.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.35;
          a.y += dy * diff * 0.35;
          bNode.x -= dx * diff * 0.65;
          bNode.y -= dy * diff * 0.65;
        }
      }
    }

    ctx.beginPath();
    ctx.moveTo(chain[0].x, chain[0].y);
    for (let n = 1; n < chain.length - 1; n++) {
      const mx = (chain[n].x + chain[n + 1].x) * 0.5;
      const my = (chain[n].y + chain[n + 1].y) * 0.5;
      ctx.quadraticCurveTo(chain[n].x, chain[n].y, mx, my);
    }
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${j.variant === 'noodle' ? 0.42 : 0.3})`;
    ctx.lineWidth = j.variant === 'noodle' ? 2.2 : t % 2 === 0 ? 1.8 : 1.1;
    ctx.stroke();
  }

  // Draw kawaii bioluminescent bell
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.angle);

  const glow = ctx.createRadialGradient(0, -bellH * 0.2, bellW * 0.1, 0, 0, bellW * 1.5);
  glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${j.mood !== 'chill' ? 0.55 : 0.38})`);
  glow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.14)`);
  glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, bellW * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Weird cute cat ears or crown on variant
  if (j.variant === 'cat') {
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.35)`;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.65)`;
    ctx.lineWidth = 1.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * bellW * 0.32, -bellH * 0.68);
      ctx.lineTo(dir * bellW * 0.58, -bellH * 1.18);
      ctx.lineTo(dir * bellW * 0.72, -bellH * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (j.variant === 'crown') {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-bellW * 0.26, -bellH * 0.85);
    ctx.lineTo(-bellW * 0.3, -bellH * 1.22);
    ctx.lineTo(-bellW * 0.1, -bellH * 1.0);
    ctx.lineTo(0, -bellH * 1.28);
    ctx.lineTo(bellW * 0.1, -bellH * 1.0);
    ctx.lineTo(bellW * 0.3, -bellH * 1.22);
    ctx.lineTo(bellW * 0.26, -bellH * 0.85);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(-bellW, bellH * 0.25);
  ctx.bezierCurveTo(-bellW * 0.96, -bellH * 1.15, bellW * 0.96, -bellH * 1.15, bellW, bellH * 0.25);
  ctx.quadraticCurveTo(0, bellH * 0.04, -bellW, bellH * 0.25);
  ctx.closePath();

  const domeGrad = ctx.createLinearGradient(0, -bellH, 0, bellH * 0.3);
  domeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.52)`);
  domeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.12)`);
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.65)`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Kawaii face (blushing cheeks + expressive eyes!)
  const eyeX = bellW * 0.28;
  const eyeY = -bellH * 0.22;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.45, eyeY + 4, 4.2, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.45, eyeY + 4, 4.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  if (j.mood === 'happy') {
    // Happy ^ ^ eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY + 2, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (j.mood === 'boop') {
    // Surprised > < squint!
    ctx.beginPath();
    ctx.moveTo(-eyeX - 3, eyeY - 2);
    ctx.lineTo(-eyeX + 2, eyeY);
    ctx.lineTo(-eyeX - 3, eyeY + 2);
    ctx.moveTo(eyeX + 3, eyeY - 2);
    ctx.lineTo(eyeX - 2, eyeY);
    ctx.lineTo(eyeX + 3, eyeY + 2);
    ctx.stroke();
  } else if (j.blinkTimer < 0) {
    // Blinking - -
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * eyeX - 3, eyeY);
      ctx.lineTo(dir * eyeX + 3, eyeY);
      ctx.stroke();
    }
  } else {
    // Sparkling round eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${r},${g},${b},0.9)`;
      ctx.beginPath();
      ctx.arc(dir * eyeX - 0.8, eyeY - 0.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    }
  }

  // Tiny cute smile (w or o)
  ctx.beginPath();
  if (j.mood === 'boop') {
    ctx.arc(0, eyeY + 4, 2.1, 0, Math.PI * 2);
  } else {
    ctx.arc(-1.8, eyeY + 3, 1.8, 0, Math.PI);
    ctx.arc(1.8, eyeY + 3, 1.8, 0, Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}

function updateAndDrawDumbos(pal: Palette) {
  for (const d of dumbos) {
    d.flapPhase += 0.08;
    d.puff *= 0.97;
    if (d.happyTimer > 0) d.happyTimer--;

    if (pointer.down && pointer.active) {
      const dx = pointer.x - d.x;
      const dy = pointer.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 40 && dist < 360) {
        d.vx += (dx / dist) * 0.035;
        d.vy += (dy / dist) * 0.035;
      }
    }

    d.vx += (Math.random() - 0.5) * 0.02;
    d.vy += Math.sin(d.flapPhase * 0.5) * 0.012;
    d.vx *= 0.98;
    d.vy *= 0.98;
    d.x += d.vx;
    d.y += d.vy;

    if (d.x < -30) d.x = W + 30;
    if (d.x > W + 30) d.x = -30;
    if (d.y < -30) d.y = H + 30;
    if (d.y > H + 30) d.y = -30;

    const [r, g, b] = pal.jellyColors[d.colorIdx % pal.jellyColors.length];
    const rad = d.r * (1 + d.puff * 0.45);
    const earFlap = Math.sin(d.flapPhase) * 0.4;

    ctx.save();
    ctx.translate(d.x, d.y);

    // Flappy dumbo ears
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.35)`;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.65)`;
    ctx.lineWidth = 1.2;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * rad * 0.72, -rad * 0.35);
      ctx.rotate(dir * (0.4 + earFlap));
      ctx.beginPath();
      ctx.ellipse(dir * 6, 0, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chubby body
    ctx.beginPath();
    ctx.arc(0, 0, rad, Math.PI, 0);
    ctx.bezierCurveTo(rad, rad * 0.85, -rad, rad * 0.85, -rad, 0);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.42)`;
    ctx.fill();
    ctx.stroke();

    // Cute eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-rad * 0.32, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(rad * 0.32, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function updateAndDrawEels(pal: Palette, time: number) {
  for (const e of eels) {
    e.phase += 0.08;
    const head = e.nodes[0];
    if (pointer.down && pointer.active) {
      const dx = pointer.x - head.x;
      const dy = pointer.y - head.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 30) {
        e.vx += (dx / dist) * 0.09;
        e.vy += (dy / dist) * 0.09;
      }
    } else {
      e.vx += Math.cos(time * 0.001 + e.phase) * 0.04;
      e.vy += Math.sin(time * 0.0013 + e.phase) * 0.04;
    }

    const mag = Math.hypot(e.vx, e.vy) || 1;
    e.vx = (e.vx / mag) * 1.85;
    e.vy = (e.vy / mag) * 1.85;
    head.x += e.vx;
    head.y += e.vy;

    if (head.x < -80) head.x = W + 80;
    if (head.x > W + 80) head.x = -80;
    if (head.y < -80) head.y = H + 80;
    if (head.y > H + 80) head.y = -80;

    for (let i = 1; i < e.nodes.length; i++) {
      const prev = e.nodes[i - 1];
      const cur = e.nodes[i];
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 8 && d < 120) {
        cur.x = prev.x + (dx / d) * 8;
        cur.y = prev.y + (dy / d) * 8;
      } else if (d >= 120) {
        cur.x = prev.x;
        cur.y = prev.y;
      }
    }

    const [r, g, b] = pal.jellyColors[e.colorIdx % pal.jellyColors.length];
    ctx.beginPath();
    ctx.moveTo(head.x, head.y);
    for (let i = 1; i < e.nodes.length; i++) {
      ctx.lineTo(e.nodes[i].x, e.nodes[i].y);
    }
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(head.x, head.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function updateAndDrawFish(pal: Palette) {
  ctx.fillStyle = pal.fishColor;
  for (let i = 0; i < fishes.length; i++) {
    const f = fishes[i];
    f.phase += 0.17;

    let alignX = 0, alignY = 0, cohX = 0, cohY = 0, sepX = 0, sepY = 0, count = 0;
    for (let j = 0; j < fishes.length; j++) {
      if (i === j) continue;
      const o = fishes[j];
      const dx = o.x - f.x;
      const dy = o.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d < 85 && d > 0.1) {
        alignX += o.vx;
        alignY += o.vy;
        cohX += o.x;
        cohY += o.y;
        count++;
        if (d < 22) {
          sepX -= dx / d;
          sepY -= dy / d;
        }
      }
    }
    if (count > 0) {
      f.vx += (alignX / count - f.vx) * 0.02 + (cohX / count - f.x) * 0.0005 + sepX * 0.04;
      f.vy += (alignY / count - f.vy) * 0.02 + (cohY / count - f.y) * 0.0005 + sepY * 0.04;
    }

    if (pointer.active && performance.now() - pointer.lastMove < 4000) {
      const dx = f.x - pointer.x;
      const dy = f.y - pointer.y;
      const d = Math.hypot(dx, dy);
      if (pointer.down && d > 40 && d < 280) {
        f.vx -= (dx / d) * 0.09;
        f.vy -= (dy / d) * 0.09;
      } else if (!pointer.down && d < 110 && d > 1) {
        f.vx += (dx / d) * 0.12;
        f.vy += (dy / d) * 0.12;
      }
    }

    const mag = Math.hypot(f.vx, f.vy) || 1;
    f.vx = (f.vx / mag) * f.speed;
    f.vy = (f.vy / mag) * f.speed;

    f.x += f.vx;
    f.y += f.vy;
    if (f.x < -20) f.x = W + 20;
    if (f.x > W + 20) f.x = -20;
    if (f.y < -20) f.y = H + 20;
    if (f.y > H + 20) f.y = -20;

    const ang = Math.atan2(f.vy, f.vx);
    const wag = Math.sin(f.phase) * 0.38;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(f.size * 1.1, 0);
    ctx.quadraticCurveTo(0, f.size * 0.52, -f.size * 0.85, wag * f.size);
    ctx.lineTo(-f.size * 1.45, -f.size * 0.36 + wag * f.size);
    ctx.lineTo(-f.size * 1.45, f.size * 0.36 + wag * f.size);
    ctx.lineTo(-f.size * 0.85, wag * f.size);
    ctx.quadraticCurveTo(0, -f.size * 0.52, f.size * 1.1, 0);
    ctx.fill();
    ctx.restore();
  }
}

function drawSparksAndBubbles(pal: Palette) {
  for (const b of bubbles) {
    b.wobble += 0.03;
    b.y += b.vy;
    b.x += Math.sin(b.wobble) * 0.35;
    if (b.y < -20) {
      b.y = H + 20;
      b.x = Math.random() * W;
    }
    ctx.strokeStyle = `rgba(${pal.rippleColor}, 0.35)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life -= 0.018;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = s.life;
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y);
    if (s.kind === 'heart') {
      ctx.font = '12px sans-serif';
      ctx.fillText('♡', -5, 4);
    } else if (s.kind === 'star') {
      ctx.font = '11px sans-serif';
      ctx.fillText('✦', -4, 4);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function animate(time: number) {
  const pal = PALETTES[paletteIdx];
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (pointer.down && pointer.active) {
    const orb = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, 110);
    orb.addColorStop(0, `rgba(${pal.rippleColor}, 0.28)`);
    orb.addColorStop(1, `rgba(${pal.rippleColor}, 0)`);
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 110, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 1.6;
    rp.alpha *= 0.972;
    if (rp.alpha < 0.015) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(${pal.rippleColor}, ${rp.alpha})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  updateAndDrawFish(pal);
  updateAndDrawEels(pal, time);
  updateAndDrawDumbos(pal);
  for (const j of jellies) {
    updateAndDrawJelly(j, pal, time);
  }
  drawSparksAndBubbles(pal);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
