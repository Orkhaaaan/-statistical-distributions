/**
 * Challenge problems. Every answer is COMPUTED from src/math — nothing is hard-coded.
 * Each template can build a fixed "course" version (rng = null) or a random one (seeded rng).
 * All user-visible text is bilingual ({ en, az }); inline math goes between $…$.
 */
import { mulberry32, type RNG } from '../../math/rng'
import { chisq } from '../../math/chisq'
import { studentT } from '../../math/studentt'
import { fisherF } from '../../math/fisherf'
import { chiSquareGOF } from '../../math/tests'
import { stdNormalQuantile } from '../../math/normal'
import { momentNumber, type FamilyName } from '../../math/types'
import type { Bi } from '../../i18n'

export type Level = 'Easy' | 'Medium' | 'Hard'

export const LEVEL_NAME: Record<Level, Bi> = {
  Easy: { en: 'Easy', az: 'Asan' },
  Medium: { en: 'Medium', az: 'Orta' },
  Hard: { en: 'Hard', az: 'Çətin' },
}

export interface ChartSpec {
  family: FamilyName
  params: number[]
  /** Shaded areas under the curve (rejection regions / probabilities). */
  shade?: [number, number][]
  /** Vertical markers revealed with the solution. */
  marks?: { x: number; label: string | Bi }[]
  /** Full-height band, e.g. mean ± sd. */
  band?: [number, number]
}

export interface Problem {
  id: string
  template: string
  level: Level
  topic: Bi
  title: Bi
  /** Text with inline math between $…$. */
  statement: Bi
  ask: string | Bi
  answer: number
  /** Relative and absolute tolerance — a value is accepted if EITHER is met. */
  rel: number
  abs: number
  hint: Bi
  steps: Bi[]
  chart: ChartSpec
  /** One plain sentence describing the picture. */
  explain: Bi
}

type Built = Omit<Problem, 'id' | 'template' | 'level' | 'topic' | 'title'>
interface Template { key: string; level: Level; topic: Bi; title: Bi; build: (rng: RNG | null) => Built }

// ------------------------------------------------------------------ helpers
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d
const pick = <T,>(rng: RNG, arr: T[]): T => arr[Math.floor(rng() * arr.length)]
const int = (rng: RNG, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))
const n4 = (x: number, d = 4) => x.toFixed(d)
const b = (en: string, az: string): Bi => ({ en, az })

const TOPIC = {
  crit: b('Critical values', 'Kritik qiymətlər'),
  chars: b('Numerical characteristics', 'Ədədi xarakteristikalar'),
  prob: b('Probabilities', 'Ehtimallar'),
  test: b('Running a test', 'Testin aparılması'),
  ci: b('Confidence intervals', 'Etibarlılıq intervalları'),
  ml: b('ML scenario', 'Maşın öyrənməsi ssenarisi'),
}

/** Is `value` an acceptable answer to `p`? */
export function check(p: Problem, value: number): boolean {
  if (!Number.isFinite(value)) return false
  const e = Math.abs(value - p.answer)
  return e <= p.abs || e <= p.rel * Math.abs(p.answer)
}

/** Accepts "1.23", "1,23", "−1.2" (typographic minus), " 3e-4 ". */
export function parseAnswer(s: string): number {
  const t = s.trim().replace(/[−–]/g, '-').replace(',', '.')
  if (t === '') return NaN
  return Number(t)
}

// ------------------------------------------------------------------ templates
const T_CHI_CRIT: Template = {
  key: 'chi-crit', level: 'Easy', topic: TOPIC.crit, title: b('Chi-square critical value', 'Xi-kvadrat paylanmasının kritik qiyməti'),
  build: (rng) => {
    const k = rng ? int(rng, 1, 30) : 5
    const a = rng ? pick(rng, [0.1, 0.05, 0.025, 0.01]) : 0.05
    const q = round(1 - a, 4)
    const c = chisq(k).quantile(q)
    return {
      statement: b(
        `A goodness-of-fit test has $k = ${k}$ degrees of freedom. At significance level $\\alpha = ${a}$ (right tail), find the critical value $c$ such that $P(\\chi^2_{${k}} > c) = ${a}$.`,
        `Uyğunluq meyarında sərbəstlik dərəcələrinin sayı $k = ${k}$-dir. Əhəmiyyətlilik səviyyəsi $\\alpha = ${a}$ (sağ quyruq) olduqda elə $c$ kritik qiymətini tapın ki, $P(\\chi^2_{${k}} > c) = ${a}$ olsun.`,
      ),
      ask: 'c =', answer: c, rel: 2e-3, abs: 2e-3,
      hint: b(
        'A right-tail critical value leaves α of the area to its RIGHT, so it is the (1 − α) quantile.',
        'Sağ quyruq üçün kritik qiymət elə nöqtədir ki, sahənin α hissəsi ondan SAĞDA qalır. Deməli, solda 1 − α qalır, yəni bu, (1 − α) kvantilidir.',
      ),
      steps: [
        b(`We want $c$ with $P(\\chi^2(${k}) \\le c) = 1 - \\alpha = ${q}$.`,
          `Bizə elə $c$ lazımdır ki, $P(\\chi^2(${k}) \\le c) = 1 - \\alpha = ${q}$ olsun.`),
        b(`So $c = F^{-1}_{\\chi^2(${k})}(${q})$: the ${q} quantile.`,
          `Deməli, $c = F^{-1}_{\\chi^2(${k})}(${q})$, yəni paylanmanın ${q} kvantilidir.`),
        b(`Solving $F(c) = ${q}$ numerically (Newton’s method on the regularized incomplete gamma): $c \\approx ${n4(c)}$.`,
          `$F(c) = ${q}$ tənliyini ədədi üsulla həll edirik (requlyarlaşdırılmış natamam qamma funksiyası üçün Nyuton üsulu): $c \\approx ${n4(c)}$. Cədvəldən baxsanız da eyni ədədi taparsınız.`),
      ],
      chart: { family: 'chisq', params: [k], shade: [[c, Infinity]], marks: [{ x: c, label: `c = ${n4(c, 3)}` }] },
      explain: b(
        `The red area to the right of c is exactly ${a} of the total: statistics that land there are “too surprising”.`,
        `c-dən sağdakı qırmızı sahə ümumi sahənin düz ${a} hissəsidir. Statistika bu oblasta düşərsə, nəticə “çox təəccüblü” sayılır və H₀ rədd edilir.`,
      ),
    }
  },
}

