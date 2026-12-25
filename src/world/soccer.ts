import * as THREE from 'three';
import { worldHeight } from './terrain';

export interface SoccerHub {
  ball: THREE.Mesh;
  hoop: THREE.Mesh;
  bandMat: THREE.MeshStandardMaterial;
  vel: THREE.Vector3;
  centerX: number;
  centerZ: number;
  goalOffsetX: number;
  goalOffsetZ: number;
  active: boolean;
  scoreCooldown: number;
}

export function createSoccerHub(scene: THREE.Scene): SoccerHub {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 22, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xfffaf0,
      roughness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14
    })
  );
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xff7fb8, roughness: 0.28 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.055, 8, 28), bandMat);
  ball.add(band);
  ball.visible = false;

  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.12, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0xffe46b })
  );
  hoop.rotation.x = Math.PI * 0.5;
  hoop.visible = false;

  scene.add(ball, hoop);
  return {
    ball,
    hoop,
    bandMat,
    vel: new THREE.Vector3(),
    centerX: 0,
    centerZ: 0,
    goalOffsetX: 3.6,
    goalOffsetZ: 0,
    active: false,
    scoreCooldown: 0
  };
}

export function placeSoccerHub(hub: SoccerHub, wx: number, wz: number, angle: number, tint: number): void {
  hub.active = true;
  hub.centerX = wx;
  hub.centerZ = wz;
  hub.goalOffsetX = Math.cos(angle) * 4.4;
  hub.goalOffsetZ = Math.sin(angle) * 4.4;
  hub.ball.position.set(wx, worldHeight(wx, wz) + 0.56, wz);
  hub.vel.set(0, 0, 0);
  const gx = wx + hub.goalOffsetX;
  const gz = wz + hub.goalOffsetZ;
  hub.hoop.position.set(gx, worldHeight(gx, gz) + 0.16, gz);
  hub.bandMat.color.setHex(tint);
  hub.ball.visible = true;
  hub.hoop.visible = true;
  hub.scoreCooldown = 0;
}

export function hideSoccerHub(hub: SoccerHub): void {
  hub.active = false;
  hub.ball.visible = false;
  hub.hoop.visible = false;
}

export function kickBallTowardGoal(hub: SoccerHub): void {
  if (!hub.active) return;
  const dx = hub.hoop.position.x - hub.ball.position.x;
  const dz = hub.hoop.position.z - hub.ball.position.z;
  const flight = 0.78;
  hub.vel.set(dx / flight, 4.4, dz / flight);
}

export function nudgeBall(hub: SoccerHub, fromX: number, fromZ: number, radius: number, power = 5.4): boolean {
  if (!hub.active) return false;
  const dx = hub.ball.position.x - fromX;
  const dz = hub.ball.position.z - fromZ;
  const d = Math.hypot(dx, dz);
  if (d < 0.01 || d > radius + 0.56) return false;
  if (hub.vel.x * dx + hub.vel.z * dz > 1.8) return false;
  hub.vel.set((dx / d) * power, 3.1, (dz / d) * power);
  return true;
}

export function updateSoccerHub(hub: SoccerHub, dt: number, time: number): boolean {
  if (!hub.active) return false;
  hub.scoreCooldown = Math.max(0, hub.scoreCooldown - dt);
  hub.vel.y -= 12 * dt;
  hub.ball.position.addScaledVector(hub.vel, dt);

  const ground = worldHeight(hub.ball.position.x, hub.ball.position.z) + 0.56;
  if (hub.ball.position.y < ground) {
    hub.ball.position.y = ground;
    hub.vel.y = hub.vel.y < -0.6 ? -hub.vel.y * 0.58 : 0;
    const drag = Math.exp(-2.1 * dt);
    hub.vel.x *= drag;
    hub.vel.z *= drag;
  }

  // Keep ball softly tethered around its meadow clearing so it stays playable!
  const dx = hub.ball.position.x - hub.centerX;
  const dz = hub.ball.position.z - hub.centerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > 8.5) {
    const nx = dx / dist;
    const nz = dz / dist;
    hub.ball.position.x = hub.centerX + nx * 8.5;
    hub.ball.position.z = hub.centerZ + nz * 8.5;
    const dot = Math.max(0, hub.vel.x * nx + hub.vel.z * nz);
    hub.vel.x -= 1.65 * dot * nx;
    hub.vel.z -= 1.65 * dot * nz;
  }

  hub.ball.rotation.x += hub.vel.z * dt * 1.6;
  hub.ball.rotation.z -= hub.vel.x * dt * 1.6;
  hub.hoop.scale.setScalar(1 + 0.08 * Math.sin(time * 3.4));

  const gdx = hub.ball.position.x - hub.hoop.position.x;
  const gdz = hub.ball.position.z - hub.hoop.position.z;
  if (hub.scoreCooldown <= 0 && Math.hypot(gdx, gdz) < 1.2 && hub.ball.position.y - hub.hoop.position.y < 1.3) {
    hub.scoreCooldown = 2.0;
    // Flip goal hoop to the opposite side of the hub!
    hub.goalOffsetX = -hub.goalOffsetX;
    hub.goalOffsetZ = -hub.goalOffsetZ;
    const gx = hub.centerX + hub.goalOffsetX;
    const gz = hub.centerZ + hub.goalOffsetZ;
    hub.hoop.position.set(gx, worldHeight(gx, gz) + 0.16, gz);
    hub.vel.set((hub.centerX - hub.ball.position.x) * 0.7, 5.2, (hub.centerZ - hub.ball.position.z) * 0.7);
    return true;
  }
  return false;
}
