import type { FamilyName } from '../math/types'
import type { Bi } from '../i18n'

type MomentKey = 'mean' | 'variance' | 'sd' | 'mode' | 'median' | 'skewness' | 'exKurtosis'

export interface FamilyContent {
  oneLiner: Bi
  personality: Bi
  /** LaTeX */
  birth: string
  birthPlain: Bi
  /** Longer, step-by-step explanation for beginners (shown under the personality card). */
  explain: Bi
  pdf: string // LaTeX
  cdf: string // LaTeX
  uses: Bi[]
  /** LaTeX; a Bi when the formula contains words. */
  formulas: Record<MomentKey, string | Bi>
}

export const FAMILIES: Record<FamilyName, FamilyContent> = {
  normal: {
    oneLiner: {
      en: 'The bell curve: the raw material that every other shape here is built from.',
      az: 'Zəng əyrisi: buradakı bütün digər paylanmaların hazırlandığı “xammal”.',
    },
    personality: {
      en: 'Calm and symmetric. Most values sit near the middle; big surprises are rare and get rarer very fast.',
      az: 'Sakit və simmetrik. Qiymətlərin çoxu ortaya yaxındır; böyük sürprizlər nadirdir və mərkəzdən uzaqlaşdıqca çox sürətlə daha da nadirləşir.',
    },
    birth: 'Z \\sim N(0,1)',
    birthPlain: {
      en: 'Add up many small independent effects and you get one of these (the central limit theorem).',
      az: 'Çoxlu kiçik, bir-birindən asılı olmayan təsirləri toplasanız, nəticə Normal paylanır (mərkəzi limit teoremi).',
    },
    explain: {
      en: 'About 68% of values fall within one standard deviation of the mean, 95% within two, and 99.7% within three. The standard Normal Z has mean 0 and standard deviation 1; any Normal X can be turned into Z by (X − μ)/σ.',
      az: 'Qiymətlərin təxminən 68%-i orta qiymətdən bir orta kvadratik meyl məsafəsində, 95%-i iki, 99,7%-i isə üç məsafədə yerləşir (“üç siqma qaydası”). Standart Normal Z-in orta qiyməti 0, orta kvadratik meyli 1-dir; istənilən Normal X-i (X − μ)/σ çevirməsi ilə Z-ə gətirmək olar.',
    },
    pdf: '\\varphi(z)=\\frac{1}{\\sqrt{2\\pi}}e^{-z^2/2}',
    cdf: '\\Phi(z)=\\tfrac12\\operatorname{erfc}\\!\\left(-z/\\sqrt2\\right)',
    uses: [
      { en: 'Measurement error', az: 'Ölçmə xətaları' },
      { en: 'Sums and averages (CLT)', az: 'Cəmlər və ortalamalar (MLT)' },
      { en: 'The starting point for χ², t and F', az: 'χ², t və F üçün başlanğıc nöqtə' },
    ],
    formulas: { mean: '\\mu', variance: '\\sigma^2', sd: '\\sigma', mode: '\\mu', median: '\\mu', skewness: '0', exKurtosis: '0' },
  },
  chisq: {
    oneLiner: {
      en: 'Square some bell-curve numbers and add them up. The total follows a chi-square curve.',
      az: 'Bir neçə zəng əyrisi ədədini kvadrata yüksəldib toplayın. Alınan cəm xi-kvadrat (χ²) paylanmasına tabedir.',
    },
    personality: {
      en: 'An accountant of squared surprises. It can never be negative, it leans to the right, and the more pieces it adds up (k), the more it relaxes into a bell shape centred at k.',
      az: 'Kvadrata yüksəldilmiş sürprizlərin mühasibi. Heç vaxt mənfi ola bilməz, sağa doğru əyilib, və topladığı hissələrin sayı (k) artdıqca, mərkəzi k olan zəng formasına doğru “rahatlaşır”.',
    },
    birth: 'Q = Z_1^2 + Z_2^2 + \\cdots + Z_k^2 \\;\\sim\\; \\chi^2(k)',
    birthPlain: {
      en: 'Take k independent standard Normals, square each one, add them up.',
      az: 'k sayda müstəqil standart Normal ədəd götürün, hər birini kvadrata yüksəldin və hamısını toplayın.',
    },
    explain: {
      en: 'Why squares? A square measures the size of a surprise regardless of its direction. Each Z² has average 1, so the sum of k of them has average k and variance 2k. When you compare observed counts with expected ones, the standardized squared differences add up to approximately a χ²; that is why it judges “is the data more surprising than chance?”.',
      az: 'Niyə kvadrat? Kvadrat sürprizin istiqamətindən asılı olmayaraq onun ölçüsünü göstərir: −2 və +2 eyni dərəcədə “təəccüblüdür”. Hər Z²-nin orta qiyməti 1-dir, ona görə k ədədin cəminin orta qiyməti k, dispersiyası isə 2k olur. Müşahidə olunan tezlikləri gözlənilənlərlə müqayisə edəndə standartlaşdırılmış kvadrat fərqlərin cəmi təxminən χ² paylanır; buna görə χ² “məlumatlar təsadüfdən daha təəccüblüdürmü?” sualına cavab verir.',
    },
    pdf: 'f(x)=\\frac{x^{k/2-1}e^{-x/2}}{2^{k/2}\\,\\Gamma(k/2)},\\quad x>0',
    cdf: 'F(x)=P\\!\\left(\\tfrac k2,\\tfrac x2\\right)=\\frac{\\gamma(k/2,\\,x/2)}{\\Gamma(k/2)}',
    uses: [
      { en: 'Goodness of fit (is this die fair?)', az: 'Uyğunluq meyarı (zər ədalətlidirmi?)' },
      { en: 'Independence in contingency tables', az: 'Qoşma cədvəllərdə asılılığın yoxlanması' },
      { en: 'Confidence intervals for a variance', az: 'Dispersiya üçün etibarlılıq intervalı' },
      { en: 'Feature selection (SelectKBest(chi2))', az: 'Əlamətlərin seçilməsi (SelectKBest(chi2))' },
    ],
    formulas: {
      mean: 'E[Q]=k',
      variance: '\\operatorname{Var}(Q)=2k',
      sd: '\\sqrt{2k}',
      mode: '\\max(k-2,\\,0)',
      median: {
        en: '\\approx k\\left(1-\\tfrac{2}{9k}\\right)^3 \\text{ (solved numerically here)}',
        az: '\\approx k\\left(1-\\tfrac{2}{9k}\\right)^3 \\text{ (burada ədədi üsulla tapılır)}',
      },
      skewness: '\\gamma_1=\\sqrt{8/k}',
      exKurtosis: '\\gamma_2=12/k',
    },
  },
  t: {
    oneLiner: {
      en: 'A bell curve that admits it is unsure: what you get when you divide by an estimated spread instead of the true one.',
      az: 'Əmin olmadığını etiraf edən zəng əyrisi: həqiqi səpələnmə əvəzinə qiymətləndirilmiş səpələnməyə böləndə alınan paylanma.',
    },
    personality: {
      en: 'Like the Normal, but more cautious. It has fatter tails because it admits it is unsure when data is small. Give it more degrees of freedom and it calms down into the Normal.',
      az: 'Normal kimidir, amma daha ehtiyatlıdır. Məlumat az olanda əmin olmadığını etiraf edir, ona görə quyruqları daha qalındır. Sərbəstlik dərəcələri artdıqca sakitləşib Normal paylanmaya çevrilir.',
    },
    birth: 'T = \\frac{Z}{\\sqrt{V/k}},\\quad Z\\sim N(0,1),\\; V\\sim\\chi^2(k)\\text{ independent}',
    birthPlain: {
      en: 'A Normal divided by the square root of a chi-square that has been scaled by its degrees of freedom.',
      az: 'Normal ədədin, öz sərbəstlik dərəcələrinə bölünmüş xi-kvadratın kvadrat kökünə nisbəti.',
    },
    explain: {
      en: 'In practice we standardize a sample mean by the sample standard deviation S, not the unknown true σ. S itself is random: (n−1)S²/σ² ~ χ²(n−1). Dividing by this wobbly estimate makes extreme values more likely, which is exactly the fatter tail of t(n−1). William Gosset published it in 1908 under the pen name “Student”.',
      az: 'Praktikada seçmə ortasını naməlum həqiqi σ-ya deyil, seçmə orta kvadratik meyli S-ə bölürük. S özü də təsadüfidir: (n−1)S²/σ² ~ χ²(n−1). Bu “titrəyən” qiymətləndirməyə bölmək ekstremal nəticələri daha ehtimallı edir — t(n−1)-in qalın quyruqları məhz budur. Uilyam Qosset bu paylanmanı 1908-ci ildə “Student” (Tələbə) təxəllüsü ilə dərc edib.',
    },
    pdf: 'f(x)=\\frac{\\Gamma\\!\\left(\\frac{k+1}{2}\\right)}{\\sqrt{k\\pi}\\,\\Gamma\\!\\left(\\frac k2\\right)}\\left(1+\\frac{x^2}{k}\\right)^{-\\frac{k+1}{2}}',
    cdf: 'F(x)=1-\\tfrac12 I_{k/(k+x^2)}\\!\\left(\\tfrac k2,\\tfrac12\\right),\\quad x\\ge 0',
    uses: [
      { en: 'Comparing means with small samples', az: 'Kiçik seçmələrdə orta qiymətlərin müqayisəsi' },
      { en: 'Is model B really better than A? (paired / corrected t)', az: 'B modeli A-dan həqiqətən yaxşıdırmı? (cüt / düzəldilmiş t)' },
      { en: 'A/B tests', az: 'A/B testləri' },
      { en: 'Regression coefficient t-statistics', az: 'Reqressiya əmsallarının t-statistikaları' },
    ],
    formulas: {
      mean: 'E[T]=0 \\quad (k>1)',
      variance: '\\operatorname{Var}(T)=\\frac{k}{k-2}\\quad (k>2)',
      sd: '\\sqrt{k/(k-2)}\\quad (k>2)',
      mode: '0',
      median: '0',
      skewness: '\\gamma_1=0\\quad (k>3)',
      exKurtosis: '\\gamma_2=\\frac{6}{k-4}\\quad (k>4)',
    },
  },
  f: {
    oneLiner: {
      en: 'Divide one averaged chi-square by another. The ratio of two spreads follows an F curve.',
      az: 'Ortalanmış bir xi-kvadratı digərinə bölün. İki səpələnmənin nisbəti F paylanmasına tabedir.',
    },
    personality: {
      en: 'A referee comparing two spreads. A value near 1 means "about the same"; big values mean the top spread is suspiciously larger. It is never negative and always leans right.',
      az: 'İki səpələnməni müqayisə edən hakim. 1-ə yaxın qiymət “təxminən eynidir” deməkdir; böyük qiymətlər surətdəki səpələnmənin şübhəli dərəcədə böyük olduğunu göstərir. Heç vaxt mənfi olmur və həmişə sağa əyilib.',
    },
    birth: 'F = \\frac{U/d_1}{V/d_2},\\quad U\\sim\\chi^2(d_1),\\; V\\sim\\chi^2(d_2)\\text{ independent}',
    birthPlain: {
      en: 'Take two independent chi-squares, divide each by its own degrees of freedom, then divide one by the other.',
      az: 'İki müstəqil xi-kvadrat götürün, hər birini öz sərbəstlik dərəcələrinə bölün, sonra birini digərinə bölün.',
    },
    explain: {
      en: 'Each χ²/d is an “average squared surprise”, i.e. a variance estimate in units of σ². If two groups have the same true variance, the ratio of their sample variances follows F(d₁, d₂) and hovers around 1. ANOVA and regression use the same idea: explained variance per degree of freedom divided by unexplained variance per degree of freedom.',
      az: 'Hər χ²/d bir növ “orta kvadrat sürpriz”, yəni σ² vahidlərində dispersiyanın qiymətləndirilməsidir. Əgər iki qrupun həqiqi dispersiyası eynidirsə, onların seçmə dispersiyalarının nisbəti F(d₁, d₂) paylanır və 1 ətrafında olur. ANOVA və reqressiya da eyni ideyadan istifadə edir: bir sərbəstlik dərəcəsinə düşən izah olunan dispersiya, bir sərbəstlik dərəcəsinə düşən izah olunmayan dispersiyaya bölünür.',
    },
    pdf: 'f(x)=\\frac{1}{x\\,B\\!\\left(\\frac{d_1}{2},\\frac{d_2}{2}\\right)}\\sqrt{\\frac{(d_1x)^{d_1}\\,d_2^{d_2}}{(d_1x+d_2)^{d_1+d_2}}}',
    cdf: 'F(x)=I_{\\frac{d_1x}{d_1x+d_2}}\\!\\left(\\tfrac{d_1}{2},\\tfrac{d_2}{2}\\right)',
    uses: [
      { en: 'Are two variances equal?', az: 'İki dispersiya bərabərdirmi?' },
      { en: 'ANOVA: are several means equal?', az: 'ANOVA: bir neçə orta qiymət bərabərdirmi?' },
      { en: 'Overall F-test of a regression', az: 'Reqressiyanın ümumi F-testi' },
      { en: 'Nested model comparison and f_classif', az: 'İç-içə modellərin müqayisəsi və f_classif' },
    ],
    formulas: {
      mean: 'E[F]=\\frac{d_2}{d_2-2}\\quad (d_2>2)',
      variance: '\\frac{2d_2^2(d_1+d_2-2)}{d_1(d_2-2)^2(d_2-4)}\\quad (d_2>4)',
      sd: '\\sqrt{\\operatorname{Var}(F)}\\quad (d_2>4)',
      mode: { en: '\\frac{d_1-2}{d_1}\\cdot\\frac{d_2}{d_2+2}\\quad (d_1>2),\\text{ else }0', az: '\\frac{d_1-2}{d_1}\\cdot\\frac{d_2}{d_2+2}\\quad (d_1>2),\\text{ əks halda }0' },
      median: { en: '\\text{no closed form: solved numerically}', az: '\\text{qapalı düsturu yoxdur: ədədi üsulla tapılır}' },
      skewness: '\\frac{(2d_1+d_2-2)\\sqrt{8(d_2-4)}}{(d_2-6)\\sqrt{d_1(d_1+d_2-2)}}\\quad (d_2>6)',
      exKurtosis: '12\\,\\frac{d_1(5d_2-22)(d_1+d_2-2)+(d_2-4)(d_2-2)^2}{d_1(d_2-6)(d_2-8)(d_1+d_2-2)}\\quad (d_2>8)',
    },
  },
}