const T_T_VAR: Template = {
  key: 't-var', level: 'Easy', topic: TOPIC.chars, title: b('Variance of a t distribution', 't paylanmasının dispersiyası'),
  build: (rng) => {
    const k = rng ? int(rng, 3, 40) : 6
    const v = momentNumber(studentT(k).moments().variance)
    const sd = Math.sqrt(v)
    return {
      statement: b(
        `Let $T \\sim t(${k})$. Compute its variance $\\operatorname{Var}(T)$. (The standard Normal has variance 1. Is this bigger or smaller?)`,
        `Tutaq ki, $T \\sim t(${k})$. Onun dispersiyasını, $\\operatorname{Var}(T)$-ni hesablayın. (Standart Normal paylanmanın dispersiyası 1-dir. Bu qiymət ondan böyükdür, yoxsa kiçik?)`,
      ),
      ask: 'Var(T) =', answer: v, rel: 1e-3, abs: 1e-4,
      hint: b('For k > 2 the variance of t(k) is k / (k − 2).', 'k > 2 olduqda t(k) paylanmasının dispersiyası k / (k − 2) düsturu ilə hesablanır.'),
      steps: [
        b(`The variance exists because $k = ${k} > 2$.`, `Dispersiya mövcuddur, çünki $k = ${k} > 2$.`),
        b(`$\\operatorname{Var}(T) = \\dfrac{k}{k-2} = \\dfrac{${k}}{${k - 2}}$.`, `$\\operatorname{Var}(T) = \\dfrac{k}{k-2} = \\dfrac{${k}}{${k - 2}}$.`),
        b(`$= ${n4(v)}$, which is larger than 1: fatter tails than the Normal, because the spread was estimated.`,
          `$= ${n4(v)}$. Bu, 1-dən böyükdür: t-nin quyruqları Normaldan qalındır, çünki səpələnmə məlum deyil, qiymətləndirilib və bu əlavə qeyri-müəyyənlik yaradır.`),
      ],
      chart: { family: 't', params: [k], band: [-sd, sd], marks: [{ x: -sd, label: '−sd' }, { x: sd, label: `+sd = ${n4(sd, 3)}` }] },
      explain: b(
        'The shaded band is mean ± one standard deviation. It shrinks toward ±1 as k grows and t turns into the Normal.',
        'Rənglənmiş zolaq “orta qiymət ± bir orta kvadratik meyl” aralığıdır. k artdıqca o, ±1-ə doğru daralır və t paylanması Normal paylanmaya çevrilir.',
      ),
    }
  },
}

