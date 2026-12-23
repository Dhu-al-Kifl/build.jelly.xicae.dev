import * as THREE from 'three';

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface Ring3D {
  mesh: THREE.Mesh;
  life: number;
  speed: number;
}

export interface SoapBubble3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  phase: number;
}

const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.22);
heartShape.bezierCurveTo(-0.36, 0.02, -0.28, 0.36, 0, 0.14);
heartShape.bezierCurveTo(0.28, 0.36, 0.36, 0.02, 0, -0.22);
const HEART_GEO = new THREE.ExtrudeGeometry(heartShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
HEART_GEO.center();

const STAR_GEO = new THREE.OctahedronGeometry(0.19, 0);
const DOT_GEO = new THREE.SphereGeometry(0.12, 10, 8);
const BUBBLE_GEO = new THREE.SphereGeometry(1, 22, 18);
const RING_GEO = new THREE.TorusGeometry(0.8, 0.06, 8, 28);

export class FxManager3D {
  private particles: Particle3D[] = [];
  private rings: Ring3D[] = [];
  bubbles: SoapBubble3D[] = [];
  private scene: THREE.Scene;
  private petals: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    // Ambient floating pastel petals / confetti dust catching studio light
    const colors = [0xffcfe6, 0xffe4ad, 0xd8c7ff, 0xbef0ff, 0xffffff];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 + Math.random() * 0.08, 8, 6),
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.72 })
      );
      m.scale.set(1.4, 0.5, 1.0);
      m.position.set(
        (Math.random() - 0.5) * 18,
        Math.random() * 11 - 1,
        (Math.random() - 0.5) * 10 - 2
      );
      scene.add(m);
      this.petals.push(m);
    }

    // Seed initial iridescent floating 3D soap bubbles!
    for (let i = 0; i < 11; i++) {
      this.spawnBubble(
        (Math.random() - 0.5) * 13,
        0.8 + Math.random() * 5.8,
        (Math.random() - 0.5) * 6,
        0.34 + Math.random() * 0.42
      );
    }
  }

  spawnBurst(pos: THREE.Vector3, count = 8, kind: 'heart' | 'star' | 'mix' = 'mix') {
    const colors = [0xff7eb6, 0xffdf5e, 0xa8e8ff, 0xd0baff, 0x99f2c8, 0xffffff];
    for (let i = 0; i < count; i++) {
      const isHeart = kind === 'heart' || (kind === 'mix' && i % 2 === 0);
      const geo = isHeart ? HEART_GEO : i % 3 === 0 ? DOT_GEO : STAR_GEO;
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 0.08 + Math.random() * 0.12;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 0.1 + Math.random() * 0.14,
        vz: Math.sin(ang) * spd,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        life: 1,
        maxLife: 1,
        gravity: isHeart ? 0.002 : 0.005
      });
    }
  }

  spawnRing(pos: THREE.Vector3, color = 0xffffff, horizontal = true) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(RING_GEO, mat);
    mesh.position.copy(pos);
    if (horizontal) mesh.rotation.x = Math.PI * 0.5;
    mesh.scale.setScalar(0.3);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: 1, speed: 0.045 });
  }

  spawnBubble(x?: number, y?: number, z?: number, r?: number) {
    if (this.bubbles.length >= 16) return;
    const rad = r ?? 0.36 + Math.random() * 0.42;
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 1.0,
      iridescenceIOR: 1.35,
      transparent: true,
      opacity: 0.36
    });
    const mesh = new THREE.Mesh(BUBBLE_GEO, mat);
    mesh.scale.setScalar(rad);
    mesh.position.set(
      x ?? (Math.random() - 0.5) * 12,
      y ?? 0.5,
      z ?? (Math.random() - 0.5) * 5
    );
    this.scene.add(mesh);
    this.bubbles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.012,
      vy: 0.01 + Math.random() * 0.012,
      vz: (Math.random() - 0.5) * 0.01,
      r: rad,
      phase: Math.random() * Math.PI * 2
    });
  }

  popBubble(idx: number) {
    const b = this.bubbles[idx];
    if (!b) return;
    const pos = b.mesh.position.clone();
    this.spawnBurst(pos, 7, 'star');
    this.spawnRing(pos, 0xe8f9ff, false);
    this.scene.remove(b.mesh);
    (b.mesh.material as THREE.Material).dispose();
    this.bubbles.splice(idx, 1);
  }

  update(time: number, beatPulse: number) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= 0.022;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity;
      p.mesh.position.x += p.vx;
      p.mesh.position.y += p.vy;
      p.mesh.position.z += p.vz;
      p.mesh.rotation.y += p.rotSpeed;
      p.mesh.rotation.x += p.rotSpeed * 0.6;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = p.life;
      p.mesh.scale.setScalar(0.5 + p.life * 0.65);
    }

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= r.speed;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const s = 0.4 + (1 - r.life) * 2.9;
      r.mesh.scale.setScalar(s);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = r.life * 0.78;
    }

    // Update floating soap bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.phase += 0.025;
      b.mesh.position.x += b.vx + Math.sin(b.phase) * 0.008;
      b.mesh.position.y += b.vy;
      b.mesh.position.z += b.vz;
      const pulse = 1 + Math.sin(b.phase * 1.4) * 0.05 + beatPulse * 0.04;
      b.mesh.scale.setScalar(b.r * pulse);
      if (b.mesh.position.y > 8.5) {
        this.scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.bubbles.splice(i, 1);
      }
    }
    if (this.bubbles.length < 11 && Math.random() < 0.03) {
      this.spawnBubble();
    }

    // Gentle drifting ambient petals
    for (let i = 0; i < this.petals.length; i++) {
      const pt = this.petals[i];
      pt.position.y -= 0.008 + (i % 3) * 0.003;
      pt.position.x += Math.sin(time * 0.7 + i) * 0.008;
      pt.rotation.y += 0.015;
      pt.rotation.z += 0.01;
      if (pt.position.y < -0.5) {
        pt.position.y = 9.5;
        pt.position.x = (Math.random() - 0.5) * 18;
      }
    }
  }
}
