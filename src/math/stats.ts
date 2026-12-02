/** Descriptive statistics, goodness-of-fit helpers, histograms. */

export interface SampleMoments { n: number; mean: number; variance: number; skewness: number; exKurtosis: number }

/** Sample moments: unbiased variance (n−1); skewness g₁ and excess kurtosis g₂ (biased, as scipy's default). */
export function sampleMoments(xs: ArrayLike<number>): SampleMoments {
  const n = xs.length
  let m = 0
  for (let i = 0; i < n; i++) m += xs[i]
  m /= n
  let m2 = 0, m3 = 0, m4 = 0
  for (let i = 0; i < n; i++) {
    const d = xs[i] - m
    const d2 = d * d
    m2 += d2; m3 += d2 * d; m4 += d2 * d2
  }
  m2 /= n; m3 /= n; m4 /= n
  return {
    n, mean: m,
    variance: n > 1 ? (m2 * n) / (n - 1) : NaN,
    skewness: m3 / Math.pow(m2, 1.5),
    exKurtosis: m4 / (m2 * m2) - 3,
  }
}

/** Streaming accumulator (Welford / Terriberry update) for live simulation tables. */
export class RunningMoments {
  n = 0
  private m = 0
  private M2 = 0
  private M3 = 0
  private M4 = 0
  push(x: number) {
    const n1 = this.n
    this.n++
    const n = this.n
    const delta = x - this.m
    const dn = delta / n
    const dn2 = dn * dn
    const term1 = delta * dn * n1
    this.m += dn
    this.M4 += term1 * dn2 * (n * n - 3 * n + 3) + 6 * dn2 * this.M2 - 4 * dn * this.M3
    this.M3 += term1 * dn * (n - 2) - 3 * dn * this.M2
    this.M2 += term1
  }
  get(): SampleMoments {
    const n = this.n
    return {
      n, mean: this.m,
      variance: n > 1 ? this.M2 / (n - 1) : NaN,
      skewness: n > 2 ? (Math.sqrt(n) * this.M3) / Math.pow(this.M2, 1.5) : NaN,
      exKurtosis: n > 3 ? (n * this.M4) / (this.M2 * this.M2) - 3 : NaN,
    }
  }
}

/** One-sample Kolmogorov–Smirnov statistic D = sup |Fₙ(x) − F(x)| on a sorted sample. */
export function ksStatistic(sorted: ArrayLike<number>, cdf: (x: number) => number): number {
  const n = sorted.length
  let D = 0
  for (let i = 0; i < n; i++) {
    const F = cdf(sorted[i])
    D = Math.max(D, (i + 1) / n - F, F - i / n)
  }
  return D
}

/** Asymptotic Kolmogorov p-value P(K > λ), λ = (√n + 0.12 + 0.11/√n)·D (Stephens 1970). */
export function ksPValue(D: number, n: number): number {
  const sn = Math.sqrt(n)
  const lambda = (sn + 0.12 + 0.11 / sn) * D
  if (lambda < 1e-3) return 1
  let sum = 0
  for (let j = 1; j <= 100; j++) {
    const term = 2 * (j % 2 === 1 ? 1 : -1) * Math.exp(-2 * j * j * lambda * lambda)
    sum += term
    if (Math.abs(term) < 1e-12) break
  }
  return Math.min(Math.max(sum, 0), 1)
}

/** Q-Q points (theoretical quantile, empirical quantile), thinned to at most `maxPoints`. */
export function qqPoints(sorted: ArrayLike<number>, quantile: (p: number) => number, maxPoints = 200): [number, number][] {
  const n = sorted.length
  const out: [number, number][] = []
  const step = Math.max(1, Math.floor(n / maxPoints))
  for (let i = 0; i < n; i += step) out.push([quantile((i + 0.5) / n), sorted[i]])
  return out
}

export interface Bin { x0: number; x1: number; count: number; density: number }

/** Histogram as density: count / (n · width), so it is directly comparable with a pdf. */
export function histogram(xs: ArrayLike<number>, lo: number, hi: number, bins: number): Bin[] {
  const counts = new Array<number>(bins).fill(0)
  const w = (hi - lo) / bins
  for (let i = 0; i < xs.length; i++) {
    const b = Math.floor((xs[i] - lo) / w)
    if (b >= 0 && b < bins) counts[b]++
  }
  const n = xs.length || 1
  return counts.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, count: c, density: c / (n * w) }))
}

export function mean(xs: ArrayLike<number>): number {
  let s = 0
  for (let i = 0; i < xs.length; i++) s += xs[i]
  return s / xs.length
}

/** Unbiased sample variance (n − 1 in the denominator). */
export function variance(xs: ArrayLike<number>): number {
  const m = mean(xs)
  let s = 0
  for (let i = 0; i < xs.length; i++) s += (xs[i] - m) ** 2
  return s / (xs.length - 1)
}