const T_T_CRIT: Template = {
  key: 't-crit', level: 'Easy', topic: TOPIC.crit, title: b('Two-sided t critical value', 'İkitərəfli t-testin kritik qiyməti'),
  build: (rng) => {
    const df = rng ? int(rng, 2, 40) : 10
    const a = rng ? pick(rng, [0.1, 0.05, 0.01]) : 0.05
    const q = round(1 - a / 2, 4)
    const c = studentT(df).quantile(q)
    return {
      statement: b(
        `A two-sided t-test has $${df}$ degrees of freedom and $\\alpha = ${a}$. Find the positive critical value $t^*$ so that $P(|T| > t^*) = ${a}$.`,
        `İkitərəfli t-testdə sərbəstlik dərəcələrinin sayı $${df}$, əhəmiyyətlilik səviyyəsi $\\alpha = ${a}$-dir. Elə müsbət $t^*$ kritik qiymətini tapın ki, $P(|T| > t^*) = ${a}$ olsun.`,
      ),
      ask: 't* =', answer: c, rel: 2e-3, abs: 2e-3,
      hint: b(
        'Two-sided: split α into two equal tails, α/2 on each side. Then t* is the (1 − α/2) quantile.',
        'İkitərəfli testdə α iki bərabər hissəyə bölünür: hər quyruğa α/2 düşür. Onda t* paylanmanın (1 − α/2) kvantilidir.',
      ),
      steps: [
        b(`Each tail gets $\\alpha/2 = ${round(a / 2, 4)}$.`, `Hər quyruğa $\\alpha/2 = ${round(a / 2, 4)}$ düşür.`),
        b(`$t^* = F^{-1}_{t(${df})}(1-\\alpha/2) = F^{-1}_{t(${df})}(${q})$.`, `$t^* = F^{-1}_{t(${df})}(1-\\alpha/2) = F^{-1}_{t(${df})}(${q})$.`),
        b(`Numerically (via the regularized incomplete beta): $t^* \\approx ${n4(c)}$. The Normal would give $z^* = ${n4(stdNormalQuantile(q))}$: t is more cautious, so its cut-off sits further out.`,
          `Ədədi hesablama ilə (requlyarlaşdırılmış natamam beta funksiyası vasitəsilə): $t^* \\approx ${n4(c)}$. Normal paylanma $z^* = ${n4(stdNormalQuantile(q))}$ verərdi. t daha ehtiyatlıdır, ona görə onun sərhədi mərkəzdən daha uzaqdadır.`),
      ],
      chart: { family: 't', params: [df], shade: [[-Infinity, -c], [c, Infinity]], marks: [{ x: -c, label: `−${n4(c, 3)}` }, { x: c, label: n4(c, 3) }] },
      explain: b(
        `Both red tails together hold ${a} of the area; each holds ${round(a / 2, 4)}.`,
        `İki qırmızı quyruğun birlikdə sahəsi ${a}-dir; hər birinin sahəsi ${round(a / 2, 4)}.`,
      ),
    }
  },
}

const T_T_TAIL: Template = {
  key: 't-tail', level: 'Medium', topic: TOPIC.prob, title: b('Tail probability of t', 't paylanmasının quyruq ehtimalı'),
  build: (rng) => {
    const k = rng ? int(rng, 3, 30) : 8
    const x = rng ? round(1 + rng() * 2.5, 2) : 2.5
    const p = studentT(k).sf(x)
    return {
      statement: b(
        `Let $T \\sim t(${k})$. Find the probability $P(T > ${x})$.`,
        `Tutaq ki, $T \\sim t(${k})$. $P(T > ${x})$ ehtimalını tapın.`,
      ),
      ask: 'P =', answer: p, rel: 1e-2, abs: 2e-4,
      hint: b(
        'This is the area to the right of x: 1 − F(x). Use the symmetry of t if your table only has one side.',
        'Bu, x-dən sağdakı sahədir: 1 − F(x). Cədvəlinizdə yalnız bir tərəf varsa, t paylanmasının simmetrikliyindən istifadə edin.',
      ),
      steps: [
        b(`$P(T > ${x}) = 1 - F_{t(${k})}(${x})$.`, `$P(T > ${x}) = 1 - F_{t(${k})}(${x})$.`),
        b(`For $x > 0$: $1 - F(x) = \\tfrac12\\, I_{k/(k+x^2)}\\!\\left(\\tfrac k2, \\tfrac12\\right)$ with $k/(k+x^2) = ${n4(k / (k + x * x))}$.`,
          `$x > 0$ üçün: $1 - F(x) = \\tfrac12\\, I_{k/(k+x^2)}\\!\\left(\\tfrac k2, \\tfrac12\\right)$, burada $k/(k+x^2) = ${n4(k / (k + x * x))}$.`),
        b(`Evaluating the incomplete beta: $P \\approx ${n4(p, 5)}$.`, `Natamam beta funksiyasını hesablayaraq alırıq: $P \\approx ${n4(p, 5)}$.`),
      ],
      chart: { family: 't', params: [k], shade: [[x, Infinity]], marks: [{ x, label: `x = ${x}` }] },
      explain: b(
        `The shaded right tail has area ${n4(p, 4)}: how often a t(${k}) value exceeds ${x}.`,
        `Rənglənmiş sağ quyruğun sahəsi ${n4(p, 4)}-dir: t(${k}) kəmiyyətinin ${x}-dən böyük olmasının nə qədər tez-tez baş verdiyini göstərir.`,
      ),
    }
  },
}

