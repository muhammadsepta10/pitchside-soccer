// Seeded pseudo-random numbers (mulberry32): the only source of chance in the Match simulation,
// so the same seed always plays the same Match.

/** A generator state for `seed` (any integer). */
export function createRandom(seed) {
  return { s: (seed | 0) ^ 0x9e3779b9 };
}

/** The next number in [0, 1) from `rng`, advancing it. */
export function nextRandom(rng) {
  rng.s = (rng.s + 0x6d2b79f5) | 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A number in [min, max) from `rng`. */
export function randomBetween(rng, min, max) {
  return min + (max - min) * nextRandom(rng);
}
