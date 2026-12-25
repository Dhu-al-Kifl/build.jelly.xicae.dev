export type WorldEventKind =
  | 'none'
  | 'shooting_shower'
  | 'cuddle_nap'
  | 'parade_conga'
  | 'portal_bloom'
  | 'campfire_circle'
  | 'bubble_gale';

export const WORLD_EVENTS: Exclude<WorldEventKind, 'none'>[] = [
  'shooting_shower',
  'cuddle_nap',
  'parade_conga',
  'portal_bloom',
  'campfire_circle',
  'bubble_gale'
];

/** Visual color cue for each of the 6 biomes used on Twin Portal Rings. */
export const BIOME_RING_COLORS = [
  0xe89ec0, // 0: Sakura Meadow
  0xe8a866, // 1: Amber Canyon
  0x66c99e, // 2: Moss Sanctuary
  0x8a75e8, // 3: Twilight Nebula
  0xff551a, // 4: Obsidian Nether (lava!)
  0x7ce0ff  // 5: Crystal Tundra (ice!)
];

export interface EventDirector {
  active: WorldEventKind;
  timer: number;
  cooldown: number;
  shrineCooldown: number;
  lastEvent: WorldEventKind;
  pickNext(rng?: () => number): Exclude<WorldEventKind, 'none'>;
  tick(dt: number): 'start' | 'end' | null;
  force(kind: Exclude<WorldEventKind, 'none'>, duration?: number): void;
}

/**
 * Pure event scheduler (zero Three.js / browser dependency, unit-testable).
 * Avoids repeating the same event back-to-back and keeps quiet gaps between moments.
 */
export function createEventDirector(initialCooldown = 14): EventDirector {
  const d: EventDirector = {
    active: 'none',
    timer: 0,
    cooldown: initialCooldown,
    shrineCooldown: 26,
    lastEvent: 'none',
    pickNext(rng = Math.random) {
      const pool = WORLD_EVENTS.filter((e) => e !== d.lastEvent);
      return pool[Math.floor(rng() * pool.length)];
    },
    tick(dt: number) {
      if (d.active !== 'none') {
        d.timer -= dt;
        if (d.timer <= 0) {
          d.active = 'none';
          d.cooldown = 22 + Math.random() * 18;
          return 'end';
        }
        return null;
      }
      d.cooldown -= dt;
      if (d.cooldown <= 0) {
        const next = d.pickNext();
        d.force(next);
        return 'start';
      }
      return null;
    },
    force(kind: Exclude<WorldEventKind, 'none'>, duration?: number) {
      d.active = kind;
      d.lastEvent = kind;
      d.timer =
        duration ??
        (kind === 'portal_bloom'
          ? 24
          : kind === 'cuddle_nap' || kind === 'campfire_circle'
            ? 19
            : kind === 'shooting_shower'
              ? 16
              : 15);
    }
  };
  return d;
}