const T_F_CRIT: Template = {
  key: 'f-crit', level: 'Medium', topic: TOPIC.crit, title: b('F critical value', 'F paylanmasının kritik qiyməti'),
  build: (rng) => {
    const d1 = rng ? int(rng, 1, 10) : 3
    const d2 = rng ? int(rng, 5, 40) : 20
    const a = rng ? pick(rng, [0.1, 0.05, 0.01]) : 0.05
    const q = round(1 - a, 4)
    const c = fisherF(d1, d2).quantile(q)
    return {
      statement: b(
        `A one-way ANOVA produces an F statistic with $d_1 = ${d1}$ and $d_2 = ${d2}$ degrees of freedom. Find the critical value at $\\alpha = ${a}$ (right tail).`,
        `Birfaktorlu dispersiya analizi (ANOVA) sərbəstlik dərəcələri $d_1 = ${d1}$ və $d_2 = ${d2}$ olan F statistikası verir. $\\alpha = ${a}$ səviyyəsində (sağ quyruq) kritik qiyməti tapın.`,
      ),
      ask: 'F* =', answer: c, rel: 2e-3, abs: 2e-3,
      hint: b(
        'ANOVA only rejects for LARGE F (between-group spread much bigger than within-group), so it is a right-tail test.',
        'ANOVA H₀-ı yalnız BÖYÜK F qiymətlərində rədd edir (qruplar arası səpələnmə qrup daxilindəkindən xeyli böyük olanda). Deməli, bu, sağ quyruq testidir.',
      ),
      steps: [
        b(`$F^* = F^{-1}_{F(${d1},${d2})}(1-\\alpha) = F^{-1}(${q})$.`, `$F^* = F^{-1}_{F(${d1},${d2})}(1-\\alpha) = F^{-1}(${q})$.`),
        b(`Solve $I_{d_1x/(d_1x+d_2)}(${d1}/2, ${d2}/2) = ${q}$ for $x$.`, `$I_{d_1x/(d_1x+d_2)}(${d1}/2, ${d2}/2) = ${q}$ tənliyini $x$-ə nəzərən həll edirik.`),
        b(`$F^* \\approx ${n4(c)}$.`, `$F^* \\approx ${n4(c)}$.`),
      ],
      chart: { family: 'f', params: [d1, d2], shade: [[c, Infinity]], marks: [{ x: c, label: `F* = ${n4(c, 3)}` }] },
      explain: b(
        `If the group means were all equal, an F beyond ${n4(c, 3)} would happen only ${a * 100}% of the time.`,
        `Əgər bütün qrupların orta qiymətləri bərabər olsaydı, ${n4(c, 3)}-dən böyük F yalnız halların ${a * 100}%-ində alınardı.`,
      ),
    }
  },
}

const T_F_VAR: Template = {
  key: 'f-var', level: 'Medium', topic: TOPIC.chars, title: b('Mean and variance of F', 'F paylanmasının orta qiyməti və dispersiyası'),
  build: (rng) => {
    const d1 = rng ? int(rng, 1, 15) : 5
    const d2 = rng ? int(rng, 5, 40) : 12
    const m = fisherF(d1, d2).moments()
    const mean = momentNumber(m.mean)
    const v = momentNumber(m.variance)
    const num = 2 * d2 * d2 * (d1 + d2 - 2)
    const den = d1 * (d2 - 2) ** 2 * (d2 - 4)
    return {
      statement: b(
        `Let $X \\sim F(${d1}, ${d2})$. Compute $\\operatorname{Var}(X)$.`,
        `Tutaq ki, $X \\sim F(${d1}, ${d2})$. $\\operatorname{Var}(X)$ dispersiyasını hesablayın.`,
      ),
      ask: 'Var(X) =', answer: v, rel: 1e-3, abs: 1e-4,
      hint: b(
        'Var = 2·d₂²·(d₁ + d₂ − 2) / [d₁·(d₂ − 2)²·(d₂ − 4)], valid when d₂ > 4.',
        'Var = 2·d₂²·(d₁ + d₂ − 2) / [d₁·(d₂ − 2)²·(d₂ − 4)]. Bu düstur yalnız d₂ > 4 olduqda doğrudur.',
      ),
      steps: [
        b(`The variance exists because $d_2 = ${d2} > 4$. (The mean is $\\tfrac{d_2}{d_2-2} = ${n4(mean)}$.)`,
          `Dispersiya mövcuddur, çünki $d_2 = ${d2} > 4$. (Orta qiymət $\\tfrac{d_2}{d_2-2} = ${n4(mean)}$-dir.)`),
        b(`Numerator: $2 \\cdot ${d2}^2 \\cdot (${d1} + ${d2} - 2) = ${num}$.`, `Surət: $2 \\cdot ${d2}^2 \\cdot (${d1} + ${d2} - 2) = ${num}$.`),
        b(`Denominator: $${d1} \\cdot ${d2 - 2}^2 \\cdot ${d2 - 4} = ${den}$.`, `Məxrəc: $${d1} \\cdot ${d2 - 2}^2 \\cdot ${d2 - 4} = ${den}$.`),
        b(`$\\operatorname{Var}(X) = ${num} / ${den} \\approx ${n4(v)}$.`, `$\\operatorname{Var}(X) = ${num} / ${den} \\approx ${n4(v)}$.`),
      ],
      chart: { family: 'f', params: [d1, d2], band: [Math.max(0, mean - Math.sqrt(v)), mean + Math.sqrt(v)], marks: [{ x: mean, label: b(`mean = ${n4(mean, 3)}`, `orta = ${n4(mean, 3)}`) }] },
      explain: b(
        'The band is mean ± one standard deviation. Note the mean is slightly above 1 and does not depend on d₁.',
        'Zolaq “orta qiymət ± bir orta kvadratik meyl” aralığıdır. Diqqət edin: orta qiymət 1-dən bir az böyükdür və d₁-dən asılı deyil.',
      ),
    }
  },
}

