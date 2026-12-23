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
    bgBottom: '#041022',
    jellyColors: [
      [103, 232, 249],
      [167, 139, 250],
      [56, 189, 248],
      [196, 181, 253]
    ],
    fishColor: 'rgba(165, 243, 252, 0.55)',
    rippleColor: '103, 232, 249'
  },
  {
    name: 'Moonlit Jade',
    bgTop: '#010707',
    bgBottom: '#031a18',
    jellyColors: [
      [52, 211, 153],
      [94, 234, 212],
      [110, 231, 183],
      [56, 189, 248]
    ],
    fishColor: 'rgba(167, 243, 208, 0.55)',
    rippleColor: '52, 211, 153'
  },
  {
    name: 'Warm Twilight',
    bgTop: '#06030a',
    bgBottom: '#160a1e',
    jellyColors: [
      [251, 146, 60],
      [244, 114, 182],
      [192, 132, 252],
      [253, 186, 116]
    ],
    fishColor: 'rgba(253, 186, 116, 0.52)',
    rippleColor: '244, 114, 182'
  }
];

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
  tentacles: TentacleNode[][];
  tentacleSegLen: number;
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

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface Plankton {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

const canvas = document.getElementById('ocean-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const promptEl = document.getElementById('sanctuary-prompt')!;
const audio = new CalmAudio();

let W = window.innerWidth;
let H = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let paletteIdx = 0;

const pointer = { x: W * 0.5, y: H * 0.5, active: false, lastMove: 0 };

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

function createJellyfish(x: number, y: number, radius: number, colorIdx: number): Jellyfish {
  const numTentacles = radius > 34 ? 11 : 7;
  const numNodes = radius > 34 ? 16 : 12;
  const segLen = radius * 0.24;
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
    vx: (Math.random() - 0.5) * 0.3,
    vy: -0.2 - Math.random() * 0.3,
    angle: (Math.random() - 0.5) * 0.6,
    targetAngle: (Math.random() - 0.5) * 0.6,
    radius,
    phase: Math.random() * Math.PI * 2,
    pulseSpeed: 0.022 + Math.random() * 0.012,
    colorIdx,
    tentacles,
    tentacleSegLen: segLen
  };
}

const jellies: Jellyfish[] = Array.from({ length: 8 }, (_, i) =>
  createJellyfish(
    Math.random() * W,
    Math.random() * H,
    22 + (i % 4) * 10 + Math.random() * 6,
    i % 4
  )
);

const fishes: Fish[] = Array.from({ length: 28 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 1.4,
  vy: (Math.random() - 0.5) * 0.7,
  size: 5 + Math.random() * 5.5,
  phase: Math.random() * Math.PI * 2,
  speed: 0.9 + Math.random() * 0.55
}));

const planktons: Plankton[] = Array.from({ length: 70 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 0.2,
  vy: -0.05 - Math.random() * 0.15,
  r: 0.8 + Math.random() * 1.8,
  alpha: 0.18 + Math.random() * 0.45,
  phase: Math.random() * Math.PI * 2
}));

const ripples: Ripple[] = [];

function spawnRipple(x: number, y: number) {
  ripples.push({ x, y, r: 6, alpha: 0.65 });
  if (ripples.length > 24) ripples.shift();
}

function enterFullscreen() {
  promptEl.classList.add('fade-out');
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

canvas.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  pointer.lastMove = performance.now();
  if (Math.random() < 0.25) {
    planktons.push({
      x: e.clientX + (Math.random() - 0.5) * 14,
      y: e.clientY + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.15 - Math.random() * 0.25,
      r: 1 + Math.random() * 1.6,
      alpha: 0.5,
      phase: Math.random() * Math.PI * 2
    });
    if (planktons.length > 105) planktons.shift();
  }
});

canvas.addEventListener('pointerdown', (e) => {
  enterFullscreen();
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  pointer.lastMove = performance.now();
  spawnRipple(e.clientX, e.clientY);
  audio.playRippleChime(e.clientY / Math.max(1, H));
});

