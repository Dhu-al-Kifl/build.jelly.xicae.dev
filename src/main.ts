import './style.css';
import { CalmAudio } from './audio';

interface Palette {
  bgTop: string;
  bgBottom: string;
  jellyColors: [number, number, number][];
  fishColor: string;
  rippleColor: string;
}

const PALETTES: Palette[] = [
  {
    bgTop: '#02040c',
    bgBottom: '#05152e',
    jellyColors: [
      [103, 232, 249],
      [167, 139, 250],
      [244, 114, 182],
      [110, 231, 183]
    ],
    fishColor: 'rgba(165, 243, 252, 0.78)',
    rippleColor: '103, 232, 249'
  },
  {
    bgTop: '#010808',
    bgBottom: '#04221f',
    jellyColors: [
      [52, 211, 153],
      [94, 234, 212],
      [167, 243, 208],
      [103, 232, 249]
    ],
    fishColor: 'rgba(167, 243, 208, 0.78)',
    rippleColor: '52, 211, 153'
  },
  {
    bgTop: '#07030f',
    bgBottom: '#1c0b29',
    jellyColors: [
      [244, 114, 182],
      [192, 132, 252],
      [125, 211, 252],
      [253, 186, 116]
    ],
    fishColor: 'rgba(251, 207, 232, 0.8)',
    rippleColor: '244, 114, 182'
  },
  {
    bgTop: '#070308',
    bgBottom: '#1f0e16',
    jellyColors: [
      [251, 146, 60],
      [244, 114, 182],
      [253, 224, 71],
      [192, 132, 252]
    ],
    fishColor: 'rgba(253, 186, 116, 0.78)',
    rippleColor: '251, 146, 60'
  }
];

type JellyMood = 'chill' | 'happy' | 'boop';
type JellyVariant = 'mochi' | 'cat' | 'crown' | 'noodle' | 'alien' | 'shroom';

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
}

interface MantaRay {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  wingPhase: number;
  colorIdx: number;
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
  kind: 'heart' | 'star' | 'dot';
  color: string;
}

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const audio = new CalmAudio();

let W = Math.max(window.innerWidth, document.documentElement.clientWidth || 0);
let H = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
let dpr = Math.min(2, window.devicePixelRatio || 1);
let paletteIdx = Math.floor(Math.random() * PALETTES.length);
let lastTapTime = 0;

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

const VARIANTS: JellyVariant[] = ['mochi', 'cat', 'crown', 'noodle', 'alien', 'shroom'];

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

const jellies: Jellyfish[] = Array.from({ length: 9 }, (_, i) =>
  createJellyfish(
    Math.random() * W,
    Math.random() * H,
    24 + (i % 4) * 9 + Math.random() * 6,
    i % 4,
    VARIANTS[i % VARIANTS.length]
  )
);

const dumbos: DumboBlob[] = Array.from({ length: 5 }, (_, i) => ({
  x: (W * (i + 1)) / 6,
  y: H * (0.25 + Math.random() * 0.5),
  vx: (Math.random() - 0.5) * 0.65,
  vy: (Math.random() - 0.5) * 0.4,
  r: 15 + Math.random() * 7,
  flapPhase: Math.random() * Math.PI * 2,
  puff: 0,
  colorIdx: i % 4
}));

const mantas: MantaRay[] = Array.from({ length: 2 }, (_, i) => ({
  x: Math.random() * W,
  y: H * (0.25 + i * 0.45),
  vx: (i === 0 ? 1 : -1) * (0.55 + Math.random() * 0.3),
  vy: (Math.random() - 0.5) * 0.15,
  size: 28 + Math.random() * 12,
  wingPhase: Math.random() * Math.PI * 2,
  colorIdx: (i + 2) % 4
}));

const eels: NoodleEel[] = Array.from({ length: 3 }, (_, i) => {
  const sx = Math.random() * W;
  const sy = Math.random() * H;
  return {
    nodes: Array.from({ length: 20 }, (_, n) => ({ x: sx - n * 8, y: sy })),
    vx: 1.2,
    vy: 0.3,
    phase: i * 2.1,
    colorIdx: i % 4
  };
});

