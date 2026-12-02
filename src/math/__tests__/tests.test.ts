import { describe, expect, it } from 'vitest'
import ref from './reference.json'
import {
  anovaOneWay, chiSquareGOF, chiSquareIndependence, fTestVariances, tTestOneSample, tTestPaired, tTestWelch, varianceCI,
} from '../tests'
import { chi2Scores, fClassif, ols } from '../ml'
import { boxMuller, mulberry32, sampleChisq, sampleF, sampleT } from '../rng'
import { RunningMoments, sampleMoments, ksStatistic, ksPValue } from '../stats'
import { chisq } from '../chisq'

const close = (a: number, b: number, what: string) =>
  expect(Math.abs(a - b) <= 1e-12 || Math.abs(a - b) <= 1e-6 * Math.abs(b), `${what}: got ${a}, scipy ${b}`).toBe(true)

const T = ref.tests

describe('hypothesis tests vs scipy.stats', () => {
  it('one-sample t', () => {
    const r = tTestOneSample(T.one_sample.x, T.one_sample.mu0)
    close(r.statistic, T.one_sample.t, 't'); close(r.pValue, T.one_sample.p, 'p')
  })
  it('Welch t', () => {
    const r = tTestWelch(T.welch.x, T.welch.y)
    close(r.statistic, T.welch.t, 't'); close(r.pValue, T.welch.p, 'p'); close(r.details.df, T.welch.df, 'df')
  })
  it('paired t', () => {
    const r = tTestPaired(T.paired.x, T.paired.y)
    close(r.statistic, T.paired.t, 't'); close(r.pValue, T.paired.p, 'p')
  })
  it('χ² goodness of fit', () => {
    const r = chiSquareGOF(T.gof.observed)
    close(r.statistic, T.gof.stat, 'χ²'); close(r.pValue, T.gof.p, 'p')
  })
  it('χ² independence', () => {
    const r = chiSquareIndependence(T.independence.table)
    close(r.statistic, T.independence.stat, 'χ²'); close(r.pValue, T.independence.p, 'p')
  })
  it('one-way ANOVA', () => {
    const r = anovaOneWay(T.anova.groups)
    close(r.statistic, T.anova.F, 'F'); close(r.pValue, T.anova.p, 'p')
  })
  it('F-test for variances', () => {
    const r = fTestVariances(T.f_var.x, T.f_var.y)
    close(r.statistic, T.f_var.F, 'F'); close(r.pValue, T.f_var.p, 'p')
  })
  it('confidence interval for variance', () => {
    const r = varianceCI(T.var_ci.x, T.var_ci.alpha)
    close(r.lo, T.var_ci.lo, 'lo'); close(r.hi, T.var_ci.hi, 'hi')
  })
})

describe('ML statistics vs numpy/scipy', () => {
  it('OLS: β, R², overall F, coefficient t', () => {
    const r = ols(T.ols.X, T.ols.y)
    r.beta.forEach((b, i) => close(b, T.ols.beta[i], `beta${i}`))
    close(r.r2, T.ols.r2, 'R²'); close(r.F, T.ols.F, 'F'); close(r.pF, T.ols.pF, 'pF')
    r.t.forEach((t, i) => close(t, T.ols.t[i], `t${i}`))
    r.pT.forEach((p, i) => close(p, T.ols.pt[i], `pt${i}`))
  })
  it('chi2 feature scores (sklearn definition)', () => {
    const r = chi2Scores(T.feature_scores.X, T.feature_scores.y)
    r.scores.forEach((s, i) => close(s, T.feature_scores.chi2[i], `chi2_${i}`))
    r.p.forEach((p, i) => close(p, T.feature_scores.p[i], `p_${i}`))
  })
  it('f_classif', () => {
    const r = fClassif(T.feature_scores.X, T.feature_scores.y)
    r.scores.forEach((s, i) => close(s, T.feature_scores.f[i], `F_${i}`))
    r.p.forEach((p, i) => close(p, T.feature_scores.pf[i], `pF_${i}`))
  })
})

describe('random generation', () => {
  it('mulberry32 is reproducible', () => {
    const a = mulberry32(42), b = mulberry32(42)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })
  it('Box–Muller produces N(0,1) moments', () => {
    const z = boxMuller(mulberry32(7))
    const xs = Array.from({ length: 200000 }, z)
    const m = sampleMoments(xs)
    expect(Math.abs(m.mean)).toBeLessThan(0.01)
    expect(Math.abs(m.variance - 1)).toBeLessThan(0.01)
    expect(Math.abs(m.exKurtosis)).toBeLessThan(0.05)
  })
  it('built-from-Normals samplers match their theory (KS test)', () => {
    const z = boxMuller(mulberry32(11))
    const n = 20000
    const cases: [() => number, (x: number) => number][] = [
      [() => sampleChisq(z, 4), chisq(4).cdf],
    ]
    for (const [draw, cdf] of cases) {
      const xs = Array.from({ length: n }, draw).sort((a, b) => a - b)
      expect(ksPValue(ksStatistic(xs, cdf), n)).toBeGreaterThan(0.001)
    }
    const t = Array.from({ length: n }, () => sampleT(z, 5))
    expect(Math.abs(sampleMoments(t).variance - 5 / 3)).toBeLessThan(0.08)
    const f = Array.from({ length: n }, () => sampleF(z, 5, 10))
    expect(Math.abs(sampleMoments(f).mean - 1.25)).toBeLessThan(0.03)
  })
  it('RunningMoments equals batch moments', () => {
    const z = boxMuller(mulberry32(3))
    const xs = Array.from({ length: 5000 }, () => sampleChisq(z, 3))
    const rm = new RunningMoments()
    xs.forEach((x) => rm.push(x))
    const a = rm.get(), b = sampleMoments(xs)
    expect(a.mean).toBeCloseTo(b.mean, 10)
    expect(a.variance).toBeCloseTo(b.variance, 10)
    expect(a.skewness).toBeCloseTo(b.skewness, 8)
    expect(a.exKurtosis).toBeCloseTo(b.exKurtosis, 8)
  })
})
