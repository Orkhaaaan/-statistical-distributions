import type { ReactNode } from 'react'
import {
  anovaOneWay, chiSquareGOF, chiSquareIndependence, criticalFor, fTestVariances, pValueFor,
  tTestOneSample, tTestPaired, tTestWelch, varianceCI, type Tail, type TestResult,
} from '../../math/tests'
import { chisq } from '../../math/chisq'
import { studentT } from '../../math/studentt'
import { fisherF } from '../../math/fisherf'
import type { Distribution, FamilyName } from '../../math/types'
import { fmt, fmtShort } from '../../lib/format'
import type { Lang } from '../../i18n'

export type TestKind = 'gof' | 'indep' | 'varci' | 't1' | 'welch' | 'paired' | 'fvar' | 'anova'

export interface Effect { label: string; value: number; size: 'negligible' | 'small' | 'medium' | 'large'; note: string }

/** Everything the 5-step stepper needs, independent of which test produced it. */
export interface Built {
  family: FamilyName
  title: string
  question: string
  h0: string
  h1: string
  h0Tex: string
  h1Tex: string
  statWords: ReactNode
  statTex: string
  distLabel: string
  distWords: string
  res: TestResult
  verdictReject: string
  verdictKeep: string
  effect?: Effect
  extra?: ReactNode
  summary: { label: string; value: string }[]
}

/** Bilingual chooser for non-React builders. */
type Pick = <T>(en: T, az: T) => T
const chooser = (lang: Lang): Pick => <T,>(en: T, az: T) => (lang === 'az' ? az : en)

const sizeOf = (v: number, cuts: [number, number, number]): Effect['size'] =>
  v < cuts[0] ? 'negligible' : v < cuts[1] ? 'small' : v < cuts[2] ? 'medium' : 'large'

const tailWord = (tail: Tail, two: string, left: string, right: string) => (tail === 'two' ? two : tail === 'left' ? left : right)
const tailOp = (tail: Tail) => (tail === 'two' ? '\\neq' : tail === 'left' ? '<' : '>')
const dfLabel = (d: number) => (Number.isInteger(d) ? String(d) : fmtShort(d, 4))

function relabel(dist: Distribution, label: string): Distribution { return { ...dist, label } }

// --------------------------------------------------------------------------------------------- χ² GOF
export function buildGOF(observed: number[], alpha: number, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = chiSquareGOF(observed, undefined, alpha)
  const n = r.details.n
  const k = observed.length
  const w = Math.sqrt(r.statistic / n)
  const terms = observed.map((o, i) => `\\frac{(${o}-${fmtShort(r.expected[i], 4)})^2}{${fmtShort(r.expected[i], 4)}}`).join('+')
  return {
    family: 'chisq',
    title: L('Is this die fair?', 'Bu zər ədalətlidirmi?'),
    question: L(
      `We rolled a die ${n} times. Do the counts look like a fair die, or is some face showing up too often?`,
      `Zəri ${n} dəfə atdıq. Alınan saylar ədalətli zərə uyğun gəlirmi, yoxsa hansısa üz həddindən artıq tez-tez düşür?`,
    ),
    h0: L('The die is fair: every face has probability 1/6.', 'Zər ədalətlidir: hər üzün düşmə ehtimalı 1/6-dır.'),
    h1: L('The die is not fair: at least one face has a different probability.', 'Zər ədalətli deyil: ən azı bir üzün ehtimalı 1/6-dan fərqlidir.'),
    h0Tex: 'H_0:\\; p_1=\\dots=p_6=\\tfrac16',
    h1Tex: L('H_1:\\; \\text{some } p_i\\neq\\tfrac16', 'H_1:\\; \\text{hansısa } p_i\\neq\\tfrac16'),
    statWords: L(
      <>A fair die would give about <b className="num">{fmtShort(n / k, 4)}</b> of each face. For every face we square the gap between what we saw and what we expected, divide by the expectation, and add it all up. Big total = big disagreement.</>,
      <>Ədalətli zər hər üzdən təxminən <b className="num">{fmtShort(n / k, 4)}</b> dəfə verərdi (bu, gözlənilən say E-dir). Hər üz üçün müşahidə etdiyimiz say (O) ilə gözlənilən say arasındakı fərqi kvadrata yüksəldirik, gözlənilən saya bölürük və hamısını toplayırıq. Kvadrat ona görədir ki, artıq və əskik düşmələr bir-birini “yeməsin”; bölmə isə fərqi gözləntinin ölçüsünə nisbətdə qiymətləndirir. Cəm nə qədər böyükdürsə, zərlə “ədalətli zər” arasındakı uyğunsuzluq bir o qədər böyükdür.</>,
    ),
    statTex: `\\chi^2=\\sum_{i=1}^{${k}}\\frac{(O_i-E_i)^2}{E_i}=${terms}=${fmt(r.statistic, 4)}`,
    distLabel: `χ²(${k - 1})`,
    distWords: L(
      `If the die were fair, this total would follow a chi-square curve with k − 1 = ${k - 1} degrees of freedom (one is lost because the counts must add up to ${n}).`,
      `Əgər zər ədalətli olsaydı, bu cəm k − 1 = ${k - 1} sərbəstlik dərəcəli xi-kvadrat paylanmasına tabe olardı. Bir sərbəstlik dərəcəsi “itir”, çünki sayların cəmi mütləq ${n}-ə bərabər olmalıdır: ilk ${k - 1} sayı bilsək, sonuncunu artıq hesablaya bilərik.`,
    ),
    res: r,
    verdictReject: L('The counts are too uneven to blame on luck. The evidence says this die is not fair.', 'Saylar o qədər qeyri-bərabərdir ki, bunu təsadüflə izah etmək olmur. Sübutlar göstərir ki, bu zər ədalətli deyil.'),
    verdictKeep: L('The counts are uneven, but no more than a fair die often produces. We have no strong evidence it is loaded.', 'Saylar bir az qeyri-bərabərdir, amma ədalətli zər də tez-tez belə nəticə verir. Zərin “hiyləli” olduğuna dair güclü sübutumuz yoxdur.'),
    effect: { label: L("Cohen's w", 'Koen w'), value: w, size: sizeOf(w, [0.1, 0.3, 0.5]), note: L('w = √(χ²/n): 0.1 small, 0.3 medium, 0.5 large.', 'w = √(χ²/n): 0,1 kiçik, 0,3 orta, 0,5 böyük effekt.') },
    summary: [{ label: L('Rolls', 'Atış sayı'), value: String(n) }, { label: L('Expected per face', 'Hər üz üçün gözlənilən'), value: fmtShort(n / k, 4) }],
  }
}