const fishes: Fish[] = Array.from({ length: 30 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 1.4,
  vy: (Math.random() - 0.5) * 0.7,
  size: 5 + Math.random() * 4.5,
  phase: Math.random() * Math.PI * 2,
  speed: 0.95 + Math.random() * 0.55
}));

const bubbles: Bubble[] = Array.from({ length: 22 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vy: -0.35 - Math.random() * 0.6,
  r: 4 + Math.random() * 8.5,
  wobble: Math.random() * Math.PI * 2
}));

const ripples: Ripple[] = [];
const sparks: Spark[] = [];

function spawnSparks(x: number, y: number, count: number, color: string, kind: 'heart' | 'star' | 'dot' = 'heart') {
  for (let i = 0; i < count; i++) {
    sparks.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 1.3,
      vy: -0.7 - Math.random() * 1.3,
      life: 1,
      kind,
      color
    });
  }
  if (sparks.length > 110) sparks.splice(0, sparks.length - 110);
}

function spawnRipple(x: number, y: number, maxR = 140, thick = false) {
  ripples.push({ x, y, r: 6, maxR, alpha: thick ? 0.85 : 0.65, thick });
  if (ripples.length > 32) ripples.shift();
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

function triggerBloomWave(x: number, y: number) {
  paletteIdx = (paletteIdx + 1) % PALETTES.length;
  const pal = PALETTES[paletteIdx];
  spawnRipple(x, y, Math.max(W, H) * 0.65, true);
  audio.playBloomChord();
  for (const j of jellies) {
    j.squishVel -= 0.35;
    j.mood = 'happy';
    j.moodTimer = 95;
    const [r, g, b] = pal.jellyColors[j.colorIdx % pal.jellyColors.length];
    spawnSparks(j.x, j.y - j.radius * 0.5, 3, `rgb(${r},${g},${b})`, 'star');
  }
}

function interactAt(x: number, y: number, isClick: boolean) {
  const pal = PALETTES[paletteIdx];
  let hitCreature = false;

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (Math.hypot(b.x - x, b.y - y) < b.r + 18) {
      hitCreature = true;
      spawnRipple(b.x, b.y, 70);
      spawnSparks(b.x, b.y, 5, `rgb(${pal.rippleColor})`, 'star');
      audio.playBloop(0.85 + Math.random() * 0.6);
      b.y = H + 20 + Math.random() * 60;
      b.x = Math.random() * W;
    }
  }

  for (const j of jellies) {
    const d = Math.hypot(j.x - x, j.y - y);
    if (d < j.radius * 1.5) {
      hitCreature = true;
      const [r, g, b] = pal.jellyColors[j.colorIdx % pal.jellyColors.length];
      if (isClick) {
        j.squishVel -= 0.45;
        j.mood = 'boop';
        j.moodTimer = 80;
        spawnSparks(j.x, j.y - j.radius * 0.5, 5, `rgb(${r},${g},${b})`, 'heart');
        audio.playBloop(1.18);
      } else if (j.mood !== 'happy') {
        j.squishVel -= 0.14;
        j.mood = 'happy';
        j.moodTimer = 65;
        spawnSparks(j.x, j.y - j.radius * 0.6, 2, `rgb(${r},${g},${b})`, 'heart');
      }
    }
  }

  for (const db of dumbos) {
    if (Math.hypot(db.x - x, db.y - y) < db.r * 2.2) {
      hitCreature = true;
      db.puff = Math.min(1, db.puff + (isClick ? 0.9 : 0.25));
      if (isClick) {
        const [r, g, b] = pal.jellyColors[db.colorIdx % pal.jellyColors.length];
        spawnSparks(db.x, db.y - db.r, 4, `rgb(${r},${g},${b})`, 'heart');
        audio.playBloop(1.38);
      }
    }
  }

  // Tapping empty water occasionally spawns a random baby jelly (up to 13)
  if (isClick && !hitCreature && Math.random() < 0.35) {
    const nj = createJellyfish(x, y, 20 + Math.random() * 18, Math.floor(Math.random() * 4));
    nj.squishVel = -0.38;
    jellies.push(nj);
    if (jellies.length > 13) jellies.shift();
    const [r, g, b] = pal.jellyColors[nj.colorIdx % pal.jellyColors.length];
    spawnSparks(x, y, 5, `rgb(${r},${g},${b})`, 'star');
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

  if (Math.random() < 0.36) {
    const pal = PALETTES[paletteIdx];
    spawnSparks(e.clientX, e.clientY, 1, `rgb(${pal.rippleColor})`, 'dot');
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
    triggerBloomWave(e.clientX, e.clientY);
  } else {
    spawnRipple(e.clientX, e.clientY);
    audio.playRippleChime(e.clientY / Math.max(1, H));
    interactAt(e.clientX, e.clientY, true);
  }
  lastTapTime = now;
});

