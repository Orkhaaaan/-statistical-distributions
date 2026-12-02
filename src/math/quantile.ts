/**
 * Generic quantile solver: safeguarded Newton–Raphson with a bisection fallback.
 *
 * Lower half (p ≤ 0.5) solves  F(x) = p;  upper half solves  S(x) = 1 − p  using the
 * survival function, so extreme upper quantiles keep full relative precision.
 * Newton steps that leave the current bracket are replaced by bisection
 * (geometric bisection when the bracket is strictly positive — good for χ² and F).
 */
export interface QuantileTarget {
  pdf(x: number): number
  cdf(x: number): number
  sf(x: number): number
  support: [number, number]
}

export function solveQuantile(d: QuantileTarget, p: number, guess: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN
  if (p === 0) return d.support[0]
  if (p === 1) return d.support[1]

  const upper = p > 0.5
  const q = 1 - p
  // g is increasing in x and g' = pdf
  const g = (x: number) => (upper ? q - d.sf(x) : d.cdf(x) - p)

  // ---- 1. bracket the root ------------------------------------------------------
  let lo = d.support[0]
  let hi = d.support[1]
  let x = Number.isFinite(guess) ? guess : 1
  if (x <= lo) x = Number.isFinite(lo) ? lo + 1e-3 : -1
  if (x >= hi) x = hi - 1e-3

  let gx = g(x)
  if (gx < 0) {
    lo = x
    let step = Math.max(1, Math.abs(x))
    while (!Number.isFinite(hi)) {
      const cand = x + step
      if (g(cand) >= 0) hi = cand
      else { lo = cand; step *= 2 }
      if (step > 1e300) return Infinity
    }
  } else {
    hi = x
    let step = Math.max(1, Math.abs(x))
    while (!Number.isFinite(lo)) {
      const cand = x - step
      if (g(cand) <= 0) lo = cand
      else { hi = cand; step *= 2 }
      if (step > 1e300) return -Infinity
    }
  }

  // ---- 2. safeguarded Newton ----------------------------------------------------
  if (!(x > lo && x < hi)) x = bisectPoint(lo, hi)
  for (let i = 0; i < 500; i++) {
    gx = g(x)
    if (gx === 0) return x
    if (gx < 0) lo = x
    else hi = x
    const dens = d.pdf(x)
    let next = dens > 0 && Number.isFinite(dens) ? x - gx / dens : NaN
    if (!(next > lo && next < hi)) next = bisectPoint(lo, hi)
    const dx = Math.abs(next - x)
    x = next
    if (dx <= 1e-15 * Math.abs(x) || hi - lo <= 1e-15 * Math.abs(x) || dx === 0) break
  }
  return x
}

function bisectPoint(lo: number, hi: number): number {
  if (lo > 0 && hi / lo > 4) return Math.sqrt(lo * hi)
  return 0.5 * (lo + hi)
}