// --------------------------------------------------------------------------------------------- χ² independence
export function buildIndep(table: number[][], rowNames: string[], colNames: string[], alpha: number, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = chiSquareIndependence(table, alpha)
  const R = table.length, C = table[0].length
  const V = r.details.cramerV
  const minE = Math.min(...r.expected.flat())
  return {
    family: 'chisq',
    title: L('Are two categories related?', 'İki əlamət bir-biri ilə bağlıdırmı?'),
    question: L(
      `Does the ${rowNames.length ? 'row category' : 'row'} (${rowNames.join(', ')}) change what people choose among the columns (${colNames.join(', ')})?`,
      `Sətir kateqoriyası (${rowNames.join(', ')}) insanların sütunlar arasında (${colNames.join(', ')}) seçimini dəyişirmi?`,
    ),
    h0: L('The two variables are independent: the column mix is the same in every row.', 'İki dəyişən müstəqildir: hər sətirdə sütunlar üzrə bölgü (faizlər) eynidir.'),
    h1: L('They are related: the column mix depends on the row.', 'Onlar bağlıdır: sütunlar üzrə bölgü sətirdən asılıdır.'),
    h0Tex: L('H_0:\\; P(\\text{row}\\cap\\text{col}) = P(\\text{row})\\,P(\\text{col})', 'H_0:\\; P(\\text{sətir}\\cap\\text{sütun}) = P(\\text{sətir})\\,P(\\text{sütun})'),
    h1Tex: L('H_1:\\; \\text{not independent}', 'H_1:\\; \\text{müstəqil deyil}'),
    statWords: L(
      <>If rows and columns were unrelated, each cell would hold (row total × column total) / grand total. We compare every cell with that expectation and add up the squared, scaled gaps.</>,
      <>Əgər sətirlər və sütunlar bir-biri ilə əlaqəsiz olsaydı, hər xanada təxminən (sətir cəmi × sütun cəmi) / ümumi cəm qədər müşahidə olardı. Bu, “müstəqillik halında gözlənilən say”dır. Sonra hər xananın faktiki sayını gözlənilənlə müqayisə edirik: fərqi kvadrata yüksəldib gözlənilənə bölür və bütün xanalar üzrə toplayırıq.</>,
    ),
    statTex: `E_{ij}=\\frac{R_iC_j}{N},\\qquad \\chi^2=\\sum_{i=1}^{${R}}\\sum_{j=1}^{${C}}\\frac{(O_{ij}-E_{ij})^2}{E_{ij}}=${fmt(r.statistic, 4)}`,
    distLabel: `χ²(${r.details.df})`,
    distWords: L(
      `Under independence the total follows χ² with (r − 1)(c − 1) = (${R} − 1)(${C} − 1) = ${r.details.df} degrees of freedom.`,
      `Müstəqillik doğrudursa, bu cəm (r − 1)(c − 1) = (${R} − 1)(${C} − 1) = ${r.details.df} sərbəstlik dərəcəli χ² paylanmasına tabedir. Səbəb: sətir və sütun cəmləri məlum olduqda cədvəlin yalnız (r − 1)(c − 1) xanası sərbəst seçilə bilər.`,
    ),
    res: r,
    verdictReject: L('The pattern across the table is too strong to be chance: the two variables are related.', 'Cədvəldəki qanunauyğunluq təsadüf olmaq üçün həddən artıq güclüdür: iki dəyişən bir-biri ilə bağlıdır.'),
    verdictKeep: L('The differences between rows could easily be chance. No evidence the variables are related.', 'Sətirlər arasındakı fərqlər asanlıqla təsadüfi ola bilər. Dəyişənlərin bağlı olduğuna dair sübut yoxdur.'),
    effect: { label: L("Cramér's V", 'Kramer V'), value: V, size: sizeOf(V, [0.1, 0.3, 0.5]), note: L('V = √(χ²/(N·min(r−1, c−1))): 0 none, 1 perfect association.', 'V = √(χ²/(N·min(r−1, c−1))): 0 — heç bir əlaqə yoxdur, 1 — tam əlaqə.') },
    extra: minE < 5 ? (
      <p className="text-sm text-reject">
        {L(
          `Caution: some expected counts are below 5 (smallest ${fmtShort(minE, 3)}), so the χ² approximation may be rough.`,
          `Diqqət: bəzi gözlənilən saylar 5-dən kiçikdir (ən kiçiyi ${fmtShort(minE, 3)}), ona görə χ² yaxınlaşması kobud ola bilər. Belə hallarda kateqoriyaları birləşdirmək və ya Fişerin dəqiq testindən istifadə etmək məsləhətdir.`,
        )}
      </p>
    ) : undefined,
    summary: [
      { label: L('Total N', 'Ümumi N'), value: String(r.details.n) },
      { label: L('Table', 'Cədvəl'), value: `${R} × ${C}` },
      { label: L('Smallest expected', 'Ən kiçik gözlənilən'), value: fmtShort(minE, 3) },
    ],
  }
}

