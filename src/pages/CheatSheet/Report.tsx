import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { make } from '../../math'
import type { FamilyName, MomentValue, Moments } from '../../math/types'
import { DistChart, type CurveSpec } from '../../charts/DistChart'
import { MomentText, Slider, Tex } from '../../components/ui'
import { FAMILIES } from '../../content/families'
import { COLOR, familyName } from '../../theme'
import { localeOf, useLang, type Bi } from '../../i18n'
import { RELATIONS } from './relations'

const MOMENT_COLS: { key: keyof Moments; label: Bi }[] = [
  { key: 'mean', label: { en: 'Mean', az: 'Orta qiymət' } },
  { key: 'variance', label: { en: 'Variance', az: 'Dispersiya' } },
  { key: 'sd', label: { en: 'SD', az: 'Orta kv. meyl' } },
  { key: 'mode', label: { en: 'Mode', az: 'Moda' } },
  { key: 'median', label: { en: 'Median', az: 'Mediana' } },
  { key: 'skewness', label: { en: 'Skewness', az: 'Asimmetriya' } },
  { key: 'exKurtosis', label: { en: 'Ex. kurtosis', az: 'Ekssess' } },
]

const FAMS3 = ['chisq', 't', 'f'] as const

export default function Report() {
  const { L, T, lang } = useLang()
  const [kChi, setKChi] = useState(5)
  const [kT, setKT] = useState(10)
  const [d1, setD1] = useState(5)
  const [d2, setD2] = useState(12)
  const today = new Date().toLocaleDateString(localeOf(lang), { year: 'numeric', month: 'long', day: 'numeric' })

  const examples = useMemo(() => ([
    ['normal', make('normal', [0, 1])], ['chisq', make('chisq', [kChi])], ['t', make('t', [kT])], ['f', make('f', [d1, d2])],
  ] as const), [kChi, kT, d1, d2])

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 print:max-w-none print:p-0">
      {/* toolbar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="text-sm text-ink-2">
          {L(
            'A print-ready report. Choose the example degrees of freedom, then print or save as PDF (A4).',
            'Çapa hazır hesabat. Nümunələr üçün sərbəstlik dərəcələrini seçin, sonra çap edin və ya PDF (A4) kimi saxlayın. Bütün cədvəl və qrafiklər seçiminizə uyğun yenilənir.',
          )}
        </div>
        <div className="flex gap-2">
          <Link to="/cheatsheet" className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2">{L('Back to cheat sheet', 'Xülasəyə qayıt')}</Link>
          <button type="button" onClick={() => window.print()} className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-90">{L('Print / save as PDF', 'Çap et / PDF kimi saxla')}</button>
        </div>
        <div className="grid w-full gap-4 sm:grid-cols-4">
          <Slider label="χ²: k" value={kChi} min={1} max={40} onChange={setKChi} color={COLOR.chisq} />
          <Slider label="t: k" value={kT} min={1} max={40} onChange={setKT} color={COLOR.t} />
          <Slider label="F: d₁" value={d1} min={1} max={30} onChange={setD1} color={COLOR.f} />
          <Slider label="F: d₂" value={d2} min={1} max={60} onChange={setD2} color={COLOR.f} />
        </div>
      </div>

      <article className="rounded-2xl border border-line bg-surface px-6 py-10 text-[15px] leading-relaxed text-ink md:px-14 print:border-0 print:p-0 print:text-[11pt]">
        {/* ---------- title page */}
        <section className="flex min-h-[60vh] flex-col justify-center print:min-h-[240mm]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            {L('Course report · Probability Theory and Mathematical Statistics', 'Kurs işi · Ehtimal nəzəriyyəsi və riyazi statistika')}
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-5xl">
            {L(
              'Some statistical distributions (Chi-square, Student’s t, Fisher’s F) and their numerical characteristics',
              'Bəzi statistik paylanmalar (Xi-kvadrat, Styudent t, Fişer F) və onların ədədi xarakteristikaları',
            )}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-2">
            {L(
              'How three of the most used distributions in statistics are built from a single standard Normal variable, what their moments are and when they fail to exist, and where they appear in hypothesis testing and machine learning.',
              'Statistikada ən çox istifadə olunan üç paylanmanın tək bir standart Normal təsadüfi kəmiyyətdən necə qurulduğu, onların momentlərinin nəyə bərabər olduğu və hansı hallarda mövcud olmadığı, həmçinin bu paylanmaların statistik fərziyyələrin yoxlanılmasında və maşın öyrənməsində harada istifadə edildiyi.',
            )}
          </p>
          <div className="mt-10 flex gap-2" aria-hidden>
            {(['normal', 'chisq', 't', 'f'] as FamilyName[]).map((f) => <span key={f} className="h-1.5 w-16 rounded-full" style={{ background: COLOR[f] }} />)}
          </div>
          <p className="num mt-6 text-sm text-muted">{today}</p>
        </section>

        <Sec n="1" title={L('Introduction', 'Giriş')} breakBefore>
          {L(
            <p>
              Students usually meet χ², t and F as three unrelated tables at the back of a textbook. They are in fact one family.
              Starting from a standard Normal variable <Tex>{'Z\\sim N(0,1)'}</Tex>, three operations, <em>squaring</em>, <em>adding</em> and{' '}
              <em>dividing</em>, produce every member. This report follows that construction, derives the numerical characteristics
              (mean, variance, mode, median, skewness, excess kurtosis) with their existence conditions, states the limiting relationships
              between the distributions, and shows where they are used in classical tests and in machine learning.
            </p>,
            <>
              <p>
                Tələbələr adətən χ², t və F paylanmaları ilə dərsliyin sonundakı üç ayrı, bir-biri ilə əlaqəsiz görünən cədvəl kimi tanış olurlar.
                Əslində isə bunlar bir ailənin üzvləridir. Standart Normal təsadüfi kəmiyyətdən <Tex>{'Z\\sim N(0,1)'}</Tex> başlayıb cəmi üç
                əməliyyat, yəni <em>kvadrata yüksəltmə</em>, <em>toplama</em> və <em>bölmə</em> tətbiq etməklə bu ailənin bütün üzvlərini almaq olur.
              </p>
              <p>
                Bu işdə həmin quruluş addım-addım izlənilir. Əvvəlcə hər paylanmanın Normal kəmiyyətlərdən necə yarandığı göstərilir. Sonra onların
                ədədi xarakteristikaları, yəni orta qiymət (riyazi gözləmə), dispersiya, moda, mediana, asimmetriya əmsalı və ekssess hesablanır,
                bu xarakteristikaların hansı şərtlər daxilində mövcud olduğu izah edilir. Daha sonra paylanmalar arasındakı limit əlaqələri verilir və
                nəhayət, onların klassik statistik testlərdə və maşın öyrənməsində harada tətbiq olunduğu göstərilir.
              </p>
            </>,
          )}
        </Sec>

        <Sec n="2" title={L('Construction from the Normal', 'Normal paylanmadan qurulma')}>
          {lang === 'az' && (
            <p>
              Aşağıda <Tex>{'Z, Z_1, Z_2, \\dots'}</Tex> bir-birindən asılı olmayan standart Normal kəmiyyətlərdir. “Sərbəstlik dərəcəsi”
              (<Tex>{'k'}</Tex>, <Tex>{'d_1'}</Tex>, <Tex>{'d_2'}</Tex>) sadə dillə desək, cəmə daxil olan müstəqil kvadratların sayıdır.
            </p>
          )}
          {FAMS3.map((f, i) => (
            <div key={f} className="print-avoid mt-4">
              <h3 className="text-lg font-semibold" style={{ color: COLOR[f] }}>2.{i + 1} {familyName(f, lang)}</h3>
              <p className="mt-1">{T(FAMILIES[f].birthPlain)}</p>
              <Tex block>{FAMILIES[f].birth}</Tex>
              <p>{L('Its density and distribution function are', 'Onun sıxlıq funksiyası və paylanma funksiyası belədir:')}</p>
              <Tex block>{FAMILIES[f].pdf}</Tex>
              <Tex block>{FAMILIES[f].cdf}</Tex>
              <p className="text-ink-2"><span className="font-medium text-ink">{L('In plain words. ', 'Sadə dillə. ')}</span>{T(FAMILIES[f].personality)}</p>
            </div>
          ))}
          <Figure n={1} caption={L(
            `Densities of the four examples chosen above: N(0,1), χ²(${kChi}), t(${kT}) and F(${d1}, ${d2}).`,
            `Yuxarıda seçilmiş dörd nümunənin sıxlıq funksiyaları: N(0,1), χ²(${kChi}), t(${kT}) və F(${d1}, ${d2}). χ² və F yalnız müsbət qiymətlər alır və sağa uzanan quyruğa malikdir, t isə Normal kimi simmetrikdir.`,
          )}>
            <div className="grid gap-2 sm:grid-cols-2">
              {examples.map(([f, d]) => {
                const curves: CurveSpec[] = [{ id: 'm', dist: d, color: COLOR[f as FamilyName], width: 2, fillOpacity: 0.08 }]
                return (
                  <div key={f} className="min-w-0">
                    <p className="num text-xs" style={{ color: COLOR[f as FamilyName] }}>{d.label}</p>
                    <DistChart ariaLabel={L(`Density of ${d.label}`, `${d.label} paylanmasının sıxlıq funksiyası`)} curves={curves} xDomain={d.plotRange()} height={150} showYAxis={false} />
                  </div>
                )
              })}
            </div>
          </Figure>
        </Sec>

        <Sec n="3" title={L('Numerical characteristics', 'Ədədi xarakteristikalar')} breakBefore>
          {L(
            <p>
              Table 1 gives the characteristics for the chosen examples. Mode, mean and variance have closed forms; the median of χ² and
              F has none and is obtained by solving <Tex>{'F(m)=\\tfrac12'}</Tex> numerically.
            </p>,
            <p>
              Cədvəl 1-də seçilmiş nümunələrin ədədi xarakteristikaları verilib. Orta qiymət paylanmanın “ağırlıq mərkəzini”, dispersiya və orta
              kvadratik meyl qiymətlərin orta ətrafında nə qədər səpələndiyini, moda ən ehtimallı qiyməti, mediana paylanmanı iki bərabər hissəyə
              bölən nöqtəni, asimmetriya əmsalı əyrinin hansı tərəfə “əyildiyini”, ekssess isə quyruqların Normal paylanmaya nisbətən nə qədər
              ağır olduğunu göstərir. Moda, orta qiymət və dispersiya üçün qapalı düsturlar var. χ² və F paylanmalarının medianası üçün isə belə
              düstur yoxdur, ona görə o, <Tex>{'F(m)=\\tfrac12'}</Tex> tənliyini ədədi üsulla həll etməklə tapılır.
            </p>,
          )}
          <MomentTable caption={L('Table 1. Numerical characteristics of the example distributions.', 'Cədvəl 1. Nümunə paylanmaların ədədi xarakteristikaları.')} rows={examples.map(([, d]) => [d.label, d.moments()])} />
          <h3 className="mt-6 text-lg font-semibold">{L('3.1 Closed forms and existence conditions', '3.1 Qapalı düsturlar və mövcudluq şərtləri')}</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead><tr className="border-b border-line text-muted"><th className="py-1.5 pr-3 font-medium">{L('Characteristic', 'Xarakteristika')}</th>{FAMS3.map((f) => <th key={f} className="py-1.5 pr-3 font-medium" style={{ color: COLOR[f] }}>{familyName(f, lang)}</th>)}</tr></thead>
              <tbody>
                {(['mean', 'variance', 'mode', 'skewness', 'exKurtosis'] as const).map((k) => {
                  const col = MOMENT_COLS.find((c) => c.key === k)
                  return (
                    <tr key={k} className="border-b border-line/60 align-top">
                      <td className="py-2 pr-3 text-ink-2">{col ? T(col.label) : k}</td>
                      {FAMS3.map((f) => <td key={f} className="py-2 pr-3"><Tex>{T(FAMILIES[f].formulas[k])}</Tex></td>)}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <h3 className="mt-6 text-lg font-semibold">{L('3.2 When moments fail to exist', '3.2 Momentlər nə vaxt mövcud olmur')}</h3>
          {L(
            <p>
              Heavy tails make high moments diverge. For <Tex>{'t(k)'}</Tex>, <Tex>{'E|T|^r<\\infty'}</Tex> only when <Tex>{'r<k'}</Tex>;
              for <Tex>{'F(d_1,d_2)'}</Tex>, <Tex>{'E[F^r]<\\infty'}</Tex> only when <Tex>{'r<d_2/2'}</Tex>. Table 2 shows the effect.
              Note that for <Tex>{'t(1)'}</Tex> (the Cauchy distribution) the mean is <em>undefined</em> rather than infinite: both tails
              diverge, so the integral has the form <Tex>{'\\infty-\\infty'}</Tex>.
            </p>,
            <p>
              Quyruqlar ağır olanda (yəni böyük qiymətlər kifayət qədər tez-tez rast gəlinəndə) yüksək tərtibli momentləri hesablayan inteqrallar
              dağılır, yəni sonlu qiymətə yığılmır. <Tex>{'t(k)'}</Tex> paylanması üçün <Tex>{'E|T|^r<\\infty'}</Tex> yalnız <Tex>{'r<k'}</Tex>{' '}
              olduqda doğrudur; <Tex>{'F(d_1,d_2)'}</Tex> üçün isə <Tex>{'E[F^r]<\\infty'}</Tex> yalnız <Tex>{'r<d_2/2'}</Tex> olduqda.
              Məsələn, <Tex>{'t(2)'}</Tex> paylanmasının orta qiyməti var (sıfırdır), amma dispersiyası sonsuzdur. Cədvəl 2 bu effekti göstərir.
              Diqqət edin: <Tex>{'t(1)'}</Tex> (Koşi paylanması) üçün orta qiymət sonsuz deyil, ümumiyyətlə <em>təyin olunmayıb</em>, çünki hər
              iki quyruq dağılır və inteqral <Tex>{'\\infty-\\infty'}</Tex> şəklində qeyri-müəyyənlik verir.
            </p>,
          )}
          <MomentTable caption={L('Table 2. Student’s t and Fisher’s F for small degrees of freedom.', 'Cədvəl 2. Kiçik sərbəstlik dərəcələrində Styudent t və Fişer F paylanmaları.')} rows={[
            ...[1, 2, 3, 4, 5, 10].map((k) => { const d = make('t', [k]); return [d.label, d.moments()] as [string, Moments] }),
            ...[2, 4, 6, 8, 12].map((b) => { const d = make('f', [5, b]); return [d.label, d.moments()] as [string, Moments] }),
          ]} />
        </Sec>

        <Sec n="4" title={L('Relationships between the distributions', 'Paylanmalar arasındakı əlaqələr')}>
          <ul className="space-y-3">
            {RELATIONS.map((r) => (
              <li key={r.tex.en} className="print-avoid">
                <Tex>{T(r.tex)}</Tex>
                <span className="text-ink-2"> : {T(r.plain)} (</span><Tex>{T(r.why)}</Tex><span className="text-ink-2">)</span>
              </li>
            ))}
          </ul>
          {L(
            <p className="mt-4">
              The bridge to statistics is Cochran’s theorem. For a Normal sample, <Tex>{'\\bar X'}</Tex> and <Tex>{'S^2'}</Tex> are
              independent and
            </p>,
            <p className="mt-4">
              Bu nəzəri paylanmaları real məlumatlarla birləşdirən körpü Koxren teoremidir. Normal baş məcmudan götürülmüş seçmə üçün seçmə ortası{' '}
              <Tex>{'\\bar X'}</Tex> və seçmə dispersiyası <Tex>{'S^2'}</Tex> bir-birindən asılı deyil və aşağıdakılar doğrudur (burada bir
              sərbəstlik dərəcəsi ona görə “itir” ki, <Tex>{'\\mu'}</Tex> naməlumdur və onun yerinə <Tex>{'\\bar X'}</Tex> istifadə olunur):
            </p>,
          )}
          <Tex block>{'\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1),\\qquad \\frac{\\bar X-\\mu}{S/\\sqrt n}\\sim t(n-1),\\qquad \\frac{S_1^2/\\sigma_1^2}{S_2^2/\\sigma_2^2}\\sim F(n_1-1,n_2-1).'}</Tex>
          <Figure n={2} caption={L(
            `Student’s t(${kT}) and t(2) against the standard Normal (dashed): heavier tails for fewer degrees of freedom.`,
            `Styudent t(${kT}) və t(2) paylanmaları standart Normal paylanma (qırıq xətt) ilə müqayisədə: sərbəstlik dərəcəsi azaldıqca quyruqlar ağırlaşır, yəni ekstremal qiymətlərin ehtimalı artır.`,
          )}>
            <DistChart ariaLabel={L('t versus Normal', 't paylanması Normal paylanma ilə müqayisədə')} xDomain={[-5, 5]} height={190} curves={[
              { id: 'a', dist: make('t', [kT]), color: COLOR.t, width: 2.2 },
              { id: 'b', dist: make('t', [2]), color: COLOR.t, width: 1.3, dashed: false, fillOpacity: 0.05 },
              { id: 'n', dist: make('normal', [0, 1]), color: COLOR.normal, dashed: true, width: 1.6 },
            ]} />
          </Figure>
        </Sec>

        <Sec n="5" title={L('Applications in testing and machine learning', 'Statistik testlərdə və maşın öyrənməsində tətbiqlər')} breakBefore>
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-muted">
              <th className="py-1.5 pr-3 font-medium">{L('Distribution', 'Paylanma')}</th>
              <th className="py-1.5 pr-3 font-medium">{L('Classical tests', 'Klassik testlər')}</th>
              <th className="py-1.5 font-medium">{L('Machine learning', 'Maşın öyrənməsi')}</th>
            </tr></thead>
            <tbody className="align-top">
              <AppRow f="chisq"
                tests={L('Goodness of fit; independence in contingency tables; confidence interval for σ².',
                  'Uyğunluq meyarı (müşahidə olunan tezliklər gözlənilən paylanmaya uyğundurmu); qarşılıqlı asılılıq cədvəllərində əlamətlərin asılı olmaması testi; σ² üçün etibarlılıq intervalı.')}
                ml={L('Feature selection for count / categorical features (SelectKBest with chi2): rank features by the χ² statistic between feature and class.',
                  'Say və ya kateqoriya tipli əlamətlərin seçilməsi (SelectKBest + chi2): hər əlamət ilə sinif arasındakı χ² statistikası hesablanır və əlamətlər bu statistikaya görə sıralanır; daha böyük χ² daha güclü əlaqə deməkdir.')} />
              <AppRow f="t"
                tests={L('One-sample, paired and Welch two-sample t-tests; confidence intervals for means.',
                  'Bir seçmə üçün, cüt (paired) və Uelç iki seçmə t-testləri; orta qiymət üçün etibarlılıq intervalları.')}
                ml={L('Comparing two models on cross-validation scores (with the Nadeau–Bengio correction for overlapping training sets); A/B tests; t-statistics of regression coefficients.',
                  'İki modelin çarpaz yoxlama (cross-validation) nəticələrinə görə müqayisəsi (öyrədici çoxluqlar üst-üstə düşdüyü üçün Nadeau–Bengio düzəlişi ilə); A/B testləri; reqressiya əmsallarının t-statistikaları (əmsal sıfırdan əhəmiyyətli dərəcədə fərqlənirmi).')} />
              <AppRow f="f"
                tests={L('Equality of two variances; one-way ANOVA.',
                  'İki dispersiyanın bərabərliyi testi; birfaktorlu dispersiya analizi (ANOVA): bir neçə qrupun ortaları eynidirmi.')}
                ml={L('Overall F-test of a regression F = (R²/p)/((1−R²)/(n−p−1)); nested model comparison; ANOVA F feature scoring (f_classif).',
                  'Reqressiyanın ümumi F-testi F = (R²/p)/((1−R²)/(n−p−1)): model ümumiyyətlə nəyisə izah edirmi; iç-içə modellərin müqayisəsi; ANOVA F ilə əlamətlərin qiymətləndirilməsi (f_classif).')} />
            </tbody>
          </table>
          {L(
            <p className="mt-4">
              <span className="font-medium">Caveats used in practice.</span> Testing many features or models inflates false positives (multiple
              testing; control with Bonferroni or Benjamini–Hochberg). With very large <Tex>{'n'}</Tex> almost any difference becomes
              “significant”, so effect sizes (Cohen’s d, Cramér’s V, η²) should be reported next to p-values. Naive paired t-tests on
              k-fold scores underestimate the variance and are overconfident; the corrected resampled t-test replaces
              <Tex>{'\\;s^2/J\\;'}</Tex> by <Tex>{'\\;(1/J+n_{test}/n_{train})\\,s^2'}</Tex>.
            </p>,
            <p className="mt-4">
              <span className="font-medium">Praktikada nəzərə alınmalı məqamlar.</span> Çoxlu əlamət və ya model eyni anda yoxlananda təsadüfən
              “əhəmiyyətli” çıxan nəticələrin sayı artır (çoxsaylı müqayisələr problemi); bunu Bonferroni və ya Benjamini–Hochberg düzəlişləri ilə
              nəzarətdə saxlamaq lazımdır. Seçmə həcmi <Tex>{'n'}</Tex> çox böyük olanda demək olar ki, istənilən kiçik fərq statistik
              baxımdan “əhəmiyyətli” olur, ona görə p-qiymətin yanında effektin ölçüsü də (Koen d, Kramer V, η²) göstərilməlidir. k-qat çarpaz
              yoxlama nəticələrinə sadə cüt t-test tətbiq etmək dispersiyanı aşağı qiymətləndirir və həddən artıq inamlı nəticə verir; düzəldilmiş
              təkrar seçmə t-testində <Tex>{'\\;s^2/J\\;'}</Tex> ifadəsi <Tex>{'\\;(1/J+n_{test}/n_{train})\\,s^2'}</Tex> ilə əvəz olunur.
            </p>,
          )}
        </Sec>

        <Sec n="6" title={L('Numerical methods and verified accuracy', 'Ədədi üsullar və yoxlanılmış dəqiqlik')}>
          <p>{L('All functions are implemented from first principles in TypeScript, without statistical libraries.',
            'Bütün funksiyalar heç bir hazır statistik kitabxanadan istifadə etmədən, sıfırdan TypeScript dilində yazılıb. Aşağıdakı cədvəldə hər kəmiyyət üçün istifadə olunan ədədi üsul göstərilib.')}</p>
          <table className="mt-3 w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-muted">
              <th className="py-1.5 pr-3 font-medium">{L('Quantity', 'Kəmiyyət')}</th>
              <th className="py-1.5 pr-3 font-medium">{L('Method', 'Üsul')}</th>
              <th className="py-1.5 font-medium">{L('Used for', 'Harada istifadə olunur')}</th>
            </tr></thead>
            <tbody className="align-top">
              <MRow q={<Tex>{'\\ln\\Gamma(x)'}</Tex>}
                m={L('Lanczos approximation (g = 7, 9 terms), reflection formula for x < 0.5', 'Lançoş yaxınlaşması (g = 7, 9 hədd); x < 0,5 üçün əks etdirmə düsturu')}
                u={L('normalising constants of all densities', 'bütün sıxlıq funksiyalarının normallaşdırıcı sabitləri')} />
              <MRow q={<Tex>{'P(a,x)'}</Tex>}
                m={L('power series for x < a + 1, otherwise continued fraction by the modified Lentz algorithm', 'x < a + 1 üçün qüvvət sırası, əks halda modifikasiya olunmuş Lents alqoritmi ilə kəsilməz kəsr')}
                u={L('χ² CDF, erfc and the Normal CDF', 'χ² paylanma funksiyası, erfc və Normal paylanma funksiyası')} />
              <MRow q={<Tex>{'I_x(a,b)'}</Tex>}
                m={L('continued fraction (modified Lentz) with the symmetry I_x(a,b) = 1 − I_{1−x}(b,a); 1 − x passed exactly to avoid cancellation',
                  'kəsilməz kəsr (modifikasiya olunmuş Lents) və I_x(a,b) = 1 − I_{1−x}(b,a) simmetriyası; dəqiqlik itkisinin qarşısını almaq üçün 1 − x ayrıca, dəqiq ötürülür')}
                u={L('t and F CDFs and survival functions', 't və F paylanma funksiyaları və sağ quyruq ehtimalları')} />
              <MRow q={<Tex>{'F^{-1}(p)'}</Tex>}
                m={L('Newton–Raphson safeguarded by bisection inside a bracket; the upper half is solved on the survival function',
                  'Nyuton–Rafson üsulu, interval daxilində biseksiya ilə qorunur; yuxarı yarıda tənlik sağ quyruq funksiyası üzərində həll edilir')}
                u={L('critical values, medians', 'kritik qiymətlər, medianalar')} />
              <MRow q={L('Sampling', 'Təsadüfi seçmə')}
                m={L('mulberry32 seeded PRNG, Box–Muller transform; χ², t, F built literally from Normals', 'toxumlu (seed) mulberry32 psevdotəsadüfi ədəd generatoru, Boks–Müller çevirməsi; χ², t və F hərfi mənada Normal kəmiyyətlərdən qurulur')}
                u={L('Monte Carlo simulation', 'Monte-Karlo modelləşdirməsi')} />
            </tbody>
          </table>
          {L(
            <p className="mt-4">
              An automated test suite compares pdf, cdf, survival function, quantiles, mean, variance, skewness, excess kurtosis and
              median with <span className="num">scipy.stats</span> at hundreds of points, including the hardest small cases
              <Tex>{'\\;k=1,2'}</Tex> and <Tex>{'d_1,d_2\\in\\{1,2\\}'}</Tex>, and quantiles from <Tex>{'p=10^{-6}'}</Tex> to
              <Tex>{'\\;1-10^{-4}'}</Tex>. Every value agrees to a relative error below <Tex>{'10^{-6}'}</Tex> (or an absolute error below
              <Tex>{'\\;10^{-12}'}</Tex> for values near zero). The hypothesis tests, regression F and t statistics and the χ² / ANOVA
              feature scores are checked against scipy and numpy in the same way.
            </p>,
            <p className="mt-4">
              Avtomatlaşdırılmış testlər sıxlıq funksiyasını, paylanma funksiyasını, sağ quyruq ehtimalını, kvantilləri, orta qiyməti,
              dispersiyanı, asimmetriya əmsalını, ekssessi və medianı yüzlərlə nöqtədə <span className="num">scipy.stats</span> ilə müqayisə
              edir. Buraya ən çətin kiçik hallar <Tex>{'\\;k=1,2'}</Tex> və <Tex>{'d_1,d_2\\in\\{1,2\\}'}</Tex>, həmçinin
              <Tex>{'\\;p=10^{-6}'}</Tex>-dan <Tex>{'\\;1-10^{-4}'}</Tex>-ə qədər kvantillər daxildir. Bütün qiymətlər nisbi xətası
              <Tex>{'\\;10^{-6}'}</Tex>-dan kiçik olmaqla (sıfıra yaxın qiymətlər üçün isə mütləq xətası <Tex>{'\\;10^{-12}'}</Tex>-dən kiçik
              olmaqla) üst-üstə düşür. Fərziyyə testləri, reqressiyanın F və t statistikaları və χ² / ANOVA əlamət qiymətləndirmələri də eyni
              qaydada scipy və numpy ilə yoxlanılıb.
            </p>,
          )}
        </Sec>

        <Sec n="7" title={L('Conclusions', 'Nəticələr')}>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>{L('χ², t and F are one family: sums of squared Normals, and ratios of a Normal or a χ² to a scaled χ².',
              'χ², t və F bir ailədir: χ² Normal kəmiyyətlərin kvadratlarının cəmidir, t və F isə müvafiq olaraq Normal kəmiyyətin və ya χ²-nın miqyaslanmış χ²-ya nisbətidir.')}</li>
            <li>{L('Degrees of freedom control shape: with more of them χ² becomes symmetric, t becomes Normal, and d₁F tends to χ²(d₁).',
              'Paylanmanın formasını sərbəstlik dərəcələri müəyyən edir: onlar artdıqca χ² simmetrikləşir, t Normal paylanmaya yaxınlaşır, d₁F isə χ²(d₁)-ə yığılır.')}</li>
            <li>{L('Moments can fail to exist; t(k) has moments only of order less than k, F only of order less than d₂/2.',
              'Momentlər həmişə mövcud olmur: t(k) üçün yalnız tərtibi k-dan kiçik, F üçün isə yalnız tərtibi d₂/2-dən kiçik momentlər sonludur.')}</li>
            <li>{L('Cochran’s theorem explains why sample statistics follow these laws, which is the basis of the classical tests.',
              'Koxren teoremi seçmə statistikalarının niyə məhz bu paylanmalara tabe olduğunu izah edir və bütün klassik testlərin əsasını təşkil edir.')}</li>
            <li>{L('The same statistics drive everyday ML practice: feature selection, model comparison and regression diagnostics.',
              'Eyni statistikalar maşın öyrənməsinin gündəlik təcrübəsində də istifadə olunur: əlamətlərin seçilməsi, modellərin müqayisəsi və reqressiya diaqnostikası.')}</li>
          </ul>
        </Sec>

        <Sec n="" title={L('References', 'İstifadə olunmuş ədəbiyyat')}>
          <ol className="list-decimal space-y-1.5 pl-5 text-[14px]">
            <li>Casella, G., &amp; Berger, R. L. (2002). <em>Statistical Inference</em> (2nd ed.). Duxbury.</li>
            <li>Wasserman, L. (2004). <em>All of Statistics: A Concise Course in Statistical Inference</em>. Springer.</li>
            <li>Nadeau, C., &amp; Bengio, Y. (2003). Inference for the generalization error. <em>Machine Learning</em>, 52, 239–281.</li>
            <li>Pedregosa, F. et al. scikit-learn documentation: <span className="num">sklearn.feature_selection</span> (chi2, f_classif, SelectKBest).</li>
            <li>Press, W. H., Teukolsky, S. A., Vetterling, W. T., &amp; Flannery, B. P. (2007). <em>Numerical Recipes</em> (3rd ed.), ch. 6. Cambridge University Press.</li>
            <li>Virtanen, P. et al. (2020). SciPy 1.0: fundamental algorithms for scientific computing in Python. <em>Nature Methods</em>, 17, 261–272.</li>
          </ol>
        </Sec>
      </article>
    </div>
  )
}

function Sec({ n, title, children, breakBefore }: { n: string; title: string; children: ReactNode; breakBefore?: boolean }) {
  return (
    <section className={`mt-12 ${breakBefore ? 'print-break' : ''}`}>
      <h2 className="mb-3 text-2xl font-semibold">{n && <span className="num mr-3 text-muted">{n}</span>}{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function Figure({ n, caption, children }: { n: number; caption: string; children: ReactNode }) {
  const { L } = useLang()
  return (
    <figure className="print-avoid mt-6 rounded-xl border border-line p-4">
      {children}
      <figcaption className="mt-2 text-xs text-muted"><span className="font-medium text-ink-2">{L('Figure', 'Şəkil')} {n}.</span> {caption}</figcaption>
    </figure>
  )
}

function MomentTable({ rows, caption }: { rows: (readonly [string, Moments])[] | [string, Moments][]; caption: string }) {
  const { L, T } = useLang()
  return (
    <div className="print-avoid mt-4 overflow-x-auto">
      <table className="w-full text-right text-[13px]">
        <caption className="mb-2 caption-top text-left text-xs text-muted">
          {caption}{' '}
          {L('“∞” = the moment diverges; “undefined” = it does not exist even as ∞.',
            '“∞” – moment sonsuzdur (inteqral dağılır); “təyin olunmayıb” – moment heç ∞ kimi də mövcud deyil.')}
        </caption>
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="py-1.5 pr-3 text-left font-medium">{L('Distribution', 'Paylanma')}</th>
            {MOMENT_COLS.map((c) => <th key={c.key} scope="col" className="px-2 py-1.5 font-medium">{T(c.label)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, m]) => (
            <tr key={label} className="border-b border-line/60">
              <th scope="row" className="num py-1.5 pr-3 text-left font-medium">{label}</th>
              {MOMENT_COLS.map((c) => <td key={c.key} className="px-2 py-1.5"><Cell m={m[c.key]} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Cell({ m }: { m: MomentValue }) {
  return <MomentText m={m} digits={4} />
}

function AppRow({ f, tests, ml }: { f: FamilyName; tests: string; ml: string }) {
  const { lang } = useLang()
  return (
    <tr className="border-b border-line/60">
      <td className="py-2 pr-3 font-medium" style={{ color: COLOR[f] }}>{familyName(f, lang)}</td>
      <td className="py-2 pr-3 text-ink-2">{tests}</td>
      <td className="py-2 text-ink-2">{ml}</td>
    </tr>
  )
}

function MRow({ q, m, u }: { q: ReactNode; m: string; u: string }) {
  return (
    <tr className="border-b border-line/60">
      <td className="py-2 pr-3">{q}</td>
      <td className="py-2 pr-3 text-ink-2">{m}</td>
      <td className="py-2 text-ink-2">{u}</td>
    </tr>
  )
}
