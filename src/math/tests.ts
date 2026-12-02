/**
 * Classical hypothesis tests built on the χ², t and F distributions.
 * Each returns the statistic, its reference distribution, p-value and the rejection region,
 * so the UI can animate Question → Statistic → Distribution → Rejection region → Verdict.
 */
import { chisq } from './chisq'
import { studentT } from './studentt'
import { fisherF } from './fisherf'
import { mean, variance } from './stats'
import type { Distribution } from './types'

export type Tail = 'two' | 'left' | 'right'

export interface TestResult {
  statistic: number
  /** Symbol of the statistic, e.g. "t", "χ²", "F". */
  symbol: string
  dist: Distribution
  tail: Tail
  pValue: number
  alpha: number
  /** Critical value(s): one number for one-sided tests, [lo, hi] for two-sided. */
  critical: number[]
  reject: boolean
  details: Record<string, number>
}

export function pValueFor(dist: Distribution, stat: number, tail: Tail): number {
  if (tail === 'right') return dist.sf(stat)
  if (tail === 'left') return dist.cdf(stat)
  // two-sided: symmetric for t, "doubled smaller tail" for χ² and F
  return Math.min(1, 2 * Math.min(dist.cdf(stat), dist.sf(stat)))
}

export function criticalFor(dist: Distribution, alpha: number, tail: Tail): number[] {
  if (tail === 'right') return [dist.quantile(1 - alpha)]
  if (tail === 'left') return [dist.quantile(alpha)]
  return [dist.quantile(alpha / 2), dist.quantile(1 - alpha / 2)]
}

function finish(statistic: number, symbol: string, dist: Distribution, tail: Tail, alpha: number, details: Record<string, number>): TestResult {
  const pValue = pValueFor(dist, statistic, tail)
  return { statistic, symbol, dist, tail, pValue, alpha, critical: criticalFor(dist, alpha, tail), reject: pValue < alpha, details }
}

/** χ² goodness of fit: Σ (O − E)² / E  ~ χ²(k − 1) under H₀. */
export function chiSquareGOF(observed: number[], probs?: number[], alpha = 0.05): TestResult & { expected: number[] } {
  const n = observed.reduce((s, v) => s + v, 0)
  const k = observed.length
  const p = probs ?? new Array(k).fill(1 / k)
  const expected = p.map((pi) => pi * n)
  const stat = observed.reduce((s, o, i) => s + (o - expected[i]) ** 2 / expected[i], 0)
  return { ...finish(stat, 'χ²', chisq(k - 1), 'right', alpha, { n, df: k - 1 }), expected }
}

/** χ² test of independence on an r × c contingency table (no Yates correction). */
export function chiSquareIndependence(table: number[][], alpha = 0.05): TestResult & { expected: number[][] } {
  const r = table.length
  const c = table[0].length
  const rowSums = table.map((row) => row.reduce((s, v) => s + v, 0))
  const colSums = table[0].map((_, j) => table.reduce((s, row) => s + row[j], 0))
  const n = rowSums.reduce((s, v) => s + v, 0)
  const expected = table.map((_, i) => table[0].map((__, j) => (rowSums[i] * colSums[j]) / n))
  let stat = 0
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) stat += (table[i][j] - expected[i][j]) ** 2 / expected[i][j]
  const df = (r - 1) * (c - 1)
  // Cramér's V as an effect size
  const cramerV = Math.sqrt(stat / (n * Math.min(r - 1, c - 1)))
  return { ...finish(stat, 'χ²', chisq(df), 'right', alpha, { n, df, cramerV }), expected }
}

/** Confidence interval for σ² from (n−1)S²/σ² ~ χ²(n−1). */
export function varianceCI(xs: number[], alpha = 0.05) {
  const n = xs.length
  const s2 = variance(xs)
  const dist = chisq(n - 1)
  const qLo = dist.quantile(alpha / 2)
  const qHi = dist.quantile(1 - alpha / 2)
  return { n, s2, df: n - 1, qLo, qHi, lo: ((n - 1) * s2) / qHi, hi: ((n - 1) * s2) / qLo, dist }
}

/** One-sample t-test: t = (x̄ − μ₀) / (s/√n) ~ t(n−1). */
export function tTestOneSample(xs: number[], mu0: number, alpha = 0.05, tail: Tail = 'two'): TestResult {
  const n = xs.length
  const m = mean(xs)
  const s = Math.sqrt(variance(xs))
  const t = (m - mu0) / (s / Math.sqrt(n))
  return finish(t, 't', studentT(n - 1), tail, alpha, { n, mean: m, sd: s, df: n - 1, cohenD: (m - mu0) / s })
}

/** Welch's two-sample t-test (unequal variances) with Welch–Satterthwaite df. */
export function tTestWelch(x: number[], y: number[], alpha = 0.05, tail: Tail = 'two'): TestResult {
  const n1 = x.length, n2 = y.length
  const v1 = variance(x) / n1, v2 = variance(y) / n2
  const t = (mean(x) - mean(y)) / Math.sqrt(v1 + v2)
  const df = (v1 + v2) ** 2 / (v1 ** 2 / (n1 - 1) + v2 ** 2 / (n2 - 1))
  const pooledSd = Math.sqrt(((n1 - 1) * variance(x) + (n2 - 1) * variance(y)) / (n1 + n2 - 2))
  return finish(t, 't', studentT(df), tail, alpha, { n1, n2, mean1: mean(x), mean2: mean(y), df, cohenD: (mean(x) - mean(y)) / pooledSd })
}

/** Paired t-test = one-sample t-test on the differences x − y. */
export function tTestPaired(x: number[], y: number[], alpha = 0.05, tail: Tail = 'two'): TestResult {
  const d = x.map((v, i) => v - y[i])
  const r = tTestOneSample(d, 0, alpha, tail)
  return { ...r, details: { ...r.details, meanDiff: r.details.mean } }
}

/** F-test for equality of two variances: F = s₁²/s₂² ~ F(n₁−1, n₂−1). */
export function fTestVariances(x: number[], y: number[], alpha = 0.05, tail: Tail = 'two'): TestResult {
  const F = variance(x) / variance(y)
  return finish(F, 'F', fisherF(x.length - 1, y.length - 1), tail, alpha, { s1sq: variance(x), s2sq: variance(y), d1: x.length - 1, d2: y.length - 1 })
}

/** One-way ANOVA: F = MSB / MSW ~ F(k−1, N−k). */
export function anovaOneWay(groups: number[][], alpha = 0.05): TestResult {
  const k = groups.length
  const N = groups.reduce((s, g) => s + g.length, 0)
  const grand = groups.reduce((s, g) => s + g.reduce((a, b) => a + b, 0), 0) / N
  let ssb = 0, ssw = 0
  for (const g of groups) {
    const m = mean(g)
    ssb += g.length * (m - grand) ** 2
    for (const v of g) ssw += (v - m) ** 2
  }
  const dfb = k - 1, dfw = N - k
  const F = ssb / dfb / (ssw / dfw)
  return finish(F, 'F', fisherF(dfb, dfw), 'right', alpha, { ssb, ssw, dfb, dfw, msb: ssb / dfb, msw: ssw / dfw, etaSq: ssb / (ssb + ssw) })
}
