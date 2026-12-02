/**
 * Where ML uses χ², t and F — small, dependency-free implementations.
 *  chi2Scores  — the statistic behind sklearn.feature_selection.chi2 / SelectKBest(chi2)
 *  fClassif    — ANOVA F per feature (sklearn.feature_selection.f_classif)
 *  ols         — least squares with coefficient t-tests and the overall F-test
 *  nestedF     — "is adding these features worth it?"
 *  cvTTests    — naive paired t vs. Nadeau & Bengio (2003) corrected resampled t
 */
import { chisq } from './chisq'
import { studentT } from './studentt'
import { fisherF } from './fisherf'
import { anovaOneWay } from './tests'
import { mean, variance } from './stats'
import { boxMuller, mulberry32 } from './rng'

/** sklearn-style χ² score: for each feature j, Σ_c (O_cj − E_cj)² / E_cj with O = class-wise feature sums. */
export function chi2Scores(X: number[][], y: number[]): { scores: number[]; p: number[]; df: number } {
  const classes = [...new Set(y)].sort((a, b) => a - b)
  const n = X.length
  const m = X[0].length
  const featureTotals = new Array(m).fill(0)
  const observed = classes.map(() => new Array(m).fill(0))
  const classFreq = classes.map((c) => y.filter((v) => v === c).length / n)
  for (let i = 0; i < n; i++) {
    const ci = classes.indexOf(y[i])
    for (let j = 0; j < m; j++) { observed[ci][j] += X[i][j]; featureTotals[j] += X[i][j] }
  }
  const scores = new Array(m).fill(0)
  for (let j = 0; j < m; j++) {
    for (let c = 0; c < classes.length; c++) {
      const e = classFreq[c] * featureTotals[j]
      scores[j] += (observed[c][j] - e) ** 2 / e
    }
  }
  const dist = chisq(classes.length - 1)
  return { scores, p: scores.map((s) => dist.sf(s)), df: classes.length - 1 }
}

/** ANOVA F-value of each feature against the class label. */
export function fClassif(X: number[][], y: number[]): { scores: number[]; p: number[] } {
  const classes = [...new Set(y)].sort((a, b) => a - b)
  const m = X[0].length
  const scores: number[] = [], p: number[] = []
  for (let j = 0; j < m; j++) {
    const groups = classes.map((c) => X.filter((_, i) => y[i] === c).map((row) => row[j]))
    const r = anovaOneWay(groups)
    scores.push(r.statistic); p.push(r.pValue)
  }
  return { scores, p }
}

/** Invert a symmetric positive-definite matrix (Gauss–Jordan with partial pivoting). */
export function invert(A: number[][]): number[][] {
  const n = A.length
  const M = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    ;[M[col], M[piv]] = [M[piv], M[col]]
    const d = M[col][col]
    for (let j = 0; j < 2 * n; j++) M[col][j] /= d
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col]
      if (f !== 0) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[col][j]
    }
  }
  return M.map((row) => row.slice(n))
}

export interface OLSResult {
  beta: number[]; se: number[]; t: number[]; pT: number[]
  r2: number; adjR2: number; F: number; pF: number; sse: number; sst: number
  n: number; p: number; dfResid: number; fitted: number[]
}

/** Ordinary least squares with intercept. X is n × p (no intercept column). */
export function ols(X: number[][], y: number[]): OLSResult {
  const n = X.length
  const p = X[0]?.length ?? 0
  const Xd = X.map((r) => [1, ...r])
  const q = p + 1
  const XtX = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_, j) => Xd.reduce((s, r) => s + r[i] * r[j], 0)))
  const Xty = Array.from({ length: q }, (_, i) => Xd.reduce((s, r, k) => s + r[i] * y[k], 0))
  const inv = invert(XtX)
  const beta = inv.map((row) => row.reduce((s, v, j) => s + v * Xty[j], 0))
  const fitted = Xd.map((r) => r.reduce((s, v, j) => s + v * beta[j], 0))
  const sse = y.reduce((s, v, i) => s + (v - fitted[i]) ** 2, 0)
  const ybar = mean(y)
  const sst = y.reduce((s, v) => s + (v - ybar) ** 2, 0)
  const dfResid = n - p - 1
  const sigma2 = sse / dfResid
  const se = inv.map((row, i) => Math.sqrt(sigma2 * row[i]))
  const t = beta.map((b, i) => b / se[i])
  const td = studentT(dfResid)
  const pT = t.map((v) => 2 * td.sf(Math.abs(v)))
  const r2 = 1 - sse / sst
  const F = p > 0 ? r2 / p / ((1 - r2) / dfResid) : NaN
  const pF = p > 0 ? fisherF(p, dfResid).sf(F) : NaN
  return { beta, se, t, pT, r2, adjR2: 1 - (1 - r2) * (n - 1) / dfResid, F, pF, sse, sst, n, p, dfResid, fitted }
}