const T_T_STAT: Template = {
  key: 't-stat', level: 'Medium', topic: TOPIC.test, title: b('One-sample t statistic', 'Birseçməli t statistikası'),
  build: (rng) => {
    const mu0 = rng ? pick(rng, [20, 50, 100]) : 50
    const n = rng ? int(rng, 8, 40) : 16
    const xbar = rng ? round(mu0 + (rng() - 0.3) * mu0 * 0.08, 2) : 52.3
    const s = rng ? round(mu0 * (0.04 + rng() * 0.08), 2) : 4.8
    const se = s / Math.sqrt(n)
    const t = (xbar - mu0) / se
    const dist = studentT(n - 1)
    const crit = dist.quantile(0.975)
    const p = 2 * dist.sf(Math.abs(t))
    const rej = Math.abs(t) > crit
    return {
      statement: b(
        `A machine should fill bottles with $\\mu_0 = ${mu0}$ ml. A sample of $n = ${n}$ bottles has mean $\\bar x = ${xbar}$ and standard deviation $s = ${s}$. Compute the one-sample t statistic.`,
        `Maşın şüşələrə $\\mu_0 = ${mu0}$ ml maye doldurmalıdır. $n = ${n}$ şüşədən ibarət seçmənin orta qiyməti $\\bar x = ${xbar}$, orta kvadratik meyli $s = ${s}$-dir. Birseçməli t statistikasını hesablayın.`,
      ),
      ask: 't =', answer: t, rel: 5e-3, abs: 5e-3,
      hint: b(
        't = (x̄ − μ₀) / (s / √n): the distance from the target measured in standard errors.',
        't = (x̄ − μ₀) / (s / √n): seçmə ortasının hədəfdən uzaqlığı, standart xəta vahidləri ilə ölçülür.',
      ),
      steps: [
        b(`Standard error: $s/\\sqrt n = ${s}/\\sqrt{${n}} = ${n4(se)}$.`, `Standart xəta: $s/\\sqrt n = ${s}/\\sqrt{${n}} = ${n4(se)}$.`),
        b(`$t = \\dfrac{${xbar} - ${mu0}}{${n4(se)}} = ${n4(t)}$.`, `$t = \\dfrac{${xbar} - ${mu0}}{${n4(se)}} = ${n4(t)}$.`),
        b(`Under $H_0$, $t \\sim t(${n - 1})$. Two-sided 5% critical value: $\\pm${n4(crit, 3)}$; p-value $= ${n4(p, 4)}$.`,
          `$H_0$ doğru olduqda $t \\sim t(${n - 1})$. İkitərəfli 5% kritik qiymət: $\\pm${n4(crit, 3)}$; p-qiymət $= ${n4(p, 4)}$.`),
        b(`Verdict: ${rej ? 'reject H₀: the machine seems off target' : 'keep H₀: the data are consistent with the target'}.`,
          `Nəticə: ${rej ? 'H₀ rədd edilir — maşın hədəfdən yayınır' : 'H₀ saxlanılır — məlumatlar hədəflə uyğundur'}.`),
      ],
      chart: { family: 't', params: [n - 1], shade: [[-Infinity, -crit], [crit, Infinity]], marks: [{ x: t, label: `t = ${n4(t, 2)}` }] },
      explain: b(
        `The red tails are the 5% rejection region. Your statistic ${rej ? 'lands inside it' : 'stays outside it'}.`,
        `Qırmızı quyruqlar 5%-lik kritik oblastdır. Sizin statistikanız ${rej ? 'bu oblastın içinə düşür' : 'bu oblastdan kənarda qalır'}.`,
      ),
    }
  },
}