// --------------------------------------------------------------------------------------------- variance CI + test
export function buildVarCI(xs: number[], sigma0sq: number, alpha: number, tail: Tail, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const ci = varianceCI(xs, alpha)
  const stat = ((ci.n - 1) * ci.s2) / sigma0sq
  const dist = chisq(ci.n - 1)
  const pValue = pValueFor(dist, stat, tail)
  const res: TestResult = { statistic: stat, symbol: 'χ²', dist, tail, pValue, alpha, critical: criticalFor(dist, alpha, tail), reject: pValue < alpha, details: { df: ci.n - 1 } }
  const ratio = ci.s2 / sigma0sq
  const conf = Math.round((1 - alpha) * 100)
  return {
    family: 'chisq',
    title: L('How variable is the process?', 'Proses nə qədər dəyişkəndir?'),
    question: L(
      `A machine is supposed to have variance σ₀² = ${fmtShort(sigma0sq, 4)}. Our ${ci.n} measurements have sample variance ${fmtShort(ci.s2, 4)}. Is the true variance ${tailWord(tail, 'different from', 'smaller than', 'larger than')} the spec, and what range is plausible for it?`,
      `Standarta görə dəzgahın dispersiyası σ₀² = ${fmtShort(sigma0sq, 4)} olmalıdır. Bizim ${ci.n} ölçməmizin seçmə dispersiyası ${fmtShort(ci.s2, 4)}-dir. Həqiqi dispersiya standartdan ${tailWord(tail, 'fərqlənirmi', 'kiçikdirmi', 'böyükdürmü')} və onun üçün hansı aralıq inandırıcıdır?`,
    ),
    h0: L(`The true variance equals the spec, σ² = ${fmtShort(sigma0sq, 4)}.`, `Həqiqi dispersiya standarta bərabərdir: σ² = ${fmtShort(sigma0sq, 4)}.`),
    h1: L(`The true variance is ${tailWord(tail, 'different', 'smaller', 'larger')}.`, `Həqiqi dispersiya standartdan ${tailWord(tail, 'fərqlidir', 'kiçikdir', 'böyükdür')}.`),
    h0Tex: `H_0:\\;\\sigma^2=${fmtShort(sigma0sq, 4)}`,
    h1Tex: `H_1:\\;\\sigma^2${tailOp(tail)}${fmtShort(sigma0sq, 4)}`,
    statWords: L(
      <>Cochran’s theorem: for Normal data, (n − 1)·S² / σ² is a chi-square. So we scale our sample variance by the claimed one. If the claim is right, the result should be near n − 1 = {ci.n - 1}.</>,
      <>Koxren teoremi deyir: məlumatlar Normal paylanıbsa, (n − 1)·S² / σ² kəmiyyəti xi-kvadrat paylanmasına tabedir. Ona görə seçmə dispersiyamızı iddia olunan dispersiyaya nisbətdə ölçürük. İddia doğrudursa, nəticə təxminən n − 1 = {ci.n - 1} ətrafında olmalıdır (χ²(n − 1)-in orta qiyməti məhz n − 1-dir).</>,
    ),
    statTex: `\\chi^2=\\frac{(n-1)S^2}{\\sigma_0^2}=\\frac{${ci.n - 1}\\times${fmtShort(ci.s2, 5)}}{${fmtShort(sigma0sq, 5)}}=${fmt(stat, 4)}`,
    distLabel: `χ²(${ci.n - 1})`,
    distWords: L(
      `If the data are Normal and σ² = σ₀², this quantity follows χ²(n − 1) = χ²(${ci.n - 1}).`,
      `Məlumatlar Normal paylanıbsa və σ² = σ₀² doğrudursa, bu kəmiyyət χ²(n − 1) = χ²(${ci.n - 1}) paylanmasına tabedir. Qeyd: bu test Normallıq fərziyyəsinə çox həssasdır.`,
    ),
    res,
    verdictReject: L(
      `The spread we see is too ${ratio > 1 ? 'large' : 'small'} to be explained by sampling luck: the variance does not match the spec.`,
      `Gördüyümüz səpələnmə seçmənin təsadüfi olması ilə izah olunmayacaq qədər ${ratio > 1 ? 'böyükdür' : 'kiçikdir'}: dispersiya standarta uyğun gəlmir.`,
    ),
    verdictKeep: L('The sample spread is consistent with the spec. No evidence the variance is off.', 'Seçmədəki səpələnmə standartla uyğundur. Dispersiyanın normadan kənara çıxdığına dair sübut yoxdur.'),
    effect: {
      label: L('Variance ratio S²/σ₀²', 'Dispersiyalar nisbəti S²/σ₀²'), value: ratio, size: sizeOf(Math.abs(Math.log(ratio)), [0.1, 0.4, 0.9]),
      note: L('1 means the sample spread matches the spec exactly.', '1 o deməkdir ki, seçmədəki səpələnmə standarta tam uyğundur.'),
    },
    extra: (
      <div className="rounded-xl bg-surface-2 p-3 text-sm">
        <div className="text-[11px] uppercase tracking-wider text-muted">{L(`${conf}% confidence interval for σ²`, `σ² üçün ${conf}%-li etibarlılıq intervalı`)}</div>
        <div className="num mt-1 text-[15px]">[{fmt(ci.lo, 6)}, {fmt(ci.hi, 6)}]</div>
        <div className="mt-1 text-xs text-muted">
          {L(
            <>For σ: [{fmt(Math.sqrt(ci.lo), 5)}, {fmt(Math.sqrt(ci.hi), 5)}]. Built from ((n−1)S²/χ²<sub>1−α/2</sub>, (n−1)S²/χ²<sub>α/2</sub>). Note it is not symmetric around S²: the χ² curve is lopsided.</>,
            <>σ üçün: [{fmt(Math.sqrt(ci.lo), 5)}, {fmt(Math.sqrt(ci.hi), 5)}]. İnterval ((n−1)S²/χ²<sub>1−α/2</sub>, (n−1)S²/χ²<sub>α/2</sub>) düsturu ilə qurulur. Diqqət edin: o, S² ətrafında simmetrik deyil, çünki χ² əyrisinin özü asimmetrikdir (sağa uzanır).</>,
          )}
        </div>
      </div>
    ),
    summary: [
      { label: 'n', value: String(ci.n) },
      { label: L('Sample variance S²', 'Seçmə dispersiyası S²'), value: fmtShort(ci.s2, 5) },
      { label: L('Spec σ₀²', 'Standart σ₀²'), value: fmtShort(sigma0sq, 5) },
    ],
  }
}