// Controls
const btnSound = document.getElementById('btn-sound')!;
const btnBreathe = document.getElementById('btn-breathe')!;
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

  // Gentle organic steering
  if (Math.random() < 0.01) {
    j.targetAngle = (Math.random() - 0.5) * 1.1;
  }
  j.angle += (j.targetAngle - j.angle) * 0.015;

  // Fluid propulsion on bell contraction
  const speed = 0.018 + thrust * 0.045;
  j.vx += Math.sin(j.angle) * speed;
  j.vy -= Math.cos(j.angle) * speed;

  // Soft pointer repulsion/swirl
  if (pointer.active && performance.now() - pointer.lastMove < 4000) {
    const dx = j.x - pointer.x;
    const dy = j.y - pointer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 160 && dist > 1) {
      const f = (1 - dist / 160) * 0.08;
      j.vx += (dx / dist) * f;
      j.vy += (dy / dist) * f;
    }
  }

  j.vx *= 0.975;
  j.vy *= 0.975;
  j.vy += 0.012; // subtle buoyancy drift
  j.x += j.vx;
  j.y += j.vy;

  // Wrap gently around ocean edges
  const pad = j.radius * 3.5;
  if (j.y < -pad) j.y = H + pad * 0.6;
  if (j.y > H + pad) j.y = -pad * 0.6;
  if (j.x < -pad) j.x = W + pad * 0.5;
  if (j.x > W + pad) j.x = -pad * 0.5;

  const bellW = j.radius * (1 + pulse * 0.14);
  const bellH = j.radius * (0.76 - pulse * 0.1);
  const [r, g, b] = pal.jellyColors[j.colorIdx % pal.jellyColors.length];

  // Update Verlet tentacles anchored to bell rim
  const cosA = Math.cos(j.angle);
  const sinA = Math.sin(j.angle);
  for (let t = 0; t < j.tentacles.length; t++) {
    const chain = j.tentacles[t];
    const frac = (t / Math.max(1, j.tentacles.length - 1)) * 2 - 1;
    const anchorLocalX = frac * bellW * 0.72;
    const anchorLocalY = bellH * 0.25;
    chain[0].x = j.x + anchorLocalX * cosA - anchorLocalY * sinA;
    chain[0].y = j.y + anchorLocalX * sinA + anchorLocalY * cosA;

    for (let n = 1; n < chain.length; n++) {
      const node = chain[n];
      const vx = (node.x - node.ox) * 0.92;
      const vy = (node.y - node.oy) * 0.92;
      node.ox = node.x;
      node.oy = node.y;
      const drift = Math.sin(time * 0.0014 + t * 0.6 + n * 0.35) * 0.14;
      node.x += vx + drift;
      node.y += vy + 0.18;

      if (pointer.active && performance.now() - pointer.lastMove < 3500) {
        const pdx = node.x - pointer.x;
        const pdy = node.y - pointer.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < 90 && pdist > 1) {
          const push = (1 - pdist / 90) * 1.1;
          node.x += (pdx / pdist) * push;
          node.y += (pdy / pdist) * push;
        }
      }
    }

    // Distance constraints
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

    // Draw silky tentacle curve
    ctx.beginPath();
    ctx.moveTo(chain[0].x, chain[0].y);
    for (let n = 1; n < chain.length - 1; n++) {
      const mx = (chain[n].x + chain[n + 1].x) * 0.5;
      const my = (chain[n].y + chain[n + 1].y) * 0.5;
      ctx.quadraticCurveTo(chain[n].x, chain[n].y, mx, my);
    }
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.28)`;
    ctx.lineWidth = t % 2 === 0 ? 1.8 : 1.05;
    ctx.stroke();
  }

  // Draw bioluminescent bell
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.angle);

  const glow = ctx.createRadialGradient(0, -bellH * 0.2, bellW * 0.08, 0, 0, bellW * 1.45);
  glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.42)`);
  glow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.14)`);
  glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, bellW * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-bellW, bellH * 0.25);
  ctx.bezierCurveTo(-bellW * 0.95, -bellH * 1.1, bellW * 0.95, -bellH * 1.1, bellW, bellH * 0.25);
  ctx.quadraticCurveTo(0, bellH * 0.05, -bellW, bellH * 0.25);
  ctx.closePath();

  const domeGrad = ctx.createLinearGradient(0, -bellH, 0, bellH * 0.3);
  domeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.48)`);
  domeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.08)`);
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

function updateAndDrawFish(pal: Palette) {
  ctx.fillStyle = pal.fishColor;
  for (let i = 0; i < fishes.length; i++) {
    const f = fishes[i];
    f.phase += 0.16;

    // Gentle Boids schooling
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
        if (d < 24) {
          sepX -= dx / d;
          sepY -= dy / d;
        }
      }
    }
    if (count > 0) {
      f.vx += ((alignX / count) - f.vx) * 0.02 + ((cohX / count - f.x) * 0.0005) + sepX * 0.04;
      f.vy += ((alignY / count) - f.vy) * 0.02 + ((cohY / count - f.y) * 0.0005) + sepY * 0.04;
    }

    if (pointer.active && performance.now() - pointer.lastMove < 4000) {
      const dx = f.x - pointer.x;
      const dy = f.y - pointer.y;
      const d = Math.hypot(dx, dy);
      if (d < 120 && d > 1) {
        f.vx += (dx / d) * 0.12;
        f.vy += (dy / d) * 0.12;
      }
    }

    const mag = Math.hypot(f.vx, f.vy) || 1;
    const targetSpeed = f.speed;
    f.vx = (f.vx / mag) * targetSpeed;
    f.vy = (f.vy / mag) * targetSpeed;

    f.x += f.vx;
    f.y += f.vy;
    if (f.x < -20) f.x = W + 20;
    if (f.x > W + 20) f.x = -20;
    if (f.y < -20) f.y = H + 20;
    if (f.y > H + 20) f.y = -20;

    const ang = Math.atan2(f.vy, f.vx);
    const wag = Math.sin(f.phase) * 0.35;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(f.size * 1.1, 0);
    ctx.quadraticCurveTo(0, f.size * 0.48, -f.size * 0.9, wag * f.size);
    ctx.lineTo(-f.size * 1.45, -f.size * 0.34 + wag * f.size);
    ctx.lineTo(-f.size * 1.45, f.size * 0.34 + wag * f.size);
    ctx.lineTo(-f.size * 0.9, wag * f.size);
    ctx.quadraticCurveTo(0, -f.size * 0.48, f.size * 1.1, 0);
    ctx.fill();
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

  // Subtle ambient plankton
  for (const p of planktons) {
    p.phase += 0.02;
    p.x += p.vx + Math.sin(p.phase) * 0.08;
    p.y += p.vy;
    if (p.y < -10) p.y = H + 10;
    if (p.x < -10) p.x = W + 10;
    if (p.x > W + 10) p.x = -10;
    ctx.fillStyle = `rgba(${pal.rippleColor}, ${p.alpha * (0.65 + 0.35 * Math.sin(p.phase))})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ripples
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
  for (const j of jellies) {
    updateAndDrawJelly(j, pal, time);
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
