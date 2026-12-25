import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUNK_SIZE, chunkPlan, findBiomeOffset, setBiomeShift, worldBiomeBlend, worldBiomeScalar, worldHeight } from './src/world/terrain.ts';
import { Director, lerpAngle } from './src/world/director.ts';
import { WORLD_EVENTS, createEventDirector } from './src/world/eventScheduler.ts';

test('rolling heightfield is bounded, smooth, and deterministic', () => {
  const h0 = worldHeight(0, 0);
  assert.equal(h0, worldHeight(0, 0));
  for (let i = -200; i <= 200; i += 17) {
    const h = worldHeight(i, -i * 0.7);
    assert.ok(Number.isFinite(h) && h > -2.5 && h < 2.5);
  }
  const b = worldBiomeBlend(CHUNK_SIZE * 3, -CHUNK_SIZE * 2);
  assert.ok(b.a >= 0 && b.a < 6 && b.b >= 0 && b.b < 6);
  assert.ok(b.mix >= 0 && b.mix <= 1);
});

test('chunkPlan is repeatable and spawns starter landmarks', () => {
  const p1 = chunkPlan(3, -5, 42);
  const p2 = chunkPlan(3, -5, 42);
  assert.deepEqual(p1, p2);
  assert.equal(chunkPlan(0, -1, 7).landmark, 'soccer');
  assert.equal(chunkPlan(0, 0, 7).landmark, 'spring');
});

test('director steers smoothly toward POIs and respects manual override', () => {
  const d = new Director();
  const hStart = d.heading;
  d.update(0.25, 0, 0, [{ x: 10, z: -12, weight: 2 }]);
  assert.notEqual(d.heading, hStart);
  d.steerManual(0.4);
  const manualHeading = d.heading;
  d.update(0.1, 0, 0, [{ x: -12, z: -12, weight: 5 }]);
  assert.equal(d.heading, manualHeading);
  const wrapped = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
  assert.ok(Math.abs(Math.abs(wrapped) - Math.PI) < 0.05);
});

test('eventDirector starts, ends, and never repeats the same event back-to-back', () => {
  const d = createEventDirector(2);
  assert.equal(d.active, 'none');
  assert.equal(d.tick(1), null);
  assert.equal(d.tick(1.5), 'start');
  assert.ok(WORLD_EVENTS.includes(d.active));
  const first = d.active;
  assert.equal(d.tick(30), 'end');
  assert.equal(d.active, 'none');
  assert.equal(d.lastEvent, first);
  for (let i = 0; i < 12; i++) {
    const next = d.pickNext();
    assert.notEqual(next, d.lastEvent);
    d.force(next);
  }
});

test('findBiomeOffset resolves every biome (0..5 incl. Nether & Tundra) after setBiomeShift', () => {
  try {
    for (let target = 0; target < 6; target++) {
      const off = findBiomeOffset(target);
      setBiomeShift(off.x, off.z);
      const actual = Math.floor(worldBiomeScalar(0, 0)) % 6;
      assert.equal(actual, target, `expected biome ${target}, got ${actual}`);
    }
  } finally {
    setBiomeShift(0, 0);
  }
});