function cohen(d: number, L: Pick): Effect {
  const a = Math.abs(d)
  return {
    label: L("Cohen's d", 'Koen d'), value: d, size: sizeOf(a, [0.2, 0.5, 0.8]),
    note: L('Difference measured in standard deviations: 0.2 small, 0.5 medium, 0.8 large.', 'Orta kvadratik meyl vahidləri ilə ölçülmüş fərq: 0,2 kiçik, 0,5 orta, 0,8 böyük effekt.'),
  }
}

// --------------------------------------------------------------------------------------------- one-sample t
export function buildT1(xs: number[], mu0: number, alpha: number, tail: Tail, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = tTestOneSample(xs, mu0, alpha, tail)
  const { n, mean, sd } = r.details
  return {
    family: 't',
    title: L('Does the average match the claim?', 'Orta qiymət iddiaya uyğundurmu?'),
    question: L(
      `The shop claims an average of ${fmtShort(mu0, 4)}. Our ${n} measurements average ${fmtShort(mean, 4)}. Is the true average ${tailWord(tail, 'different from', 'below', 'above')} the claim, or is that just a noisy sample?`,
      `Kafe iddia edir ki, orta qiymət ${fmtShort(mu0, 4)}-dir. Bizim ${n} ölçməmizin ortası isə ${fmtShort(mean, 4)} alındı. Həqiqi orta qiymət iddiadan ${tailWord(tail, 'fərqlənirmi', 'aşağıdırmı', 'yuxarıdırmı')}, yoxsa bu sadəcə “səs-küylü” seçmənin nəticəsidir?`,
    ),
    h0: L(`The true average is ${fmtShort(mu0, 4)}.`, `Həqiqi orta qiymət ${fmtShort(mu0, 4)}-dir.`),
    h1: L(`The true average is ${tailWord(tail, 'different', 'lower', 'higher')}.`, `Həqiqi orta qiymət ${tailWord(tail, 'fərqlidir', 'daha aşağıdır', 'daha yuxarıdır')}.`),
    h0Tex: `H_0:\\;\\mu=${fmtShort(mu0, 4)}`,
    h1Tex: `H_1:\\;\\mu${tailOp(tail)}${fmtShort(mu0, 4)}`,
    statWords: L(
      <>How many “standard errors” is our average away from the claim? A standard error is how much an average of {n} values typically wobbles: s/√n = <span className="num">{fmtShort(sd / Math.sqrt(n), 4)}</span>.</>,
      <>Bizim orta qiymətimiz iddiadan neçə “standart xəta” uzaqdadır? Standart xəta — {n} qiymətin ortalamasının bir seçmədən digərinə tipik olaraq nə qədər “titrədiyi”dir: s/√n = <span className="num">{fmtShort(sd / Math.sqrt(n), 4)}</span>. Fərqi bu ölçüyə bölməklə onu vahidsiz ədədə çeviririk: məsələn, t = 3 o deməkdir ki, fərq adi təsadüfi titrəmədən üç dəfə böyükdür.</>,
    ),
    statTex: `t=\\frac{\\bar x-\\mu_0}{s/\\sqrt n}=\\frac{${fmtShort(mean, 5)}-${fmtShort(mu0, 5)}}{${fmtShort(sd, 5)}/\\sqrt{${n}}}=${fmt(r.statistic, 4)}`,
    distLabel: `t(${n - 1})`,
    distWords: L(
      `We had to estimate the spread from the same data, so the statistic follows Student’s t with n − 1 = ${n - 1} degrees of freedom, not the Normal. Its fatter tails are the price of that uncertainty.`,
      `Səpələnməni (s) həmin məlumatların özündən qiymətləndirməli olduq, ona görə statistika Normal paylanmaya deyil, n − 1 = ${n - 1} sərbəstlik dərəcəli Styudent t paylanmasına tabedir. Onun qalın quyruqları bu qeyri-müəyyənliyin “qiymətidir”: σ-nı bilmədiyimiz üçün daha ehtiyatlı olmalıyıq.`,
    ),
    res: r,
    verdictReject: L(
      `Our average is too far from ${fmtShort(mu0, 4)} to blame on sampling noise. The claim looks wrong.`,
      `Orta qiymətimiz ${fmtShort(mu0, 4)}-dən o qədər uzaqdır ki, bunu seçmənin təsadüfiliyi ilə izah etmək olmur. İddia yanlış görünür.`,
    ),
    verdictKeep: L(
      `The gap from ${fmtShort(mu0, 4)} is within what random sampling routinely produces. No strong evidence against the claim.`,
      `${fmtShort(mu0, 4)}-dən olan fərq təsadüfi seçmənin adətən yaratdığı fərqlər çərçivəsindədir. İddiaya qarşı güclü sübut yoxdur.`,
    ),
    effect: cohen(r.details.cohenD, L),
    summary: [{ label: 'n', value: String(n) }, { label: L('Mean', 'Orta qiymət'), value: fmtShort(mean, 5) }, { label: L('Std. dev.', 'Orta kv. meyl'), value: fmtShort(sd, 4) }],
  }
}

