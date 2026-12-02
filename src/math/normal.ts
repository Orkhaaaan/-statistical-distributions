import { erfc } from './special'
import { solveQuantile } from './quantile'
import { finite, type Distribution } from './types'

const SQRT2 = Math.SQRT2
const LOG_SQRT_2PI = 0.9189385332046727

/** Acklam's rational approximation to Φ⁻¹ (relative error < 1.2e-9); refined by Newton afterwards. */
function acklam(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const pl = 0.02425
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p))
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
  if (p > 1 - pl) return -acklam(1 - p)
  const q = p - 0.5
  const r = q * q
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}

export function stdNormalCdf(z: number): number { return 0.5 * erfc(-z / SQRT2) }
export function stdNormalSf(z: number): number { return 0.5 * erfc(z / SQRT2) }
export function stdNormalPdf(z: number): number { return Math.exp(-0.5 * z * z - LOG_SQRT_2PI) }

const STD_TARGET = { pdf: stdNormalPdf, cdf: stdNormalCdf, sf: stdNormalSf, support: [-Infinity, Infinity] as [number, number] }

export function stdNormalQuantile(p: number): number {
  if (p <= 0) return p === 0 ? -Infinity : NaN
  if (p >= 1) return p === 1 ? Infinity : NaN
  return solveQuantile(STD_TARGET, p, acklam(p))
}

/** N(μ, σ²) — parameterised by the standard deviation σ. */
export function normal(mu = 0, sigma = 1): Distribution {
  const logPdf = (x: number) => { const z = (x - mu) / sigma; return -0.5 * z * z - LOG_SQRT_2PI - Math.log(sigma) }
  return {
    family: 'normal',
    params: [mu, sigma],
    label: mu === 0 && sigma === 1 ? 'N(0, 1)' : `N(${+mu.toFixed(3)}, ${+(sigma * sigma).toFixed(3)})`,
    support: [-Infinity, Infinity],
    logPdf,
    pdf: (x) => Math.exp(logPdf(x)),
    cdf: (x) => stdNormalCdf((x - mu) / sigma),
    sf: (x) => stdNormalSf((x - mu) / sigma),
    quantile: (p) => mu + sigma * stdNormalQuantile(p),
    moments: () => ({
      mean: finite(mu),
      variance: finite(sigma * sigma),
      sd: finite(sigma),
      mode: finite(mu),
      median: finite(mu),
      skewness: finite(0),
      exKurtosis: finite(0),
    }),
    plotRange: () => [mu - 4.2 * sigma, mu + 4.2 * sigma],
  }
}