const T_VAR_CI: Template = {
  key: 'var-ci', level: 'Hard', topic: TOPIC.ci, title: b('Confidence interval for a variance', 'Dispersiya üçün etibarlılıq intervalı'),
  build: (rng) => {
    const n = rng ? int(rng, 6, 40) : 20
    const s2 = rng ? round(1 + rng() * 20, 2) : 9
    const conf = rng ? pick(rng, [0.9, 0.95, 0.99]) : 0.95
    const a = round(1 - conf, 4)
    const d = chisq(n - 1)
    const qLo = d.quantile(a / 2)
    const qHi = d.quantile(1 - a / 2)
    const lo = ((n - 1) * s2) / qHi
    const hi = ((n - 1) * s2) / qLo
    return {
      statement: b(
        `From $n = ${n}$ Normal observations the sample variance is $s^2 = ${s2}$. Build a ${conf * 100}% confidence interval for $\\sigma^2$ and give its UPPER bound.`,
        `Normal paylanmış $n = ${n}$ müşahidəyə görə seçmə dispersiyası $s^2 = ${s2}$-dir. $\\sigma^2$ üçün ${conf * 100}%-lik etibarlılıq intervalı qurun və onun YUXARI sərhədini yazın.`,
      ),
      ask: b('upper bound =', 'yuxarı sərhəd ='), answer: hi, rel: 3e-3, abs: 1e-3,
      hint: b(
        '(n − 1)S²/σ² ~ χ²(n − 1). Solve the inequality for σ². Dividing by the SMALL quantile gives the upper bound.',
        '(n − 1)S²/σ² ~ χ²(n − 1). Bərabərsizliyi σ²-yə nəzərən həll edin. KİÇİK kvantilə böləndə yuxarı sərhəd alınır (kiçik ədədə bölmək böyük nəticə verir).',
      ),
      steps: [
        b(`Pivot: $\\dfrac{(n-1)S^2}{\\sigma^2} \\sim \\chi^2(${n - 1})$ (Cochran’s theorem).`,
          `Əsas kəmiyyət (pivot): $\\dfrac{(n-1)S^2}{\\sigma^2} \\sim \\chi^2(${n - 1})$ (Koxren teoremi).`),
        b(`Quantiles: $\\chi^2_{${a / 2}} = ${n4(qLo)}$ and $\\chi^2_{${round(1 - a / 2, 4)}} = ${n4(qHi)}$.`,
          `Kvantillər: $\\chi^2_{${a / 2}} = ${n4(qLo)}$ və $\\chi^2_{${round(1 - a / 2, 4)}} = ${n4(qHi)}$.`),
        b(`$\\sigma^2 \\in \\left[\\dfrac{${n - 1}\\cdot ${s2}}{${n4(qHi, 3)}},\\; \\dfrac{${n - 1}\\cdot ${s2}}{${n4(qLo, 3)}}\\right] = [${n4(lo, 3)},\\; ${n4(hi, 3)}]$.`,
          `$\\sigma^2 \\in \\left[\\dfrac{${n - 1}\\cdot ${s2}}{${n4(qHi, 3)}},\\; \\dfrac{${n - 1}\\cdot ${s2}}{${n4(qLo, 3)}}\\right] = [${n4(lo, 3)},\\; ${n4(hi, 3)}]$.`),
        b(`Note the interval is not symmetric around $s^2$: the χ² curve is skewed.`,
          `Diqqət edin: interval $s^2$-yə nəzərən simmetrik deyil, çünki χ² əyrisi asimmetrikdir (sağa əyilib).`),
      ],
      chart: { family: 'chisq', params: [n - 1], shade: [[0, qLo], [qHi, Infinity]], marks: [{ x: qLo, label: n4(qLo, 2) }, { x: qHi, label: n4(qHi, 2) }] },
      explain: b(
        `The middle (unshaded) ${conf * 100}% of χ²(${n - 1}) is what the interval is built from; each red tail holds ${a / 2}.`,
        `İnterval χ²(${n - 1}) paylanmasının ortadakı (rənglənməmiş) ${conf * 100}%-lik hissəsindən qurulur; hər qırmızı quyruğun sahəsi ${a / 2}-dir.`,
      ),
    }
  },
}

const T_GOF: Template = {
  key: 'gof', level: 'Hard', topic: TOPIC.test, title: b('Is this die fair?', 'Bu zər ədalətlidirmi?'),
  build: (rng) => {
    let counts: number[]
    if (rng) {
      const n = pick(rng, [60, 90, 120])
      const loaded = rng() < 0.5
      const w = loaded ? [1, 1, 1, 1, 1, 1.6] : [1, 1, 1, 1, 1, 1]
      const tot = w.reduce((s, v) => s + v, 0)
      counts = [0, 0, 0, 0, 0, 0]
      for (let i = 0; i < n; i++) {
        let u = rng() * tot, f = 0
        while (u > w[f]) { u -= w[f]; f++ }
        counts[Math.min(f, 5)]++
      }
    } else counts = [8, 12, 9, 14, 6, 11]
    const n = counts.reduce((s, v) => s + v, 0)
    const r = chiSquareGOF(counts)
    const E = n / 6
    const crit = r.critical[0]
    const sig = r.pValue < 0.05
    return {
      statement: b(
        `A die is rolled $${n}$ times. Faces 1–6 came up ${counts.join(', ')} times. Run a χ² goodness-of-fit test of “the die is fair” and give the p-value.`,
        `Zər $${n}$ dəfə atılıb. 1–6 üzləri müvafiq olaraq ${counts.join(', ')} dəfə düşüb. “Zər ədalətlidir” fərziyyəsini χ² uyğunluq meyarı ilə yoxlayın və p-qiyməti yazın.`,
      ),
      ask: b('p-value =', 'p-qiymət ='), answer: r.pValue, rel: 2e-2, abs: 1e-3,
      hint: b(
        'Expected count per face is n/6. Statistic Σ(O − E)²/E; degrees of freedom = 6 − 1 = 5; p = P(χ²(5) ≥ statistic).',
        'Hər üz üçün gözlənilən say n/6-dır. Statistika: Σ(O − E)²/E; sərbəstlik dərəcələri = 6 − 1 = 5; p = P(χ²(5) ≥ statistika).',
      ),
      steps: [
        b(`Expected count per face: $E = ${n}/6 = ${n4(E, 2)}$.`, `Hər üz üçün gözlənilən say: $E = ${n}/6 = ${n4(E, 2)}$.`),
        b(`$\\chi^2 = \\sum \\dfrac{(O-E)^2}{E} = ${counts.map((o) => `\\tfrac{(${o}-${round(E, 2)})^2}{${round(E, 2)}}`).join('+')} = ${n4(r.statistic)}$.`,
          `$\\chi^2 = \\sum \\dfrac{(O-E)^2}{E} = ${counts.map((o) => `\\tfrac{(${o}-${round(E, 2)})^2}{${round(E, 2)}}`).join('+')} = ${n4(r.statistic)}$.`),
        b(`Degrees of freedom: $6 - 1 = 5$ (the counts must add up to ${n}, which removes one).`,
          `Sərbəstlik dərəcələri: $6 - 1 = 5$ (sayların cəmi mütləq ${n} olmalıdır, bu şərt bir sərbəstlik dərəcəsini “yeyir”).`),
        b(`$p = P(\\chi^2(5) \\ge ${n4(r.statistic, 3)}) = ${n4(r.pValue)}$. ${sig ? 'Below 0.05: evidence the die is loaded.' : 'Above 0.05: no evidence against fairness.'}`,
          `$p = P(\\chi^2(5) \\ge ${n4(r.statistic, 3)}) = ${n4(r.pValue)}$. ${sig ? '0,05-dən kiçikdir: zərin qeyri-ədalətli olduğuna dair sübut var.' : '0,05-dən böyükdür: zərin ədalətsiz olduğuna dair sübut yoxdur.'}`),
      ],
      chart: { family: 'chisq', params: [5], shade: [[r.statistic, Infinity]], marks: [{ x: r.statistic, label: `χ² = ${n4(r.statistic, 2)}` }, { x: crit, label: b('5% crit.', '5% kritik') }] },
      explain: b(
        'The shaded area to the right of your statistic IS the p-value.',
        'Statistikanızdan sağdakı rənglənmiş sahə məhz p-qiymətin özüdür.',
      ),
    }
  },
}

