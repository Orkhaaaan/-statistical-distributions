import { describe, expect, it } from 'vitest'
import { cvTTests, fClassif, makeABData, makeClassData, makeCvDiffs, makeRegressionData, nestedF, ols } from '../ml'
import { tTestWelch } from '../tests'

// The ML page narrates specific outcomes for its default seeds; these tests keep the stories true.
describe('ML demo stories (default seeds)', () => {
  it('CV comparison: naive paired t is "significant", corrected (Nadeau–Bengio) is not', () => {
    const r = cvTTests(makeCvDiffs(6, 1, 10, 0.002), 0.1)
    expect(r.pNaive).toBeLessThan(0.05)
    expect(r.pCorr).toBeGreaterThan(0.05)
    const r10 = cvTTests(makeCvDiffs(6, 10, 10, 0.002), 0.1)
    expect(r10.pNaive).toBeLessThan(r.pNaive)
    expect(r10.pCorr).toBeGreaterThan(0.05)
  })
  it('corrected t uses variance factor 1/J + n_test/n_train', () => {
    const d = [0.01, 0.02, -0.005, 0.015, 0.0]
    const r = cvTTests(d, 0.2)
    expect(r.tNaive / r.tCorr).toBeCloseTo(Math.sqrt((1 / 5 + 0.25) / (1 / 5)), 12)
  })
  it('A/B: the same 1% lift is not significant at n=50 but is at n=5000 with negligible effect size', () => {
    const small = makeABData(4, 50, 0.01), big = makeABData(4, 5000, 0.01)
    expect(tTestWelch(small.b, small.a).pValue).toBeGreaterThan(0.05)
    const w = tTestWelch(big.b, big.a)
    expect(w.pValue).toBeLessThan(0.05)
    expect(Math.abs(w.details.cohenD)).toBeLessThan(0.2)
  })
  it('regression: shoe size (true β = 0) is not significant; overall F is', () => {
    const { X, y } = makeRegressionData(3, 60, 1)
    const r = ols(X, y)
    expect(r.pT[3]).toBeGreaterThan(0.05)
    expect(r.pF).toBeLessThan(1e-6)
  })
  it('partial F with q = 1 equals t² of the added coefficient', () => {
    const { X, y } = makeRegressionData(3, 60, 1)
    const red = ols(X.map((r) => [r[0], r[1]]), y)
    const full = ols(X.map((r) => [r[0], r[1], r[3]]), y)
    expect(nestedF(red, full).F).toBeCloseTo(full.t[3] ** 2, 9)
  })
  it('f_classif: the two noise features rank last', () => {
    const { X, y } = makeClassData(5, 90, 1)
    const s = fClassif(X, y).scores
    expect(Math.max(s[3], s[4])).toBeLessThan(Math.min(s[0], s[1], s[2]))
  })
})
