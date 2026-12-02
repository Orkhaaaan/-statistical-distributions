import type { Bi } from '../i18n'

/**
 * Every piece of jargon gets an everyday-words explanation, shown on hover/focus.
 * Keys are English and lower-case; values are bilingual.
 */
export const GLOSSARY: Record<string, Bi> = {
  'random variable': {
    en: 'A number that comes out of a chance process — like the result of a die roll, before you roll it.',
    az: 'Təsadüfi prosesin nəticəsində alınan ədəd. Məsələn, zəri atmazdan əvvəl düşəcək xal: hansı olacağını bilmirik, amma mümkün qiymətləri və onların ehtimalını bilirik.',
  },
  normal: {
    en: 'The bell curve. Most values are near the middle, extreme values are rare, and it is perfectly symmetric.',
    az: 'Zəng formalı əyri (Qauss paylanması). Qiymətlərin çoxu ortaya yaxındır, ekstremal qiymətlər nadirdir və əyri tam simmetrikdir. Boy, ölçmə xətası kimi bir çox kəmiyyət belə paylanır.',
  },
  'standard normal': {
    en: 'A bell curve centred at 0 with a typical distance of 1 from the centre. Statisticians call it Z.',
    az: 'Mərkəzi 0-da olan və mərkəzdən tipik uzaqlığı 1 olan zəng əyrisi: N(0, 1). Statistikada onu Z hərfi ilə işarə edirlər.',
  },
  pdf: {
    en: 'Probability density: how tall the curve is at a point. Taller means values near there happen more often.',
    az: 'Ehtimal sıxlığı: əyrinin verilmiş nöqtədəki hündürlüyü. Əyri harada hündürdürsə, o ətrafdakı qiymətlər daha tez-tez rast gəlinir. Ehtimalın özü isə əyrinin altındakı sahədir.',
  },
  cdf: {
    en: 'Cumulative probability: the chance of getting a value at or below x — the area under the curve to the left.',
    az: 'Paylanma funksiyası F(x): təsadüfi kəmiyyətin x-dən kiçik və ya ona bərabər olması ehtimalı, yəni əyrinin x-dən solda qalan sahəsi.',
  },
  quantile: {
    en: 'The x-value that cuts off a given area. The 0.95 quantile is the point with 95% of the area to its left.',
    az: 'Kvantil: verilmiş sahəni kəsən x nöqtəsi. Məsələn, 0,95 kvantili elə nöqtədir ki, əyrinin altındakı sahənin 95%-i ondan solda qalır.',
  },
  'degrees of freedom': {
    en: 'How many independent pieces of information went into a number. More of them = more certainty = less weird shape.',
    az: 'Sərbəstlik dərəcələrinin sayı: bir kəmiyyətin hesablanmasına neçə müstəqil məlumat parçasının daxil olduğu. Nə qədər çoxdursa, nəticə bir o qədər etibarlı olur və əyrinin forması bir o qədər “sakitləşir”.',
  },
  df: {
    en: 'Degrees of freedom: how many independent pieces of information went into a number.',
    az: 'Sərbəstlik dərəcələri: kəmiyyətə neçə müstəqil məlumat parçasının daxil olduğu.',
  },
  mean: {
    en: 'The long-run average: where the curve would balance if it were made of cardboard.',
    az: 'Riyazi gözləmə (orta qiymət): çox sayda təkrarda alınan uzunmüddətli ortalama. Əyrini kartondan kəssəniz, onun tarazlıqda qaldığı nöqtə.',
  },
  variance: {
    en: 'The average squared distance from the mean. A measure of how spread out the values are.',
    az: 'Dispersiya: qiymətlərin orta qiymətdən uzaqlığının kvadratlarının ortalaması. Qiymətlərin nə qədər səpələndiyini göstərir.',
  },
  'standard deviation': {
    en: 'The square root of the variance: a typical distance from the mean, in the original units.',
    az: 'Orta kvadratik meyl (standart sapma): dispersiyanın kvadrat kökü. Qiymətlərin orta qiymətdən tipik uzaqlığını ilkin ölçü vahidlərində göstərir.',
  },
  mode: {
    en: 'The most likely value: the x where the curve is highest.',
    az: 'Moda: ən ehtimallı qiymət, yəni əyrinin ən hündür olduğu x nöqtəsi.',
  },
  median: {
    en: 'The middle value: half the area is to its left, half to its right.',
    az: 'Mediana: ortadakı qiymət. Sahənin yarısı ondan solda, yarısı sağda qalır.',
  },
  skewness: {
    en: 'Lopsidedness. Positive skew means a long tail stretching to the right.',
    az: 'Asimmetriya əmsalı: əyrinin bir tərəfə “əyilməsi”. Müsbət asimmetriya sağa doğru uzanan uzun quyruq deməkdir. Simmetrik əyridə 0-dır.',
  },
  kurtosis: {
    en: 'Tail heaviness compared with the Normal. Positive excess kurtosis means extreme values happen more often than a bell curve would predict.',
    az: 'Ekssess: quyruqların Normal paylanma ilə müqayisədə nə qədər “ağır” olduğu. Müsbət ekssess o deməkdir ki, ekstremal qiymətlər zəng əyrisinin gözlədiyindən daha tez-tez baş verir.',
  },
  'excess kurtosis': {
    en: 'Kurtosis minus 3, so the Normal scores exactly 0. Positive = heavier tails than Normal.',
    az: 'Ekssess (artıq ekssess): ekssess əmsalından 3 çıxılır ki, Normal paylanma üçün tam 0 alınsın. Müsbət qiymət quyruqların Normaldan ağır olduğunu göstərir.',
  },
  moment: {
    en: 'A summary number of a distribution: the 1st moment is the mean, the 2nd relates to spread, the 3rd to lopsidedness, the 4th to tails.',
    az: 'Moment: paylanmanı xülasə edən ədəd. 1-ci moment orta qiymət, 2-ci səpələnmə (dispersiya), 3-cü asimmetriya, 4-cü isə quyruqların ağırlığı (ekssess) ilə bağlıdır.',
  },
  'p-value': {
    en: 'If nothing interesting were going on, how surprising would data this extreme be? Small p = very surprising.',
    az: 'p-qiymət: əgər heç bir maraqlı effekt olmasaydı (H₀ doğru olsaydı), bu qədər ekstremal və ya daha ekstremal nəticə almağın ehtimalı. Kiçik p — nəticə çox təəccüblüdür, H₀-a şübhə yaranır.',
  },
  alpha: {
    en: 'The surprise threshold you choose in advance (often 5%). If p falls below it, you reject the “nothing going on” idea.',
    az: 'Əhəmiyyətlilik səviyyəsi α: əvvəlcədən seçilən “təəccüb həddi” (adətən 5%). p bu həddən kiçik olarsa, “heç nə baş vermir” fərziyyəsini (H₀) rədd edirik. α həm də doğru H₀-ı səhvən rədd etmək ehtimalıdır.',
  },
  'critical value': {
    en: 'The boundary of the rejection region: statistics beyond it count as “too surprising”.',
    az: 'Kritik qiymət: kritik oblastın sərhədi. Statistika bu sərhəddən kənara çıxarsa, nəticə “çox təəccüblü” sayılır və H₀ rədd edilir.',
  },
  'rejection region': {
    en: 'The range of statistic values so extreme that you would stop believing the null hypothesis.',
    az: 'Kritik oblast (rədd oblastı): statistikanın elə qiymətləri ki, onlar alındıqda sıfır fərziyyəyə inanmağı dayandırırıq. Onun sahəsi düz α-ya bərabərdir.',
  },
  'null hypothesis': {
    en: 'The boring default story, e.g. “the die is fair” or “the two models are equally good”.',
    az: 'Sıfır fərziyyə H₀: “darıxdırıcı”, ilkin fərziyyə. Məsələn, “zər ədalətlidir” və ya “iki model eyni dərəcədə yaxşıdır”. Sübut tələb olunan isə alternativ fərziyyədir.',
  },
  'test statistic': {
    en: 'One number that summarises how far your data are from what the null hypothesis predicts.',
    az: 'Test statistikası: məlumatların sıfır fərziyyənin gözləntisindən nə qədər uzaq olduğunu bir ədədlə ifadə edir.',
  },
  'monte carlo': {
    en: 'Learning about a distribution by simulating it many times with random numbers, instead of doing calculus.',
    az: 'Monte-Karlo üsulu: paylanmanı inteqral hesablamaq əvəzinə, təsadüfi ədədlərlə dəfələrlə modelləşdirib öyrənmək.',
  },
  'q-q plot': {
    en: 'Plot your data’s quantiles against the theory’s quantiles. If the theory is right, the dots fall on a straight line.',
    az: 'Q-Q qrafiki: məlumatların kvantillərini nəzəri kvantillərə qarşı çəkirik. Nəzəriyyə doğrudursa, nöqtələr düz xətt üzərinə düşür.',
  },
  'kolmogorov–smirnov': {
    en: 'The biggest vertical gap between the data’s cumulative curve and the theoretical one. Small gap = good fit.',
    az: 'Kolmoqorov–Smirnov meyarı: məlumatların empirik paylanma funksiyası ilə nəzəri funksiya arasındakı ən böyük şaquli fərq. Fərq kiçikdirsə, uyğunluq yaxşıdır.',
  },
  'law of large numbers': {
    en: 'Averages of many random draws settle down near the true mean. More data = less wobble.',
    az: 'Böyük ədədlər qanunu: çoxlu təsadüfi müşahidənin ortalaması həqiqi orta qiymətə yaxınlaşır. Məlumat nə qədər çox olsa, ortalama bir o qədər az “titrəyir”.',
  },
  'central limit theorem': {
    en: 'Add up many independent random things and the total looks like a bell curve, whatever the pieces looked like.',
    az: 'Mərkəzi limit teoremi: çoxlu müstəqil təsadüfi kəmiyyəti toplasanız, ayrı-ayrı hissələr necə paylanmasından asılı olmayaraq cəm zəng əyrisinə (Normal paylanmaya) bənzəyir.',
  },
  heteroscedasticity: {
    en: 'When different groups have different spreads. Welch’s t-test is designed to cope with it.',
    az: 'Heteroskedastiklik: müxtəlif qrupların səpələnməsinin (dispersiyasının) fərqli olması. Uelç t-testi məhz bu hal üçün nəzərdə tutulub.',
  },
  'effect size': {
    en: 'How big a difference is in practical terms — not just whether it is real, but whether it matters.',
    az: 'Effekt ölçüsü: fərqin praktik baxımdan nə qədər böyük olduğu. Yalnız fərqin real olub-olmadığını deyil, onun əhəmiyyətli olub-olmadığını göstərir.',
  },
  'cross-validation': {
    en: 'Splitting data into folds, training on some and testing on the rest, repeatedly, to estimate real-world performance.',
    az: 'Çarpaz yoxlama: məlumatları hissələrə (fold) bölüb, bəzilərində öyrədib qalanlarında yoxlamaq və bunu təkrarlamaq. Modelin real dünyadakı keyfiyyətini qiymətləndirmək üçün istifadə olunur.',
  },
  'contingency table': {
    en: 'A table that counts how often each combination of two categories occurs.',
    az: 'Qoşma cədvəl (kontingentlik cədvəli): iki kateqoriyanın hər bir birləşməsinin neçə dəfə rast gəldiyini sayan cədvəl.',
  },
  'confidence interval': {
    en: 'A range built by a procedure that captures the true value in, say, 95% of repeated experiments.',
    az: 'Etibarlılıq intervalı: elə bir qayda ilə qurulan aralıq ki, təcrübəni dəfələrlə təkrarlasaq, halların məsələn 95%-ində həqiqi qiyməti əhatə edir.',
  },
  anova: {
    en: 'Analysis of variance: are several group means different? It compares spread between groups with spread within groups.',
    az: 'Dispersiya analizi (ANOVA): bir neçə qrupun orta qiymətləri fərqlidirmi? Qruplar arasındakı səpələnməni qrupların daxilindəki səpələnmə ilə müqayisə edir.',
  },
  'r-squared': {
    en: 'The share of the variation in y that the model explains. 0 = nothing, 1 = everything.',
    az: 'Determinasiya əmsalı R²: y-in dəyişkənliyinin modelin izah etdiyi payı. 0 — heç nə izah etmir, 1 — hər şeyi izah edir.',
  },
  independent: {
    en: 'Knowing one value tells you nothing about the other.',
    az: 'Müstəqil: birinin qiymətini bilmək digəri haqqında heç bir məlumat vermir.',
  },
}

export function lookup(term: string): Bi | undefined {
  return GLOSSARY[term.toLowerCase()]
}
