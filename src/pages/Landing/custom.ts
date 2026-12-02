import type { Distribution, FamilyName } from '../../math/types'
import { finite } from '../../math/types'
import { solveQuantile } from '../../math/quantile'

/** A Distribution-shaped object for transformed densities (e.g. standardized χ², d₁·F) used in proofs. */
export function custom(opts: {
  family: FamilyName
  label: string
  support: [number, number]
  pdf: (x: number) => number
  cdf: (x: number) => number
  sf?: (x: number) => number
  range: [number, number]
}): Distribution {
  const sf = opts.sf ?? ((x: number) => 1 - opts.cdf(x))
  const d: Distribution = {
    family: opts.family,
    params: [],
    label: opts.label,
    support: opts.support,
    pdf: opts.pdf,
    logPdf: (x) => Math.log(opts.pdf(x)),
    cdf: opts.cdf,
    sf,
    quantile: (p) => solveQuantile({ pdf: opts.pdf, cdf: opts.cdf, sf, support: opts.support }, p, (opts.range[0] + opts.range[1]) / 2),
    moments: () => ({ mean: finite(NaN), variance: finite(NaN), sd: finite(NaN), mode: finite(NaN), median: finite(NaN), skewness: finite(NaN), exKurtosis: finite(NaN) }),
    plotRange: () => opts.range,
  }
  return d
}

/** Kolmogorov distance sup |F − G| on a grid — "how different are these two curves?" */
export function cdfDistance(a: (x: number) => number, b: (x: number) => number, lo: number, hi: number, n = 400): number {
  let m = 0
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n
    m = Math.max(m, Math.abs(a(x) - b(x)))
  }
  return m
}
