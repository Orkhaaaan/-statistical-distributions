/**
 * Special functions written from scratch.
 *
 *  logGamma  — Lanczos approximation (g = 7, n = 9), reflection formula for x < 0.5
 *  gammaP/Q  — regularized incomplete gamma: power series (x < a+1) or
 *              continued fraction evaluated with the modified Lentz algorithm
 *  betaInc   — regularized incomplete beta I_x(a,b): continued fraction (Lentz),
 *              with the symmetry I_x(a,b) = 1 - I_{1-x}(b,a) for fast convergence
 *  erf/erfc  — via the incomplete gamma: erfc(x) = Q(1/2, x²) for x ≥ 0
 *
 * References: Numerical Recipes (3rd ed.) §6.1–6.4; Lentz (1976); Godfrey's Lanczos coefficients.
 */

const EPS = 1e-16
const TINY = 1e-300
const MAX_ITER = 20000

const LANCZOS_G = 7
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
]
const LOG_SQRT_2PI = 0.9189385332046727 // ln √(2π)

/** ln Γ(x) for x > 0 (and non-integer x < 0 via reflection, returning ln|Γ(x)|). */
export function logGamma(x: number): number {
  if (Number.isNaN(x)) return NaN
  if (x === 1 || x === 2) return 0
  if (x < 0.5) {
    // Reflection: Γ(x)Γ(1−x) = π / sin(πx)
    return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x)
  }
  const z = x - 1
  let a = LANCZOS[0]
  const t = z + LANCZOS_G + 0.5
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i] / (z + i)
  return LOG_SQRT_2PI + (z + 0.5) * Math.log(t) - t + Math.log(a)
}

/** Γ(x) */
export function gamma(x: number): number {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x))
  return Math.exp(logGamma(x))
}

/** ln B(a, b) */
export function logBeta(a: number, b: number): number {
  return logGamma(a) + logGamma(b) - logGamma(a + b)
}

/** Series representation of P(a, x); converges fast for x < a + 1. */
function gammaPSeries(a: number, x: number): number {
  let ap = a
  let sum = 1 / a
  let del = sum
  for (let n = 0; n < MAX_ITER; n++) {
    ap += 1
    del *= x / ap
    sum += del
    if (Math.abs(del) < Math.abs(sum) * EPS) break
  }
  return sum * Math.exp(-x + a * Math.log(x) - logGamma(a))
}

/** Continued fraction for Q(a, x) (modified Lentz); converges fast for x ≥ a + 1. */
function gammaQContinuedFraction(a: number, x: number): number {
  let b = x + 1 - a
  let c = 1 / TINY
  let d = 1 / b
  let h = d
  for (let i = 1; i < MAX_ITER; i++) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b
    if (Math.abs(d) < TINY) d = TINY
    c = b + an / c
    if (Math.abs(c) < TINY) c = TINY
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < EPS) break
  }
  return Math.exp(-x + a * Math.log(x) - logGamma(a)) * h
}

/** Regularized lower incomplete gamma P(a, x) = γ(a, x) / Γ(a). */
export function gammaP(a: number, x: number): number {
  if (x <= 0) return 0
  if (x === Infinity) return 1
  return x < a + 1 ? gammaPSeries(a, x) : 1 - gammaQContinuedFraction(a, x)
}

/** Regularized upper incomplete gamma Q(a, x) = 1 − P(a, x), computed without cancellation. */
export function gammaQ(a: number, x: number): number {
  if (x <= 0) return 1
  if (x === Infinity) return 0
  return x < a + 1 ? 1 - gammaPSeries(a, x) : gammaQContinuedFraction(a, x)
}

/** Continued fraction for I_x(a,b) (Numerical Recipes `betacf`), modified Lentz. */
function betaContinuedFraction(a: number, b: number, x: number): number {
  const qab = a + b
  const qap = a + 1
  const qam = a - 1
  let c = 1
  let d = 1 - (qab * x) / qap
  if (Math.abs(d) < TINY) d = TINY
  d = 1 / d
  let h = d
  for (let m = 1; m < MAX_ITER; m++) {
    const m2 = 2 * m
    // even step
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2))
    d = 1 + aa * d
    if (Math.abs(d) < TINY) d = TINY
    c = 1 + aa / c
    if (Math.abs(c) < TINY) c = TINY
    d = 1 / d
    h *= d * c
    // odd step
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2))
    d = 1 + aa * d
    if (Math.abs(d) < TINY) d = TINY
    c = 1 + aa / c
    if (Math.abs(c) < TINY) c = TINY
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < EPS) break
  }
  return h
}

/**
 * Regularized incomplete beta I_x(a, b).
 * `y` may be passed as an exactly-computed 1 − x to avoid cancellation when x ≈ 1.
 */
export function betaInc(a: number, b: number, x: number, y: number = 1 - x): number {
  if (x <= 0) return 0
  if (y <= 0) return 1
  const lnFront = a * Math.log(x) + b * Math.log(y) - logBeta(a, b)
  if (x < (a + 1) / (a + b + 2)) {
    return (Math.exp(lnFront) * betaContinuedFraction(a, b, x)) / a
  }
  return 1 - (Math.exp(lnFront) * betaContinuedFraction(b, a, y)) / b
}

/** 1 − I_x(a, b), computed without cancellation (= I_{1−x}(b, a)). */
export function betaIncComplement(a: number, b: number, x: number, y: number = 1 - x): number {
  return betaInc(b, a, y, x)
}

/** Complementary error function. */
export function erfc(x: number): number {
  if (Number.isNaN(x)) return NaN
  if (x >= 0) return gammaQ(0.5, x * x)
  return 1 + gammaP(0.5, x * x)
}

/** Error function. */
export function erf(x: number): number {
  if (Math.abs(x) < 0.5) return gammaP(0.5, x * x) * Math.sign(x)
  return 1 - erfc(x)
}
