export interface PointOfInterest {
  x: number;
  z: number;
  weight: number;
}

export function lerpAngle(a: number, b: number, t: number): number {
  const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * t;
}

/**
 * Watch-first "Follow the Fun" autopilot steering AI.
 * Gently curves toward nearby playful landmarks/mobs or meanders in lazy scenic arcs.
 * Yields immediately to manual drag steering and resumes seamlessly after idle time.
 */
export class Director {
  heading = 0; // 0 = facing -Z
  manualTimer = 0;
  private wanderPhase = 0.7;
  private orbitTimer = 0;
  private orbitCenterX = 0;
  private orbitCenterZ = 0;

  steerManual(deltaYaw: number): void {
    this.heading += deltaYaw;
    this.manualTimer = 3.6;
    this.orbitTimer = 0;
  }

  startOrbit(x: number, z: number, duration = 4.2): void {
    if (this.manualTimer > 0) return;
    this.orbitCenterX = x;
    this.orbitCenterZ = z;
    this.orbitTimer = duration;
  }

  update(dt: number, px: number, pz: number, pois: PointOfInterest[]): number {
    this.wanderPhase += dt * 0.28;
    if (this.manualTimer > 0) {
      this.manualTimer = Math.max(0, this.manualTimer - dt);
      return this.heading;
    }

    if (this.orbitTimer > 0) {
      this.orbitTimer = Math.max(0, this.orbitTimer - dt);
      const dx = this.orbitCenterX - px;
      const dz = this.orbitCenterZ - pz;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.5) {
        const toCenter = Math.atan2(-dx, -dz);
        const tangent = toCenter + Math.PI * 0.44;
        this.heading = lerpAngle(this.heading, tangent, 1 - Math.exp(-2.2 * dt));
        return this.heading;
      }
    }

    // Pick highest-appeal nearby POI generally ahead so the camera rarely whips 180°.
    let bestScore = 0;
    let targetAngle: number | null = null;
    const fx = -Math.sin(this.heading);
    const fz = -Math.cos(this.heading);

    for (const poi of pois) {
      const dx = poi.x - px;
      const dz = poi.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < 3.2 || d > 28) continue;
      const dot = (dx * fx + dz * fz) / d;
      if (dot < -0.15) continue;
      const score = (poi.weight * (0.65 + dot * 0.5)) / (4 + d * 0.35);
      if (score > bestScore) {
        bestScore = score;
        targetAngle = Math.atan2(-dx, -dz);
      }
    }

    if (targetAngle !== null) {
      this.heading = lerpAngle(this.heading, targetAngle, 1 - Math.exp(-1.55 * dt));
    } else {
      // Relaxed sweeping figure-8 meadow stroll.
      const drift = Math.sin(this.wanderPhase) * 0.42 + Math.sin(this.wanderPhase * 0.37) * 0.25;
      this.heading += drift * dt;
    }
    return this.heading;
  }
}