/** Partial F-test for nested models: F = ((SSE_r − SSE_f)/q) / (SSE_f/(n − p_f − 1)). */
export function nestedF(reduced: OLSResult, full: OLSResult) {
  const q = full.p - reduced.p
  const F = (reduced.sse - full.sse) / q / (full.sse / full.dfResid)
  return { F, q, df2: full.dfResid, p: fisherF(q, full.dfResid).sf(F) }
}

/**
 * Comparing two models on k-fold / repeated CV scores.
 * Naive paired t ignores that training sets overlap → variance underestimated → overconfident.
 * Nadeau & Bengio (2003) corrected resampled t: Var ≈ (1/J + n_test/n_train)·s².
 */
export function cvTTests(diffs: number[], testFrac: number) {
  const J = diffs.length
  const m = mean(diffs)
  const s2 = variance(diffs)
  const df = J - 1
  const dist = studentT(df)
  const tNaive = m / Math.sqrt(s2 / J)
  const ratio = testFrac / (1 - testFrac)
  const tCorr = m / Math.sqrt((1 / J + ratio) * s2)
  return { J, mean: m, s2, df, tNaive, pNaive: 2 * dist.sf(Math.abs(tNaive)), tCorr, pCorr: 2 * dist.sf(Math.abs(tCorr)) }
}

// ---------------------------------------------------------------------------------------------
// Synthetic data generators (seeded, reproducible)

/** Count-valued features (like word counts); only a few actually depend on the class. */
export function makeCountData(seed: number, n = 150) {
  const rng = mulberry32(seed)
  const names = ['“free”', '“meeting”', '“winner”', '“invoice”', '“hello”', '“click”', '“lunch”', '“the”']
  // per-class Poisson-ish rates: class 0 = ham, class 1 = spam
  const rates = [
    [0.4, 2.2], [1.8, 0.5], [0.2, 1.6], [1.0, 0.9], [1.2, 1.1], [0.5, 1.9], [1.1, 0.7], [3.0, 3.0],
  ]
  const poisson = (lam: number) => { let L = Math.exp(-lam), k = 0, p = 1; do { k++; p *= rng() } while (p > L); return k - 1 }
  const X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) {
    const c = rng() < 0.5 ? 0 : 1
    y.push(c)
    X.push(rates.map((r) => poisson(r[c])))
  }
  return { X, y, names }
}

/** Continuous features for regression / f_classif demos. */
export function makeRegressionData(seed: number, n = 60, noise = 1.0) {
  const rng = mulberry32(seed)
  const z = boxMuller(rng)
  const names = ['study hours', 'sleep hours', 'shoe size', 'coffee cups']
  const X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) {
    const row = [z(), z(), z(), z()]
    X.push(row)
    y.push(70 + 6 * row[0] + 2.5 * row[1] + 0 * row[2] + 0.8 * row[3] + noise * 5 * z())
  }
  return { X, y, names }
}

/**
 * Fold-wise accuracy differences (model B − model A) from r × k-fold cross-validation.
 *
 * Folds share most of their training data, so the J = r·k differences are positively correlated.
 * We use the correlation model behind Nadeau & Bengio (2003): Corr(d_i, d_j) = ρ = n_test / n_total = 1/k,
 *   d_j = μ + σ(√ρ · C + √(1−ρ) · e_j),   C, e_j ~ N(0,1) independent.
 * Then Var(d̄) = σ²(ρ + (1−ρ)/J) while E[s²] = σ²(1−ρ): the naive s²/J badly underestimates it,
 * and the corrected (1/J + n_test/n_train)·s² is unbiased.
 */
export function makeCvDiffs(seed: number, repeats = 1, k = 10, trueGain = 0.002, sigma = 0.02): number[] {
  const rng = mulberry32(seed)
  const z = boxMuller(rng)
  const rho = 1 / k
  const C = z()
  const J = repeats * k
  return Array.from({ length: J }, () => trueGain + sigma * (Math.sqrt(rho) * C + Math.sqrt(1 - rho) * z()))
}

/** A/B test: time on page (seconds) for variants A and B; B has a relative lift and slightly larger spread. */
export function makeABData(seed: number, n = 200, lift = 0.05) {
  const rng = mulberry32(seed)
  const z = boxMuller(rng)
  const a = Array.from({ length: n }, () => 60 + 20 * z())
  const b = Array.from({ length: n }, () => 60 * (1 + lift) + 24 * z())
  return { a, b }
}

/** Three-class data with five continuous features of varying usefulness (for f_classif). */
export function makeClassData(seed: number, n = 90, separation = 1) {
  const rng = mulberry32(seed)
  const z = boxMuller(rng)
  const names = ['petal length', 'petal width', 'sepal length', 'stem colour', 'pot weight']
  // class-mean offsets per feature (in sd units); the last two carry no signal
  const shift = [1.6, 1.1, 0.45, 0, 0]
  const X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) {
    const c = i % 3
    y.push(c)
    X.push(shift.map((s) => (c - 1) * s * separation + z()))
  }
  return { X, y, names }
}