const T_CV: Template = {
  key: 'cv-t', level: 'Hard', topic: TOPIC.ml, title: b('Is model B really better?', 'B modeli həqiqətən daha yaxşıdırmı?'),
  build: (rng) => {
    const k = rng ? pick(rng, [5, 10]) : 10
    const m = rng ? round(0.002 + rng() * 0.01, 4) : 0.006
    const s = rng ? round(0.004 + rng() * 0.01, 4) : 0.009
    const frac = 1 / k
    const tNaive = m / (s / Math.sqrt(k))
    const tCorr = m / Math.sqrt((1 / k + frac / (1 - frac)) * s * s)
    const dist = studentT(k - 1)
    const crit = dist.quantile(0.975)
    const nSig = Math.abs(tNaive) > crit
    const cSig = Math.abs(tCorr) > crit
    return {
      statement: b(
        `With ${k}-fold cross-validation, model B beats model A by a mean accuracy difference of $\\bar d = ${m}$ across the ${k} folds, with standard deviation $s_d = ${s}$. Folds share training data, so use the Nadeau–Bengio corrected resampled t statistic. Compute it.`,
        `${k} hissəli çarpaz yoxlamada B modeli A modelini ${k} hissə üzrə orta hesabla $\\bar d = ${m}$ dəqiqlik fərqi ilə qabaqlayır, fərqlərin orta kvadratik meyli $s_d = ${s}$-dir. Hissələrin öyrətmə məlumatları üst-üstə düşür, ona görə Nadeau–Bengio düzəlişli t statistikasından istifadə edin. Onu hesablayın.`,
      ),
      ask: 't_corr =', answer: tCorr, rel: 5e-3, abs: 5e-3,
      hint: b(
        't_corr = d̄ / √[(1/J + n_test/n_train)·s²] with J = number of folds. For k-fold CV, n_test/n_train = 1/(k − 1).',
        't_corr = d̄ / √[(1/J + n_test/n_train)·s²], burada J hissələrin sayıdır. k hissəli çarpaz yoxlamada n_test/n_train = 1/(k − 1).',
      ),
      steps: [
        b(`Naive paired t: $\\bar d/(s_d/\\sqrt{J}) = ${m}/(${s}/\\sqrt{${k}}) = ${n4(tNaive, 3)}$. It pretends the folds are independent.`,
          `Sadəlövh cüt t: $\\bar d/(s_d/\\sqrt{J}) = ${m}/(${s}/\\sqrt{${k}}) = ${n4(tNaive, 3)}$. Bu yanaşma hissələri müstəqil sayır, əslində isə belə deyil.`),
        b(`Correction: $n_{test}/n_{train} = \\tfrac{1/${k}}{1-1/${k}} = ${n4(frac / (1 - frac))}$.`,
          `Düzəliş: $n_{test}/n_{train} = \\tfrac{1/${k}}{1-1/${k}} = ${n4(frac / (1 - frac))}$.`),
        b(`$t_{corr} = \\dfrac{${m}}{\\sqrt{(1/${k} + ${n4(frac / (1 - frac))})\\cdot ${s}^2}} = ${n4(tCorr, 3)}$.`,
          `$t_{corr} = \\dfrac{${m}}{\\sqrt{(1/${k} + ${n4(frac / (1 - frac))})\\cdot ${s}^2}} = ${n4(tCorr, 3)}$.`),
        b(`Compare with $t^*_{${k - 1}} = ${n4(crit, 3)}$ (5%, two-sided): naive says ${nSig ? '“significant”' : '“not significant”'}, corrected says ${cSig ? '“significant”' : '“not significant”'}.`,
          `$t^*_{${k - 1}} = ${n4(crit, 3)}$ ilə müqayisə edirik (5%, ikitərəfli): sadəlövh test ${nSig ? '“əhəmiyyətlidir”' : '“əhəmiyyətli deyil”'} deyir, düzəlişli test isə ${cSig ? '“əhəmiyyətlidir”' : '“əhəmiyyətli deyil”'} deyir.`),
      ],
      chart: { family: 't', params: [k - 1], shade: [[-Infinity, -crit], [crit, Infinity]], marks: [{ x: tNaive, label: b('naive', 'sadəlövh') }, { x: tCorr, label: b('corrected', 'düzəlişli') }] },
      explain: b(
        'The correction shrinks the statistic toward 0, because overlapping training sets make fold scores look more consistent than they really are.',
        'Düzəliş statistikanı 0-a doğru kiçildir, çünki üst-üstə düşən öyrətmə çoxluqları hissələrin nəticələrini əslində olduğundan daha sabit göstərir.',
      ),
    }
  },
}

