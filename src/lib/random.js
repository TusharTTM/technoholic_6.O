/**
 * Deterministic pseudo-random generator so the generated foliage, skyline and
 * hills look identical on every render (and on every reload) without shipping
 * a single raster asset.
 */
export function seeded(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const range = (rand, min, max) => min + rand() * (max - min)

export const pick = (rand, list) => list[Math.floor(rand() * list.length)]

/** Round to 2 decimals — keeps generated SVG markup compact. */
export const r2 = (n) => Math.round(n * 100) / 100
