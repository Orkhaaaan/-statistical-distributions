import { betaInc, logGamma } from './special'
import { solveQuantile } from './quantile'
import { stdNormalQuantile } from './normal'
import { finite, infinite, undef, type Distribution } from './types'

/**
 * Student's t(k) = Z / √(V/k), Z ~ N(0,1), V ~ χ²(k) independent.
 *   pdf  f(x) = Γ((k+1)/2) / (√(kπ) Γ(k/2)) · (1 + x²/k)^{−(k+1)/2}
 *   cdf  for x < 0:  F(x) = ½ · I_{k/(k+x²)}(k/2, 1/2)
 */
export function studentT(k: number): Distribution {
  const logC = logGamma((k + 1) / 2) - logGamma(k / 2) - 0.5 * Math.log(k * Math.PI)
  const logPdf = (x: number) => logC - ((k + 1) / 2) * Math.log1p((x * x) / k)
  /** P(T < −|x|): the one-sided tail. */
  const tail = (x: number) => {
    const x2 = x * x
    return 0.5 * betaInc(k / 2, 0.5, k / (k + x2), x2 / (k + x2))
  }
  const d: Distribution = {
    family: 't',
    params: [k],
    label: `t(${k})`,
    support: [-Infinity, Infinity],
    logPdf,
    pdf: (x) => Math.exp(logPdf(x)),
    cdf: (x) => (x < 0 ? tail(x) : 1 - tail(x)),
    sf: (x) => (x > 0 ? tail(x) : 1 - tail(x)),
    quantile: (p) => {
      if (p === 0.5) return 0
      if (p < 0.5) return -d.quantile(1 - p)
      let g: number
      if (k === 1) g = Math.tan(Math.PI * (p - 0.5))
      else if (k === 2) g = (2 * p - 1) / Math.sqrt(2 * p * (1 - p))
      else {
        const z = stdNormalQuantile(p) // Cornish–Fisher style correction
        g = z + (z * z * z + z) / (4 * k)
      }
      return solveQuantile(d, p, g)
    },
    moments: () => ({
      mean: k > 1 ? finite(0) : undef('With k ≤ 1 the tails are so heavy that the average never settles (this is the Cauchy distribution).', 'k ≤ 1 olduqda quyruqlar o qədər ağırdır ki, orta qiymət heç vaxt sabitləşmir (bu, Koşi paylanmasıdır). Nə qədər çox müşahidə toplasanız da, ortalama bir ədədə yaxınlaşmır.'),
      variance: k > 2 ? finite(k / (k - 2)) : k > 1 ? infinite('For 1 < k ≤ 2 the spread is infinite: rare, huge values dominate every average of squares.', '1 < k ≤ 2 olduqda səpələnmə sonsuzdur: nadir, amma çox böyük qiymətlər kvadratların ortalamasını tamamilə öz üzərinə çəkir.') : undef('There is no mean, so a spread around it cannot be defined.', 'Orta qiymət mövcud deyil, ona görə də onun ətrafındakı səpələnməni (dispersiyanı) təyin etmək mümkün deyil.'),
      sd: k > 2 ? finite(Math.sqrt(k / (k - 2))) : k > 1 ? infinite('Infinite variance means an infinite standard deviation.', 'Dispersiya sonsuz olduğundan orta kvadratik meyl də sonsuzdur.') : undef('There is no mean, so the standard deviation is undefined.', 'Orta qiymət olmadığından orta kvadratik meyl də təyin olunmur.'),
      mode: finite(0),
      median: finite(0),
      skewness: k > 3 ? finite(0) : undef('Skewness needs a finite third moment, which requires k > 3.', 'Asimmetriya əmsalı üçün üçüncü moment sonlu olmalıdır, bu isə yalnız k > 3 olduqda baş verir.'),
      exKurtosis: k > 4 ? finite(6 / (k - 4)) : k > 2 ? infinite('For 2 < k ≤ 4 the fourth moment diverges: the tails are infinitely heavy.', '2 < k ≤ 4 olduqda dördüncü moment sonsuzdur: quyruqlar sonsuz dərəcədə ağırdır.') : undef('Kurtosis needs a finite variance (k > 2).', 'Ekssess üçün ən azı dispersiya sonlu olmalıdır (k > 2).'),
    }),
    plotRange: () => {
      const q = Math.min(d.quantile(0.995), 9)
      return [-Math.max(q, 4.2), Math.max(q, 4.2)]
    },
  }
  return d
}