const T_REG_F: Template = {
  key: 'reg-f', level: 'Hard', topic: TOPIC.ml, title: b('Does the regression explain anything?', 'Reqressiya ümumiyyətlə nəyisə izah edirmi?'),
  build: (rng) => {
    const n = rng ? int(rng, 30, 200) : 50
    const p = rng ? int(rng, 2, 8) : 4
    const r2 = rng ? round(0.05 + rng() * 0.4, 3) : 0.21
    const F = r2 / p / ((1 - r2) / (n - p - 1))
    const d = fisherF(p, n - p - 1)
    const crit = d.quantile(0.95)
    return {
      statement: b(
        `A linear regression with $p = ${p}$ features on $n = ${n}$ rows reaches $R^2 = ${r2}$. Compute the overall F statistic for “all coefficients are zero”.`,
        `$p = ${p}$ əlamətli və $n = ${n}$ sətirli xətti reqressiya $R^2 = ${r2}$ nəticəsini verir. “Bütün əmsallar sıfırdır” fərziyyəsi üçün ümumi F statistikasını hesablayın.`,
      ),
      ask: 'F =', answer: F, rel: 5e-3, abs: 5e-3,
      hint: b('F = (R²/p) / ((1 − R²)/(n − p − 1)).', 'F = (R²/p) / ((1 − R²)/(n − p − 1)): bir əlamətə düşən izah olunan pay, bir qalıq sərbəstlik dərəcəsinə düşən izah olunmayan paya bölünür.'),
      steps: [
        b(`Explained part per feature: $R^2/p = ${n4(r2 / p)}$.`, `Bir əlamətə düşən izah olunan pay: $R^2/p = ${n4(r2 / p)}$.`),
        b(`Unexplained part per residual degree of freedom: $(1-R^2)/(n-p-1) = ${n4((1 - r2) / (n - p - 1), 5)}$.`,
          `Bir qalıq sərbəstlik dərəcəsinə düşən izah olunmayan pay: $(1-R^2)/(n-p-1) = ${n4((1 - r2) / (n - p - 1), 5)}$.`),
        b(`$F = ${n4(F, 3)} \\sim F(${p}, ${n - p - 1})$ under $H_0$; 5% critical value ${n4(crit, 3)}; p-value ${n4(d.sf(F))}.`,
          `$H_0$ doğru olduqda $F = ${n4(F, 3)} \\sim F(${p}, ${n - p - 1})$; 5%-lik kritik qiymət ${n4(crit, 3)}; p-qiymət ${n4(d.sf(F))}.`),
      ],
      chart: { family: 'f', params: [p, n - p - 1], shade: [[crit, Infinity]], marks: [{ x: F, label: `F = ${n4(F, 2)}` }] },
      explain: b(
        'The red tail is the 5% rejection region of F. A model that explains nothing would rarely produce an F out there.',
        'Qırmızı quyruq F üçün 5%-lik kritik oblastdır. Heç nə izah etməyən model oraya düşən F qiymətini çox nadir hallarda verərdi.',
      ),
    }
  },
}

/** The ten course problems, easy → hard. */
export const COURSE: Template[] = [T_CHI_CRIT, T_T_VAR, T_T_CRIT, T_T_TAIL, T_F_CRIT, T_F_VAR, T_T_STAT, T_VAR_CI, T_GOF, T_CV]
/** Templates used by infinite mode. */
export const ALL_TEMPLATES: Template[] = [...COURSE, T_REG_F]

function finish(t: Template, id: string, built: Built): Problem {
  return { id, template: t.key, level: t.level, topic: t.topic, title: t.title, ...built }
}

export function courseProblems(): Problem[] {
  return COURSE.map((t) => finish(t, `course-${t.key}`, t.build(null)))
}

/** Reproducible random problem: the same seed always gives the same problem. */
export function randomProblem(seed: number): Problem {
  const rng = mulberry32(seed)
  const t = ALL_TEMPLATES[Math.floor(rng() * ALL_TEMPLATES.length)]
  return finish(t, `seed-${seed}`, t.build(rng))
}
