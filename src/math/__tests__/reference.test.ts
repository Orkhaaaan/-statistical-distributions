import { describe, expect, it } from 'vitest'
import ref from './reference.json'
import { betaInc, gammaP, logGamma } from '../special'
import { normal } from '../normal'
import { chisq } from '../chisq'
import { studentT } from '../studentt'
import { fisherF } from '../fisherf'
import { momentNumber, type Distribution, type MomentValue } from '../types'

type Num = number | string

/**
 * Agreement criterion: relative error ≤ 1e-6, or absolute error ≤ 1e-12 (for values near 0).
 * This is stricter than a plain 1e-6 absolute tolerance on probabilities.
 */
const REL = 1e-6
const ABS = 1e-12

function decode(v: Num): number {
  if (v === 'inf') return Infinity
  if (v === '-inf') return -Infinity
  if (v === 'nan') return NaN
  return v as number
}

function expectClose(actual: number, expectedRaw: Num, what: string) {
  const expected = decode(expectedRaw)
  if (Number.isNaN(expected)) return expect(Number.isNaN(actual), `${what}: expected NaN, got ${actual}`).toBe(true)
  if (!Number.isFinite(expected)) return expect(actual, what).toBe(expected)
  const err = Math.abs(actual - expected)
  const ok = err <= ABS || err <= REL * Math.abs(expected)
  expect(ok, `${what}: got ${actual}, scipy ${expected}, rel.err ${(err / Math.abs(expected)).toExponential(2)}`).toBe(true)
}

/** scipy encodes nonexistent moments as nan (undefined) or inf (infinite). */
function expectMoment(m: MomentValue, expectedRaw: Num, what: string) {
  const e = decode(expectedRaw)
  if (Number.isNaN(e)) return expect(m.kind, `${what} should be undefined`).toBe('undefined')
  if (e === Infinity) return expect(m.kind, `${what} should be infinite`).toBe('infinite')
  expect(m.kind, `${what} should be finite`).toBe('finite')
  expectClose(momentNumber(m), expectedRaw, what)
}

interface Block {
  params: number[]
  x: number[]; pdf: Num[]; cdf: Num[]; sf: Num[]
  p: number[]; ppf: Num[]
  mean: Num; var: Num; skew: Num; kurt: Num; median: Num
}

function checkFamily(name: string, blocks: Block[], factory: (params: number[]) => Distribution) {
  describe(name, () => {
    for (const b of blocks) {
      const d = factory(b.params)
      describe(d.label, () => {
        it('pdf', () => b.x.forEach((x, i) => expectClose(d.pdf(x), b.pdf[i], `${d.label} pdf(${x})`)))
        it('cdf', () => b.x.forEach((x, i) => expectClose(d.cdf(x), b.cdf[i], `${d.label} cdf(${x})`)))
        it('sf', () => b.x.forEach((x, i) => expectClose(d.sf(x), b.sf[i], `${d.label} sf(${x})`)))
        it('ppf (quantile)', () => b.p.forEach((p, i) => expectClose(d.quantile(p), b.ppf[i], `${d.label} ppf(${p})`)))
        it('mean, var, skew, kurtosis, median', () => {
          const m = d.moments()
          if (d.family === 't' && d.params[0] <= 1) {
            // Documented deviation: scipy reports the Cauchy mean as +inf by convention, but
            // E|X| = ∞ on BOTH tails, so ∫x f(x)dx is ∞ − ∞: the mean is undefined (Casella & Berger, Ex. 2.2.4).
            expect(b.mean).toBe('inf')
            expect(m.mean.kind).toBe('undefined')
          } else expectMoment(m.mean, b.mean, `${d.label} mean`)
          expectMoment(m.variance, b.var, `${d.label} var`)
          expectMoment(m.skewness, b.skew, `${d.label} skew`)
          expectMoment(m.exKurtosis, b.kurt, `${d.label} kurtosis`)
          expectMoment(m.median, b.median, `${d.label} median`)
        })
        it('quantile inverts cdf', () => {
          for (const p of [0.01, 0.3, 0.5, 0.8, 0.99]) {
            const x = d.quantile(p)
            expect(Math.abs(d.cdf(x) - p)).toBeLessThan(1e-10)
          }
        })
      })
    }
  })
}

describe('special functions vs scipy.special', () => {
  it('logGamma', () => (ref.special.logGamma as number[][]).forEach(([x, v]) => expectClose(logGamma(x), v, `lnΓ(${x})`)))
  it('regularized incomplete gamma P(a,x)', () =>
    (ref.special.gammaP as number[][]).forEach(([a, x, v]) => expectClose(gammaP(a, x), v, `P(${a},${x})`)))
  it('regularized incomplete beta I_x(a,b)', () =>
    (ref.special.betaInc as number[][]).forEach(([a, b, x, v]) => expectClose(betaInc(a, b, x), v, `I_${x}(${a},${b})`)))
})

checkFamily('Normal', ref.normal as Block[], ([m, s]) => normal(m, s))
checkFamily('Chi-square', ref.chisq as Block[], ([k]) => chisq(k))
checkFamily("Student's t", ref.t as Block[], ([k]) => studentT(k))
checkFamily("Fisher's F", ref.f as Block[], ([a, b]) => fisherF(a, b))
