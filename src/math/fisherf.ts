import { betaInc, logBeta } from './special'
import { solveQuantile } from './quantile'
import { finite, infinite, undef, type Distribution } from './types'

/**
 * Fisher's F(d₁, d₂) = (U/d₁) / (V/d₂), U ~ χ²(d₁), V ~ χ²(d₂) independent.
 *   pdf  f(x) = √[(d₁x)^{d₁} d₂^{d₂} / (d₁x + d₂)^{d₁+d₂}] / (x B(d₁/2, d₂/2))
 *   cdf  F(x) = I_{d₁x/(d₁x+d₂)}(d₁/2, d₂/2)
 */
export function fisherF(d1: number, d2: number): Distribution {
  const a = d1 / 2
  const b = d2 / 2
  const lb = logBeta(a, b)
  const logPdf = (x: number) => {
    if (x < 0) return -Infinity
    if (x === 0) return d1 < 2 ? Infinity : d1 === 2 ? 0 : -Infinity
    return a * Math.log(d1 * x) + b * Math.log(d2) - (a + b) * Math.log(d1 * x + d2) - Math.log(x) - lb
  }
  const split = (x: number): [number, number] => {
    const den = d1 * x + d2
    return [(d1 * x) / den, d2 / den]
  }
  const d: Distribution = {
    family: 'f',
    params: [d1, d2],
    label: `F(${d1}, ${d2})`,
    support: [0, Infinity],
    logPdf,
    pdf: (x) => Math.exp(logPdf(x)),
    cdf: (x) => {
      if (x <= 0) return 0
      const [u, v] = split(x)
      return betaInc(a, b, u, v)
    },
    sf: (x) => {
      if (x <= 0) return 1
      const [u, v] = split(x)
      return betaInc(b, a, v, u)
    },
    quantile: (p) => solveQuantile(d, p, d2 > 2 ? d2 / (d2 - 2) : 1),
    moments: () => {
      const v = (2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4))
      return {
        mean: d2 > 2 ? finite(d2 / (d2 - 2)) : infinite('With d₂ ≤ 2 the right tail is so heavy that the average runs off to infinity.', 'd₂ ≤ 2 olduqda sağ quyruq o qədər ağırdır ki, orta qiymət sonsuzluğa qaçır.'),
        variance: d2 > 4 ? finite(v) : infinite('With d₂ ≤ 4 the spread is infinite: rare, huge ratios dominate.', 'd₂ ≤ 4 olduqda səpələnmə sonsuzdur: nadir, çox böyük nisbətlər hər şeyi üstələyir.'),
        sd: d2 > 4 ? finite(Math.sqrt(v)) : infinite('Infinite variance means an infinite standard deviation.', 'Dispersiya sonsuz olduğundan orta kvadratik meyl də sonsuzdur.'),
        mode: finite(d1 > 2 ? ((d1 - 2) / d1) * (d2 / (d2 + 2)) : 0),
        median: finite(d.quantile(0.5)),
        skewness: d2 > 6
          ? finite(((2 * d1 + d2 - 2) * Math.sqrt(8 * (d2 - 4))) / ((d2 - 6) * Math.sqrt(d1 * (d1 + d2 - 2))))
          : undef('Skewness needs a finite third moment, which requires d₂ > 6.', 'Asimmetriya əmsalı üçün üçüncü moment sonlu olmalıdır, bu isə d₂ > 6 tələb edir.'),
        exKurtosis: d2 > 8
          ? finite((12 * (d1 * (5 * d2 - 22) * (d1 + d2 - 2) + (d2 - 4) * (d2 - 2) ** 2)) / (d1 * (d2 - 6) * (d2 - 8) * (d1 + d2 - 2)))
          : undef('Kurtosis needs a finite fourth moment, which requires d₂ > 8.', 'Ekssess üçün dördüncü moment sonlu olmalıdır, bu isə d₂ > 8 tələb edir.'),
      }
    },
    plotRange: () => [0, Math.min(Math.max(4, d.quantile(0.99) * 1.05), 12)],
  }
  return d
}
