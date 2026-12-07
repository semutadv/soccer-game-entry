// Golden Boot Club — a tiny seeded random generator (mulberry32).
// The match uses it for kick-off scatter, AI jitter and crowd noise so a
// screenshot URL with ?seed=N always rebuilds the same opening scene.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a number in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array from a rng function.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A stable hash of a short string, for turning a word seed into a number.
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
