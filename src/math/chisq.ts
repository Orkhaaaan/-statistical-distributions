import { gammaP, gammaQ, logGamma } from './special'
import { solveQuantile } from './quantile'
import { stdNormalQuantile } from './normal'
import { finite, type Distribution } from './types'

/**
 * χ²(k): the sum of k squared independent standard Normals.
 *   pdf  f(x) = x^{k/2−1} e^{−x/2} / (2^{k/2} Γ(k/2)),  x > 0
 *   cdf  F(x) = P(k/2, x/2)  (regularized lower incomplete gamma)
 */
export function chisq(k: number): Distribution {
  const h = k / 2
  const logNorm = h * Math.LN2 + logGamma(h)
  const logPdf = (x: number) => {
    if (x < 0) return -Infinity
    if (x === 0) return k < 2 ? Infinity : k === 2 ? -Math.LN2 : -Infinity
    return (h - 1) * Math.log(x) - x / 2 - logNorm
  }
  const d: Distribution = {
    family: 'chisq',
    params: [k],
    label: `χ²(${k})`,
    support: [0, Infinity],
    logPdf,
    pdf: (x) => Math.exp(logPdf(x)),
    cdf: (x) => (x <= 0 ? 0 : gammaP(h, x / 2)),
    sf: (x) => (x <= 0 ? 1 : gammaQ(h, x / 2)),
    quantile: (p) => {
      // Wilson–Hilferty start: (χ²/k)^{1/3} is close to Normal
      const z = stdNormalQuantile(p)
      const a = 2 / (9 * k)
      let g = k * Math.pow(Math.max(1 - a + z * Math.sqrt(a), 1e-3), 3)
      if (!(g > 0)) g = 1
      return solveQuantile(d, p, g)
    },
    moments: () => ({
      mean: finite(k),
      variance: finite(2 * k),
      sd: finite(Math.sqrt(2 * k)),
      mode: finite(Math.max(k - 2, 0)),
      median: finite(d.quantile(0.5)),
      skewness: finite(Math.sqrt(8 / k)),
      exKurtosis: finite(12 / k),
    }),
    plotRange: () => [0, Math.max(8, d.quantile(0.999) * 1.05)],
  }
  return d
}
