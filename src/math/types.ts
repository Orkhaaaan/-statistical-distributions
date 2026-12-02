/** A short explanation in both UI languages. */
export interface Why { en: string; az: string }

/** A numerical characteristic that may fail to exist (with a plain-language reason why). */
export type MomentValue =
  | { kind: 'finite'; value: number }
  | { kind: 'infinite'; why: Why }
  | { kind: 'undefined'; why: Why }

export const finite = (value: number): MomentValue => ({ kind: 'finite', value })
export const infinite = (en: string, az: string): MomentValue => ({ kind: 'infinite', why: { en, az } })
export const undef = (en: string, az: string): MomentValue => ({ kind: 'undefined', why: { en, az } })

export interface Moments {
  mean: MomentValue
  variance: MomentValue
  sd: MomentValue
  mode: MomentValue
  median: MomentValue
  skewness: MomentValue
  /** Excess kurtosis (Normal = 0). */
  exKurtosis: MomentValue
}

export type FamilyName = 'normal' | 'chisq' | 't' | 'f'

export interface Distribution {
  family: FamilyName
  params: number[]
  /** Human label, e.g. "χ²(5)". */
  label: string
  support: [number, number]
  pdf(x: number): number
  logPdf(x: number): number
  cdf(x: number): number
  /** Survival function 1 − F(x), computed without cancellation. */
  sf(x: number): number
  quantile(p: number): number
  moments(): Moments
  /** A sensible x-range for plotting: [lo, hi]. */
  plotRange(): [number, number]
}

export function momentNumber(m: MomentValue): number {
  if (m.kind === 'finite') return m.value
  if (m.kind === 'infinite') return Infinity
  return NaN
}