// --------------------------------------------------------------------------------------------- Welch
export function buildWelch(x: number[], y: number[], names: [string, string], alpha: number, tail: Tail, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = tTestWelch(x, y, alpha, tail)
  const { n1, n2, mean1, mean2, df } = r.details
  const v1 = varOf(x) / n1, v2 = varOf(y) / n2
  r.dist = relabel(studentT(df), `t(${dfLabel(df)})`)
  return {
    family: 't',
    title: L('Do two groups differ on average?', 'İki qrupun orta qiymətləri fərqlənirmi?'),
    question: L(
      `${names[0]} averages ${fmtShort(mean1, 4)}, ${names[1]} averages ${fmtShort(mean2, 4)}. Is ${names[0]} really ${tailWord(tail, 'different', 'lower', 'higher')}, or could the gap be luck?`,
      `${names[0]} üçün orta qiymət ${fmtShort(mean1, 4)}, ${names[1]} üçün isə ${fmtShort(mean2, 4)}-dir. ${names[0]} həqiqətən ${tailWord(tail, 'fərqlidir', 'daha aşağıdır', 'daha yuxarıdır')}, yoxsa bu fərq təsadüf ola bilər?`,
    ),
    h0: L('Both groups have the same true average.', 'Hər iki qrupun həqiqi orta qiyməti eynidir.'),
    h1: L(`${names[0]}’s average is ${tailWord(tail, 'different', 'lower', 'higher')}.`, `${names[0]} qrupunun orta qiyməti ${tailWord(tail, 'fərqlidir', 'daha aşağıdır', 'daha yuxarıdır')}.`),
    h0Tex: 'H_0:\\;\\mu_1=\\mu_2',
    h1Tex: `H_1:\\;\\mu_1${tailOp(tail)}\\mu_2`,
    statWords: L(
      <>Divide the gap between the averages by its standard error. Welch’s version lets the two groups have different spreads, so it is safe to use by default.</>,
      <>Orta qiymətlər arasındakı fərqi onun standart xətasına bölürük. Uelç variantı iki qrupun səpələnməsinin (dispersiyasının) fərqli olmasına icazə verir, ona görə onu standart seçim kimi təhlükəsiz istifadə etmək olar. Klassik Styudent testi isə dispersiyaların bərabər olduğunu fərz edir və bu fərziyyə pozulanda yanılda bilər.</>,
    ),
    statTex: `t=\\frac{\\bar x_1-\\bar x_2}{\\sqrt{s_1^2/n_1+s_2^2/n_2}}=\\frac{${fmtShort(mean1, 5)}-${fmtShort(mean2, 5)}}{\\sqrt{${fmtShort(v1, 4)}+${fmtShort(v2, 4)}}}=${fmt(r.statistic, 4)}
\\\\[6pt]\\nu=\\frac{(s_1^2/n_1+s_2^2/n_2)^2}{\\frac{(s_1^2/n_1)^2}{n_1-1}+\\frac{(s_2^2/n_2)^2}{n_2-1}}=${fmt(df, 3)}\\quad\\text{(${L('Welch–Satterthwaite', 'Uelç–Satterthueyt')})}`,
    distLabel: `t(${dfLabel(df)})`,
    distWords: L(
      `The statistic approximately follows t with ν ≈ ${fmt(df, 2)} degrees of freedom. ν need not be a whole number: it is a compromise between n₁ − 1 = ${n1 - 1} and n₁ + n₂ − 2 = ${n1 + n2 - 2}.`,
      `Statistika təxminən ν ≈ ${fmt(df, 2)} sərbəstlik dərəcəli t paylanmasına tabedir. ν tam ədəd olmaya bilər: o, n₁ − 1 = ${n1 - 1} ilə n₁ + n₂ − 2 = ${n1 + n2 - 2} arasında bir “kompromis”dir və dispersiyaların nə qədər fərqli olmasından asılıdır.`,
    ),
    res: r,
    verdictReject: L(
      `The gap between ${names[0]} and ${names[1]} is too large to be sampling noise.`,
      `${names[0]} ilə ${names[1]} arasındakı fərq seçmənin təsadüfi titrəməsi olmaq üçün həddən artıq böyükdür: fərq realdır.`,
    ),
    verdictKeep: L(
      'The gap is within what random samples of these sizes routinely produce. No strong evidence of a real difference.',
      'Bu fərq belə ölçülü təsadüfi seçmələrin adətən yaratdığı fərqlər çərçivəsindədir. Real fərqə dair güclü sübut yoxdur.',
    ),
    effect: cohen(r.details.cohenD, L),
    summary: [
      { label: L(`${names[0]} n / mean`, `${names[0]} n / orta`), value: `${n1} / ${fmtShort(mean1, 4)}` },
      { label: L(`${names[1]} n / mean`, `${names[1]} n / orta`), value: `${n2} / ${fmtShort(mean2, 4)}` },
    ],
  }
}