export const MOMENT_META: { key: MomentKey; name: Bi; term: string; meaning: Bi }[] = [
  { key: 'mean', name: { en: 'Mean', az: 'Orta qiymət (riyazi gözləmə)' }, term: 'mean',
    meaning: { en: 'Where the curve would balance: the long-run average.', az: 'Əyrinin tarazlıq nöqtəsi: çoxlu təkrarda alınan uzunmüddətli ortalama.' } },
  { key: 'variance', name: { en: 'Variance', az: 'Dispersiya' }, term: 'variance',
    meaning: { en: 'How spread out values are, in squared units.', az: 'Qiymətlərin nə qədər səpələndiyi (kvadrat vahidlərdə).' } },
  { key: 'sd', name: { en: 'Std. deviation', az: 'Orta kvadratik meyl' }, term: 'standard deviation',
    meaning: { en: 'A typical distance from the mean.', az: 'Orta qiymətdən tipik uzaqlıq (ilkin vahidlərdə).' } },
  { key: 'mode', name: { en: 'Mode', az: 'Moda' }, term: 'mode',
    meaning: { en: 'The single most likely value: the peak.', az: 'Ən ehtimallı qiymət: əyrinin zirvəsi.' } },
  { key: 'median', name: { en: 'Median', az: 'Mediana' }, term: 'median',
    meaning: { en: 'Half the area lies on each side.', az: 'Sahənin yarısı solda, yarısı sağda qalır.' } },
  { key: 'skewness', name: { en: 'Skewness', az: 'Asimmetriya əmsalı' }, term: 'skewness',
    meaning: { en: 'Lopsidedness. Positive means a long right tail.', az: 'Əyrinin bir tərəfə əyilməsi. Müsbət qiymət uzun sağ quyruq deməkdir.' } },
  { key: 'exKurtosis', name: { en: 'Excess kurtosis', az: 'Ekssess' }, term: 'excess kurtosis',
    meaning: { en: 'Tail heaviness compared with the Normal (Normal = 0).', az: 'Quyruqların Normal paylanmaya nisbətən ağırlığı (Normal üçün 0).' } },
]
