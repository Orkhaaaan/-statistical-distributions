/**
 * Reproducible randomness.
 *  mulberry32 — tiny, fast 32-bit PRNG, good enough statistically for teaching simulations.
 *  Box–Muller — two uniforms → two independent N(0,1) values.
 * The samplers build χ², t and F literally from Normals: that is the story of the app.
 */
export type RNG = () => number

export function mulberry32(seed: number): RNG {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard Normal generator via the Box–Muller transform (caches the second value). */
export function boxMuller(rng: RNG): () => number {
  let spare: number | null = null
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s }
    let u = 0
    while (u === 0) u = rng()
    const v = rng()
    const r = Math.sqrt(-2 * Math.log(u))
    spare = r * Math.sin(2 * Math.PI * v)
    return r * Math.cos(2 * Math.PI * v)
  }
}

/** χ²(k) for integer k: square k Normals and add them up. */
export function sampleChisq(z: () => number, k: number): number {
  let s = 0
  for (let i = 0; i < k; i++) { const v = z(); s += v * v }
  return s
}

/** t(k) = Z / √(V/k) */
export function sampleT(z: () => number, k: number): number {
  return z() / Math.sqrt(sampleChisq(z, k) / k)
}

/** F(d₁,d₂) = (U/d₁)/(V/d₂) */
export function sampleF(z: () => number, d1: number, d2: number): number {
  return sampleChisq(z, d1) / d1 / (sampleChisq(z, d2) / d2)
}