window.addEventListener('pointerup', () => {
  pointer.down = false;
});

function updateAndDrawJelly(j: Jellyfish, pal: Palette, time: number) {
  j.phase += j.pulseSpeed;
  const pulse = Math.sin(j.phase);
  const thrust = Math.max(0, Math.cos(j.phase));

  j.squishVel += -j.squish * 0.16;
  j.squishVel *= 0.84;
  j.squish += j.squishVel;

  if (j.moodTimer > 0) {
    j.moodTimer--;
    if (j.moodTimer === 0) j.mood = 'chill';
  }
  j.blinkTimer--;
  if (j.blinkTimer < -6) j.blinkTimer = 100 + Math.floor(Math.random() * 190);

  if (Math.random() < 0.012) {
    j.targetAngle = (Math.random() - 0.5) * 1.15;
  }
  j.angle += (j.targetAngle - j.angle) * 0.016;

  const speed = 0.02 + thrust * 0.048;
  j.vx += Math.sin(j.angle) * speed;
  j.vy -= Math.cos(j.angle) * speed;

  if (pointer.active && performance.now() - pointer.lastMove < 4000) {
    const dx = j.x - pointer.x;
    const dy = j.y - pointer.y;
    const dist = Math.hypot(dx, dy);
    if (pointer.down && dist > 60 && dist < 360) {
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
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${j.variant === 'noodle' ? 0.44 : 0.3})`;
    ctx.lineWidth = j.variant === 'noodle' ? 2.3 : t % 2 === 0 ? 1.8 : 1.1;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.angle);

  const glow = ctx.createRadialGradient(0, -bellH * 0.2, bellW * 0.1, 0, 0, bellW * 1.55);
  glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${j.mood !== 'chill' ? 0.58 : 0.38})`);
  glow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.15)`);
  glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, bellW * 1.55, 0, Math.PI * 2);
  ctx.fill();

  if (j.variant === 'cat') {
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.35)`;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.68)`;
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
    ctx.fillStyle = 'rgba(253, 224, 71, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-bellW * 0.26, -bellH * 0.85);
    ctx.lineTo(-bellW * 0.3, -bellH * 1.24);
    ctx.lineTo(-bellW * 0.1, -bellH * 1.0);
    ctx.lineTo(0, -bellH * 1.3);
    ctx.lineTo(bellW * 0.1, -bellH * 1.0);
    ctx.lineTo(bellW * 0.3, -bellH * 1.24);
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
  domeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.54)`);
  domeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.12)`);
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.68)`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (j.variant === 'shroom') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.arc(-bellW * 0.42, -bellH * 0.45, bellW * 0.12, 0, Math.PI * 2);
    ctx.arc(bellW * 0.36, -bellH * 0.5, bellW * 0.1, 0, Math.PI * 2);
    ctx.arc(0, -bellH * 0.68, bellW * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeX = bellW * 0.28;
  const eyeY = -bellH * 0.2;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.45, eyeY + 4, 4.2, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.45, eyeY + 4, 4.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  if (j.mood === 'happy') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY + 2, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (j.mood === 'boop') {
    ctx.beginPath();
    ctx.moveTo(-eyeX - 3, eyeY - 2);
    ctx.lineTo(-eyeX + 2, eyeY);
    ctx.lineTo(-eyeX - 3, eyeY + 2);
    ctx.moveTo(eyeX + 3, eyeY - 2);
    ctx.lineTo(eyeX - 2, eyeY);
    ctx.lineTo(eyeX + 3, eyeY + 2);
    ctx.stroke();
  } else if (j.blinkTimer < 0) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * eyeX - 3, eyeY);
      ctx.lineTo(dir * eyeX + 3, eyeY);
      ctx.stroke();
    }
  } else {
    const eyes = j.variant === 'alien' ? [-eyeX, 0, eyeX] : [-eyeX, eyeX];
    for (const ex of eyes) {
      const ey = ex === 0 ? eyeY - 5 : eyeY;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${r},${g},${b},0.9)`;
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 0.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    }
  }

  ctx.beginPath();
  if (j.mood === 'boop') {
    ctx.arc(0, eyeY + 4.5, 2.1, 0, Math.PI * 2);
  } else {
    ctx.arc(-1.8, eyeY + 3, 1.8, 0, Math.PI);
    ctx.arc(1.8, eyeY + 3, 1.8, 0, Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}

function updateAndDrawMantas(pal: Palette) {
  for (const m of mantas) {
    m.wingPhase += 0.045;
    m.x += m.vx;
    m.y += m.vy + Math.sin(m.wingPhase * 0.6) * 0.25;
    if (m.x < -80) m.x = W + 80;
    if (m.x > W + 80) m.x = -80;
    if (m.y < -60) m.y = H + 60;
    if (m.y > H + 60) m.y = -60;

    const [r, g, b] = pal.jellyColors[m.colorIdx % pal.jellyColors.length];
    const ang = Math.atan2(m.vy, m.vx);
    const flap = Math.sin(m.wingPhase) * m.size * 0.48;

    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(m.size, 0);
    ctx.quadraticCurveTo(0, -m.size * 0.9 - flap, -m.size * 0.55, 0);
    ctx.quadraticCurveTo(0, m.size * 0.9 + flap, m.size, 0);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.18)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.42)`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Long slender tail
    ctx.beginPath();
    ctx.moveTo(-m.size * 0.5, 0);
    ctx.quadraticCurveTo(-m.size * 1.1, flap * 0.3, -m.size * 1.6, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function updateAndDrawDumbos(pal: Palette) {
  for (const d of dumbos) {
    d.flapPhase += 0.08;
    d.puff *= 0.97;

    if (pointer.down && pointer.active) {
      const dx = pointer.x - d.x;
      const dy = pointer.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 40 && dist < 360) {
        d.vx += (dx / dist) * 0.038;
        d.vy += (dy / dist) * 0.038;
      }
    }

    d.vx += (Math.random() - 0.5) * 0.025;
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
    const rad = d.r * (1 + d.puff * 0.5);
    const earFlap = Math.sin(d.flapPhase) * 0.42;

    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.38)`;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.68)`;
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

    ctx.beginPath();
    ctx.arc(0, 0, rad, Math.PI, 0);
    ctx.bezierCurveTo(rad, rad * 0.85, -rad, rad * 0.85, -rad, 0);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.44)`;
    ctx.fill();
    ctx.stroke();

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
        e.vx += (dx / dist) * 0.095;
        e.vy += (dy / dist) * 0.095;
      }
    } else {
      e.vx += Math.cos(time * 0.0011 + e.phase) * 0.045;
      e.vy += Math.sin(time * 0.0014 + e.phase) * 0.045;
    }

    const mag = Math.hypot(e.vx, e.vy) || 1;
    e.vx = (e.vx / mag) * 1.9;
    e.vy = (e.vy / mag) * 1.9;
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
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.52)`;
    ctx.lineWidth = 4.4;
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
      if (pointer.down && d > 40 && d < 300) {
        f.vx -= (dx / d) * 0.095;
        f.vy -= (dy / d) * 0.095;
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
    s.life -= 0.017;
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
    const orb = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, 125);
    orb.addColorStop(0, `rgba(${pal.rippleColor}, 0.3)`);
    orb.addColorStop(1, `rgba(${pal.rippleColor}, 0)`);
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += rp.thick ? 3.2 : 1.7;
    rp.alpha *= rp.thick ? 0.96 : 0.972;
    if (rp.alpha < 0.015 || rp.r > rp.maxR) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(${pal.rippleColor}, ${rp.alpha})`;
    ctx.lineWidth = rp.thick ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  updateAndDrawMantas(pal);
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