function varOf(xs: number[]) { const m = xs.reduce((s, v) => s + v, 0) / xs.length; return xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1) }

// --------------------------------------------------------------------------------------------- paired
export function buildPaired(after: number[], before: number[], alpha: number, tail: Tail, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = tTestPaired(after, before, alpha, tail)
  const { n, mean, sd } = r.details
  return {
    family: 't',
    title: L('Did the same people change?', 'Eyni insanlarda dəyişiklik olubmu?'),
    question: L(
      `The same ${n} students were measured before and after. Their scores moved by ${fmtShort(mean, 4)} points on average. Is that a real ${tailWord(tail, 'change', 'drop', 'improvement')}?`,
      `Eyni ${n} tələbənin balları əvvəl və sonra ölçüldü. Ballar orta hesabla ${fmtShort(mean, 4)} bal dəyişdi. Bu, real ${tailWord(tail, 'dəyişiklikdirmi', 'azalmadırmı', 'yaxşılaşmadırmı')}?`,
    ),
    h0: L('On average there is no change (mean difference = 0).', 'Orta hesabla heç bir dəyişiklik yoxdur (fərqlərin ortası = 0).'),
    h1: L(`The average difference is ${tailWord(tail, 'not zero', 'negative', 'positive')}.`, `Fərqlərin orta qiyməti ${tailWord(tail, 'sıfır deyil', 'mənfidir', 'müsbətdir')}.`),
    h0Tex: 'H_0:\\;\\mu_D=0',
    h1Tex: `H_1:\\;\\mu_D${tailOp(tail)}0`,
    statWords: L(
      <>Pairing is powerful: we look only at each person’s own difference (after − before), which removes the big person-to-person variation. Then it is just a one-sample t-test on the differences.</>,
      <>Cütləşdirmə güclü üsuldur: hər bir tələbənin yalnız öz fərqinə (sonra − əvvəl) baxırıq. Bu, insanlar arasındakı böyük fərqləri (biri güclü, biri zəif tələbədir) aradan qaldırır və yalnız dəyişikliyin özünü saxlayır. Bundan sonra məsələ sadəcə fərqlər üzrə birseçməli t-testinə çevrilir.</>,
    ),
    statTex: `d_i=x_i^{${L('after', 'sonra')}}-x_i^{${L('before', 'əvvəl')}},\\qquad t=\\frac{\\bar d}{s_d/\\sqrt n}=\\frac{${fmtShort(mean, 5)}}{${fmtShort(sd, 5)}/\\sqrt{${n}}}=${fmt(r.statistic, 4)}`,
    distLabel: `t(${n - 1})`,
    distWords: L(
      `With n = ${n} pairs, the statistic follows t(n − 1) = t(${n - 1}).`,
      `n = ${n} cüt olduqda statistika t(n − 1) = t(${n - 1}) paylanmasına tabedir (fərqlərin özü bir seçmə kimi baxılır).`,
    ),
    res: r,
    verdictReject: L(
      `The average change of ${fmtShort(mean, 4)} is too consistent across people to be chance.`,
      `${fmtShort(mean, 4)} ballıq orta dəyişiklik insanlar arasında o qədər ardıcıldır ki, bunu təsadüf hesab etmək olmaz: effekt realdır.`,
    ),
    verdictKeep: L(
      'The changes are too mixed to rule out chance. No strong evidence of a real effect.',
      'Dəyişikliklər çox qarışıqdır (bəzilərində artıb, bəzilərində azalıb), ona görə təsadüfü istisna etmək olmur. Real effektə dair güclü sübut yoxdur.',
    ),
    effect: { ...cohen(r.details.cohenD, L), label: L("Cohen's d (paired)", 'Koen d (cüt)') },
    summary: [
      { label: L('Pairs', 'Cüt sayı'), value: String(n) },
      { label: L('Mean difference', 'Fərqlərin ortası'), value: fmtShort(mean, 4) },
      { label: L('Sd of differences', 'Fərqlərin orta kv. meyli'), value: fmtShort(sd, 4) },
    ],
  }
}

