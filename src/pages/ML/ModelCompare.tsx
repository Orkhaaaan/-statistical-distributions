import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { motion } from 'framer-motion'
import { cvTTests, makeCvDiffs } from '../../math/ml'
import { studentT } from '../../math/studentt'
import { criticalFor } from '../../math/tests'
import { DistChart, type RegionSpec } from '../../charts/DistChart'
import { MathToggle, Slider, Term, Tex } from '../../components/ui'
import { COLOR, REJECT } from '../../theme'
import { useSize } from '../../lib/hooks'
import { fmt } from '../../lib/format'
import { useLang } from '../../i18n'
import { Demo, EngineerNote, SeedButton, StatTile, Verdict, f3, pStr } from './common'

const K = 10 // 10-fold CV → n_test / n_train = 1/9

export function ModelCompare() {
  const { L } = useLang()
  const color = COLOR.t
  const [seed, setSeed] = useState(6)
  const [repeats, setRepeats] = useState(1)
  const [gain, setGain] = useState(0.2) // in accuracy percentage points
  const diffs = useMemo(() => makeCvDiffs(seed, repeats, K, gain / 100), [seed, repeats, gain])
  const r = useMemo(() => cvTTests(diffs, 1 / K), [diffs])
  const dist = useMemo(() => studentT(r.df), [r.df])
  const crit = criticalFor(dist, 0.05, 'two')
  const lim = Math.min(10, Math.max(5, Math.abs(r.tNaive) + 1, Math.abs(r.tCorr) + 1))
  const regions: RegionSpec[] = [
    { from: -lim, to: crit[0], color: REJECT, opacity: 0.35 },
    { from: crit[1], to: lim, color: REJECT, opacity: 0.35 },
  ]
  const naiveSig = r.pNaive < 0.05
  const corrSig = r.pCorr < 0.05

  return (
    <Demo
      id="cv"
      kicker={L('t · model comparison', 't · modellərin müqayisəsi')}
      color={color}
      title={L('Is model B really better than model A?', 'B modeli A modelindən həqiqətən yaxşıdırmı?')}
      lead={L(
        <>
          We ran 10-fold <Term term="cross-validation">cross-validation</Term> and recorded, for every fold, B’s accuracy minus A’s.
          The average gain is positive. But is it real, or just the luck of the folds? A paired t-test answers that, if you
          use it correctly.
        </>,
        <>
          10 hissəli (10-fold) <Term term="cross-validation">çarpaz yoxlama</Term> apardıq və hər hissə üçün B modelinin
          dəqiqliyindən A modelinin dəqiqliyini çıxdıq. Orta qazanc müsbətdir. Bəs bu qazanc realdır, yoxsa sadəcə hissələrin
          təsadüfən uğurlu düşməsidir? Cüt (paired) t-testi bu suala cavab verir — amma yalnız düzgün istifadə olunarsa.
        </>,
      )}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <Slider label={L('Repeats of 10-fold CV', '10 hissəli çarpaz yoxlamanın təkrar sayı')} value={repeats} min={1} max={10} onChange={setRepeats} color={color} format={(v) => L(`${v} × 10 = ${v * K} scores`, `${v} × 10 = ${v * K} nəticə`)} />
        <Slider label={L('True gain of B (accuracy points)', 'B-nin həqiqi qazancı (dəqiqlik bəndi)')} value={gain} min={0} max={2} step={0.05} onChange={setGain} color={color} format={(v) => L(`${v.toFixed(2)} pts`, `${v.toFixed(2)} bənd`)} />
        <div className="flex items-end"><SeedButton seed={seed} onChange={setSeed} /></div>
      </div>

      <DiffStrip diffs={diffs} color={color} />

      <DistChart
        ariaLabel={L(`t distribution with ${r.df} degrees of freedom, naive and corrected statistics`, `${r.df} sərbəstlik dərəcəli t paylanması, sadəlövh və düzəldilmiş statistikalar`)}
        curves={[{ id: 't', dist, color, width: 2.5, fillOpacity: 0.06 }]}
        xDomain={[-lim, lim]}
        regions={regions}
        vlines={[
          { x: r.tNaive, color: REJECT, label: `${L('naive', 'sadəlövh')} ${fmt(r.tNaive, 2)}` },
          { x: r.tCorr, color: 'var(--ink)', label: `${L('corrected', 'düzəldilmiş')} ${fmt(r.tCorr, 2)}`, dashed: true },
        ]}
        height={250}
        xLabel={`t(${r.df})`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label={L('Mean gain', 'Orta qazanc')} value={`${fmt(r.mean * 100, 3)} ${L('pts', 'bənd')}`} />
        <StatTile label={L('Scores J', 'Nəticələrin sayı J')} value={String(r.J)} sub={`df = ${r.df}`} />
        <StatTile label={L('Naive paired t', 'Sadəlövh cüt t')} value={`t = ${f3(r.tNaive)}`} sub={`p = ${pStr(r.pNaive)}`} color={naiveSig ? REJECT : undefined} />
        <StatTile label={L('Corrected t (Nadeau–Bengio)', 'Düzəldilmiş t (Nado–Benjio)')} value={`t = ${f3(r.tCorr)}`} sub={`p = ${pStr(r.pCorr)}`} color={corrSig ? REJECT : undefined} />
      </div>

      <Verdict
        significant={naiveSig && !corrSig}
        yes={L(
          <>The naive test shouts “B is better” (p = {pStr(r.pNaive)}), but the corrected test says the evidence is not convincing (p = {pStr(r.pCorr)}). The naive test is overconfident. Try more repeats: the naive p-value keeps shrinking even though no new data was collected.</>,
          <>Sadəlövh test “B daha yaxşıdır!” deyə qışqırır (p = {pStr(r.pNaive)}), amma düzəldilmiş test dəlillərin inandırıcı olmadığını deyir (p = {pStr(r.pCorr)}). Sadəlövh test özünə həddindən artıq əmindir. Təkrarların sayını artırın: heç bir yeni məlumat toplanmasa da, sadəlövh p-qiymət kiçilməyə davam edir.</>,
        )}
        no={corrSig
          ? L(
            <>Both tests agree that B is better (corrected p = {pStr(r.pCorr)}). The gain is large enough to survive the honest variance estimate.</>,
            <>Hər iki test B-nin daha yaxşı olduğunu təsdiqləyir (düzəldilmiş p = {pStr(r.pCorr)}). Qazanc dispersiyanın dürüst qiymətləndirilməsindən sonra da qüvvədə qalacaq qədər böyükdür.</>,
          )
          : L(
            <>Neither test finds convincing evidence here. Increase the repeats and watch only the naive p-value drop: repeating CV re-uses the same data, so it should not create new evidence.</>,
            <>Burada heç bir test inandırıcı dəlil tapmır. Təkrarların sayını artırın və yalnız sadəlövh p-qiymətin necə azaldığına baxın: çarpaz yoxlamanı təkrarlamaq eyni məlumatdan yenidən istifadə etməkdir, ona görə yeni dəlil yaratmamalıdır.</>,
          )}
      />

      <div className="text-sm leading-relaxed text-ink-2">
        {L(
          <p>
            <span className="font-medium text-ink">Why is the naive test overconfident?</span> The folds are not{' '}
            <Term term="independent">independent</Term>. Any two training sets share about 8/9 of their data, so the fold scores
            rise and fall together. The usual formula divides the variance by J as if every score were fresh evidence, so it
            underestimates the uncertainty. Nadeau and Bengio (2003) add a correction term for the overlap.
          </p>,
          <p>
            <span className="font-medium text-ink">Sadəlövh test niyə özünə həddindən artıq əmindir?</span> Çünki hissələr bir-birindən{' '}
            <Term term="independent">müstəqil</Term> deyil. İstənilən iki öyrətmə dəsti məlumatlarının təxminən 8/9-nu ortaq
            istifadə edir, ona görə hissələrin nəticələri birlikdə qalxıb-enir. Adi düstur isə dispersiyanı J-yə bölür — sanki
            hər nəticə tamamilə yeni, müstəqil dəlildir. Nəticədə qeyri-müəyyənlik az qiymətləndirilir və p-qiymət süni şəkildə
            kiçilir. Nado və Benjio (2003) bu üst-üstə düşməni nəzərə alan düzəliş həddi əlavə ediblər.
          </p>,
        )}
      </div>

      <MathToggle>
        <Tex block>{L('t_{\\text{naive}}=\\frac{\\bar d}{\\sqrt{s^2/J}}\\qquad\\text{vs.}\\qquad t_{\\text{corr}}=\\frac{\\bar d}{\\sqrt{\\left(\\frac1J+\\frac{n_{\\text{test}}}{n_{\\text{train}}}\\right)s^2}},\\qquad \\text{both compared with } t(J-1)',
          't_{\\text{sadəlövh}}=\\frac{\\bar d}{\\sqrt{s^2/J}}\\qquad\\text{və}\\qquad t_{\\text{düz}}=\\frac{\\bar d}{\\sqrt{\\left(\\frac1J+\\frac{n_{\\text{test}}}{n_{\\text{train}}}\\right)s^2}},\\qquad \\text{hər ikisi } t(J-1)\\text{ ilə müqayisə olunur}')}</Tex>
        {L(
          <p>If the differences have correlation <Tex>{'\\rho'}</Tex>, then <Tex>{'\\operatorname{Var}(\\bar d)=\\sigma^2\\left(\\frac{1-\\rho}{J}+\\rho\\right)'}</Tex>, which does <em>not</em> go to 0 as <Tex>{'J\\to\\infty'}</Tex>. Nadeau and Bengio approximate <Tex>{'\\rho\\approx n_{\\text{test}}/(n_{\\text{test}}+n_{\\text{train}})'}</Tex>; since <Tex>{'E[s^2]=\\sigma^2(1-\\rho)'}</Tex>, the factor <Tex>{'\\tfrac1J+\\tfrac{\\rho}{1-\\rho}=\\tfrac1J+\\tfrac{n_{\\text{test}}}{n_{\\text{train}}}'}</Tex> makes the variance estimate honest. Here 10-fold CV gives <Tex>{'n_{\\text{test}}/n_{\\text{train}}=1/9'}</Tex>. The simulated scores follow exactly this correlation model with <Tex>{'\\rho=1/10'}</Tex>.</p>,
          <p>Əgər fərqlər arasında <Tex>{'\\rho'}</Tex> korrelyasiyası varsa, onda <Tex>{'\\operatorname{Var}(\\bar d)=\\sigma^2\\left(\\frac{1-\\rho}{J}+\\rho\\right)'}</Tex> olur və bu kəmiyyət <Tex>{'J\\to\\infty'}</Tex> olduqda 0-a <em>getmir</em>: təkrarlar nə qədər çox olsa da, qeyri-müəyyənliyin bir hissəsi qalır. Nado və Benjio korrelyasiyanı <Tex>{'\\rho\\approx n_{\\text{test}}/(n_{\\text{test}}+n_{\\text{train}})'}</Tex> kimi qiymətləndirirlər; <Tex>{'E[s^2]=\\sigma^2(1-\\rho)'}</Tex> olduğundan <Tex>{'\\tfrac1J+\\tfrac{\\rho}{1-\\rho}=\\tfrac1J+\\tfrac{n_{\\text{test}}}{n_{\\text{train}}}'}</Tex> vuruğu dispersiyanın qiymətləndirilməsini dürüst edir. 10 hissəli çarpaz yoxlamada <Tex>{'n_{\\text{test}}/n_{\\text{train}}=1/9'}</Tex>. Simulyasiya olunmuş nəticələr məhz bu korrelyasiya modelinə (<Tex>{'\\rho=1/10'}</Tex>) tabedir.</p>,
        )}
        <p className="mt-2">{L('With r × 10-fold CV this is the “corrected repeated k-fold cv test” of Bouckaert and Frank (2004).', 'r dəfə təkrarlanan 10 hissəli çarpaz yoxlama üçün bu, Bukaert və Frankın (2004) “düzəldilmiş təkrarlanan k-hissəli çarpaz yoxlama testi”dir.')}</p>
      </MathToggle>

      <EngineerNote
        production={L(
          'Every model-selection or leaderboard decision (“ship the new ranker?”, “is the new architecture better?”) is a comparison of noisy CV or offline-evaluation scores. Libraries such as scikit-learn’s model-comparison examples and Weka’s experimenter use the corrected resampled t-test for this reason.',
          'Model seçimi və ya reytinq cədvəli ilə bağlı hər qərar (“yeni sıralama modelini istifadəyə verək?”, “yeni arxitektura daha yaxşıdırmı?”) əslində küylü çarpaz yoxlama və ya oflayn qiymətləndirmə nəticələrinin müqayisəsidir. Buna görə scikit-learn-ün model müqayisəsi nümunələri və Weka Experimenter kimi alətlər düzəldilmiş t-testdən istifadə edir.',
        )}
        pitfalls={[
          { title: L('Repeats are not data', 'Təkrar yeni məlumat deyil'), body: L('More CV repeats shrink the naive p-value without adding information. Only more independent data should do that.', 'Çarpaz yoxlamanı daha çox təkrarlamaq heç bir yeni məlumat əlavə etmədən sadəlövh p-qiyməti kiçildir. Bunu yalnız yeni, müstəqil məlumat etməlidir.') },
          { title: L('p-hacking', 'p-hacking'), body: L('Trying many seeds, metrics or folds and reporting the best one guarantees a “significant” result sooner or later.', 'p-hacking nəticəni “əhəmiyyətli” etmək üçün manipulyasiyadır: çoxlu toxum (seed), metrika və ya bölgü sınayıb ən yaxşısını göstərsəniz, gec-tez mütləq “statistik əhəmiyyətli” nəticə alacaqsınız.') },
          { title: L('Effect size', 'Effekt ölçüsü'), body: L('A significant +0.1 point gain may not be worth the extra latency or complexity. Report the mean gain with a confidence interval.', 'Statistik əhəmiyyətli +0,1 bəndlik qazanc əlavə ləngiməyə və mürəkkəbliyə dəyməyə bilər. Orta qazancı etibarlılıq intervalı ilə birlikdə göstərin.') },
          { title: L('Multiple models', 'Çoxlu model'), body: L('Comparing 20 models pairwise is 190 tests. Correct for multiple comparisons or use a dedicated procedure (e.g. Friedman + Nemenyi).', '20 modeli cüt-cüt müqayisə etmək 190 test deməkdir. Çoxsaylı müqayisələr üçün düzəliş edin və ya xüsusi prosedurdan istifadə edin (məsələn, Fridman + Nemenyi).') },
        ]}
      />
    </Demo>
  )
}

/** The individual fold differences as dots on a line, with their mean. */
function DiffStrip({ diffs, color }: { diffs: number[]; color: string }) {
  const { L } = useLang()
  const [ref, { width }] = useSize<HTMLDivElement>()
  const w = Math.max(width, 280)
  const ext = Math.max(0.01, ...diffs.map((d) => Math.abs(d))) * 100
  const x = d3.scaleLinear().domain([-ext, ext]).range([16, w - 16])
  const m = d3.mean(diffs)! * 100
  return (
    <div ref={ref}>
      <p className="mb-1 text-xs text-muted">{L('Each dot: one fold’s accuracy of B minus A (points). The line marks the average.', 'Hər nöqtə: bir hissədə B-nin dəqiqliyi minus A-nın dəqiqliyi (bəndlə). Xətt ortalamanı göstərir.')}</p>
      <svg width={w} height={56} role="img" aria-label={L(`${diffs.length} fold differences, mean ${fmt(m, 3)} points`, `${diffs.length} hissə fərqi, orta ${fmt(m, 3)} bənd`)}>
        <line x1={x(0)} x2={x(0)} y1={6} y2={40} stroke="var(--line)" />
        <text x={x(0)} y={52} textAnchor="middle" fontSize={10} fill="var(--muted)" className="num">0</text>
        {diffs.map((d, i) => (
          <motion.circle key={i} initial={false} animate={{ cx: x(d * 100) }} transition={{ duration: 0.4 }} cy={14 + (i % 5) * 6} r={3.5} fill={color} opacity={0.7} />
        ))}
        <motion.line initial={false} animate={{ x1: x(m), x2: x(m) }} transition={{ duration: 0.4 }} y1={4} y2={44} stroke="var(--ink)" strokeWidth={2} />
        <text x={w - 16} y={52} textAnchor="end" fontSize={10} fill="var(--muted)" className="num">{fmt(ext, 2)} {L('pts', 'bənd')}</text>
        <text x={16} y={52} fontSize={10} fill="var(--muted)" className="num">−{fmt(ext, 2)}</text>
      </svg>
    </div>
  )
}