// --------------------------------------------------------------------------------------------- F variances
export function buildFVar(x: number[], y: number[], names: [string, string], alpha: number, tail: Tail, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = fTestVariances(x, y, alpha, tail)
  const { s1sq, s2sq, d1, d2 } = r.details
  return {
    family: 'f',
    title: L('Is one process less consistent?', 'Proseslərdən biri daha az sabitdirmi?'),
    question: L(
      `${names[0]} has sample variance ${fmtShort(s1sq, 4)}, ${names[1]} has ${fmtShort(s2sq, 4)}. Is ${names[0]}’s spread really ${tailWord(tail, 'different', 'smaller', 'larger')}?`,
      `${names[0]} üçün seçmə dispersiyası ${fmtShort(s1sq, 4)}, ${names[1]} üçün isə ${fmtShort(s2sq, 4)}-dir. ${names[0]} səpələnməsi həqiqətən ${tailWord(tail, 'fərqlidir', 'daha kiçikdir', 'daha böyükdür')}?`,
    ),
    h0: L('Both have the same true variance.', 'Hər ikisinin həqiqi dispersiyası eynidir.'),
    h1: L(`${names[0]}’s variance is ${tailWord(tail, 'different', 'smaller', 'larger')}.`, `${names[0]} dispersiyası ${tailWord(tail, 'fərqlidir', 'daha kiçikdir', 'daha böyükdür')}.`),
    h0Tex: '\\quad H_0:\\;\\sigma_1^2=\\sigma_2^2',
    h1Tex: `H_1:\\;\\sigma_1^2${tailOp(tail)}\\sigma_2^2`,
    statWords: L(
      <>Just divide one sample variance by the other. Equal spreads give a ratio near 1; a ratio far from 1 is suspicious.</>,
      <>Sadəcə bir seçmə dispersiyasını digərinə bölürük. Səpələnmələr bərabərdirsə, nisbət 1-ə yaxın olur; 1-dən xeyli uzaq nisbət isə şübhə doğurur. F əyrisi bizə “1-dən nə qədər uzaqlıq hələ normaldır” sualına cavab verir.</>,
    ),
    statTex: `F=\\frac{S_1^2}{S_2^2}=\\frac{${fmtShort(s1sq, 5)}}{${fmtShort(s2sq, 5)}}=${fmt(r.statistic, 4)}`,
    distLabel: `F(${d1}, ${d2})`,
    distWords: L(
      `Each scaled sample variance is a χ² divided by its df, so their ratio follows F(n₁ − 1, n₂ − 1) = F(${d1}, ${d2}). This test assumes Normal data and is sensitive to outliers.`,
      `Hər miqyaslanmış seçmə dispersiyası öz sərbəstlik dərəcəsinə bölünmüş χ²-dir, ona görə onların nisbəti F(n₁ − 1, n₂ − 1) = F(${d1}, ${d2}) paylanmasına tabedir. Bu test məlumatların Normal paylandığını fərz edir və kənar qiymətlərə (outlier) çox həssasdır.`,
    ),
    res: r,
    verdictReject: L(
      `The spreads differ more than chance allows: ${r.statistic > 1 ? names[0] : names[1]} is less consistent.`,
      `Səpələnmələr təsadüfün icazə verdiyindən çox fərqlənir: ${r.statistic > 1 ? names[0] : names[1]} daha az sabitdir.`,
    ),
    verdictKeep: L('The two spreads are compatible with being equal.', 'İki səpələnmə bərabər olmaqla uyğun gəlir: fərq təsadüfi ola bilər.'),
    effect: {
      label: L('Variance ratio', 'Dispersiyalar nisbəti'), value: r.statistic, size: sizeOf(Math.abs(Math.log(r.statistic)), [0.1, 0.4, 0.9]),
      note: L('1 means identical spreads. Report the ratio, not just the p-value.', '1 eyni səpələnmə deməkdir. Yalnız p-qiyməti deyil, nisbətin özünü də göstərin.'),
    },
    summary: [{ label: `${names[0]} S²`, value: fmtShort(s1sq, 5) }, { label: `${names[1]} S²`, value: fmtShort(s2sq, 5) }],
  }
}

// --------------------------------------------------------------------------------------------- ANOVA
export function buildAnova(groups: number[][], names: string[], alpha: number, lang: Lang = 'en'): Built {
  const L = chooser(lang)
  const r = anovaOneWay(groups, alpha)
  const { ssb, ssw, dfb, dfw, msb, msw, etaSq } = r.details
  r.dist = relabel(fisherF(dfb, dfw), `F(${dfb}, ${dfw})`)
  return {
    family: 'f',
    title: L('Do several groups differ?', 'Bir neçə qrup bir-birindən fərqlənirmi?'),
    question: L(
      `We have ${groups.length} groups (${names.join(', ')}). Are their true averages all the same, or does at least one stand out?`,
      `Bizdə ${groups.length} qrup var (${names.join(', ')}). Onların həqiqi orta qiymətləri hamısı eynidirmi, yoxsa ən azı biri fərqlənir?`,
    ),
    h0: L('All groups have the same true average.', 'Bütün qrupların həqiqi orta qiyməti eynidir.'),
    h1: L('At least one group average is different.', 'Ən azı bir qrupun orta qiyməti fərqlidir.'),
    h0Tex: `H_0:\\;\\mu_1=\\dots=\\mu_{${groups.length}}`,
    h1Tex: L('H_1:\\;\\text{not all equal}', 'H_1:\\;\\text{hamısı bərabər deyil}'),
    statWords: L(
      <>Compare two kinds of spread: how far the group averages are from each other (between), versus how much values wobble inside each group (within). If the groups were identical, both would estimate the same noise and their ratio would be near 1.</>,
      <>İki növ səpələnməni müqayisə edirik: qrup ortalarının bir-birindən nə qədər uzaq olduğu (qruplararası, MS<sub>B</sub>) və qiymətlərin hər qrupun daxilində nə qədər titrədiyi (qrupdaxili, MS<sub>W</sub>). Qruplar eyni olsaydı, hər iki kəmiyyət eyni “səs-küyü” qiymətləndirərdi və nisbətləri 1-ə yaxın olardı. Qruplar fərqlidirsə, qruplararası səpələnmə daha böyük olur və F artır.</>,
    ),
    statTex: `F=\\frac{MS_B}{MS_W}=\\frac{SS_B/(k-1)}{SS_W/(N-k)}=\\frac{${fmtShort(ssb, 5)}/${dfb}}{${fmtShort(ssw, 5)}/${dfw}}=\\frac{${fmtShort(msb, 5)}}{${fmtShort(msw, 5)}}=${fmt(r.statistic, 4)}`,
    distLabel: `F(${dfb}, ${dfw})`,
    distWords: L(
      `Under H₀ the ratio follows F(k − 1, N − k) = F(${dfb}, ${dfw}). Only large values are surprising, so the test is right-tailed.`,
      `H₀ doğrudursa, nisbət F(k − 1, N − k) = F(${dfb}, ${dfw}) paylanmasına tabedir. Yalnız böyük qiymətlər təəccüblüdür (qruplar arası fərq böyükdür), ona görə test sağtərəflidir.`,
    ),
    res: r,
    verdictReject: L(
      'The group averages are spread out far more than within-group noise explains: at least one group differs. (ANOVA does not say which; follow up with pairwise comparisons.)',
      'Qrup ortaları qrupdaxili səs-küyün izah edə biləcəyindən xeyli çox səpələnib: ən azı bir qrup fərqlənir. (ANOVA hansı qrup olduğunu demir; bunun üçün sonra cüt-cüt müqayisələr aparılır.)',
    ),
    verdictKeep: L(
      'The differences between group averages are about what the within-group noise would produce. No evidence that any group differs.',
      'Qrup ortaları arasındakı fərqlər təxminən qrupdaxili səs-küyün yarada biləcəyi qədərdir. Hansısa qrupun fərqləndiyinə dair sübut yoxdur.',
    ),
    effect: {
      label: L('η² (eta squared)', 'η² (eta-kvadrat)'), value: etaSq, size: sizeOf(etaSq, [0.01, 0.06, 0.14]),
      note: L('Share of total variation explained by group membership.', 'Ümumi dəyişkənliyin qrup mənsubiyyəti ilə izah olunan payı.'),
    },
    summary: names.map((nm, i) => ({
      label: nm,
      value: L(
        `n=${groups[i].length}, mean ${fmtShort(groups[i].reduce((s, v) => s + v, 0) / groups[i].length, 4)}`,
        `n=${groups[i].length}, orta ${fmtShort(groups[i].reduce((s, v) => s + v, 0) / groups[i].length, 4)}`,
      ),
    })),
  }
}
