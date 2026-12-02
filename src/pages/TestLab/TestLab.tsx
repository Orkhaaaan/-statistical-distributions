import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { DistChart, type RegionSpec, type VLineSpec } from '../../charts/DistChart'
import { Button, Card, MathToggle, PageHeader, Segmented, Swatch, Term, Tex } from '../../components/ui'
import { COLOR, REJECT } from '../../theme'
import { fmt, fmtP, fmtShort } from '../../lib/format'
import { mulberry32 } from '../../math/rng'
import type { Tail } from '../../math/tests'
import type { FamilyName } from '../../math/types'
import {
  buildAnova, buildFVar, buildGOF, buildIndep, buildPaired, buildT1, buildVarCI, buildWelch, type Built, type TestKind,
} from './build'
import { parseGroups, parseNumbers, parseTable, validateTable, type Parsed } from './parse'
import { useLang } from '../../i18n'

// ---------------------------------------------------------------- catalogue + example stories
type BiText = { en: string; az: string }
const TESTS: { id: TestKind; family: FamilyName; name: BiText; blurb: BiText }[] = [
  { id: 'gof', family: 'chisq', name: { en: 'Goodness of fit', az: 'Uyğunluq meyarı' }, blurb: { en: 'Is this die fair?', az: 'Bu zər ədalətlidirmi?' } },
  { id: 'indep', family: 'chisq', name: { en: 'Independence', az: 'Müstəqillik meyarı' }, blurb: { en: 'Coffee order vs time of day', az: 'Qəhvə seçimi və günün vaxtı' } },
  { id: 'varci', family: 'chisq', name: { en: 'Variance CI', az: 'Dispersiya üçün interval' }, blurb: { en: 'Bolt diameters vs spec', az: 'Bolt diametrləri və standart' } },
  { id: 't1', family: 't', name: { en: 'One-sample t', az: 'Birseçməli t-test' }, blurb: { en: 'Coffee wait time vs claim', az: 'Qəhvə gözləmə vaxtı və iddia' } },
  { id: 'welch', family: 't', name: { en: 'Welch two-sample t', az: 'Uelç ikiseçməli t-test' }, blurb: { en: 'Two branches, two waits', az: 'İki filial, iki gözləmə vaxtı' } },
  { id: 'paired', family: 't', name: { en: 'Paired t', az: 'Cüt (asılı) seçmələr t-testi' }, blurb: { en: 'Exam scores before / after', az: 'İmtahan balları: əvvəl / sonra' } },
  { id: 'fvar', family: 'f', name: { en: 'F-test for variances', az: 'Dispersiyalar üçün F-test' }, blurb: { en: 'Which filler is steadier?', az: 'Hansı doldurucu daha sabitdir?' } },
  { id: 'anova', family: 'f', name: { en: 'One-way ANOVA', az: 'Birfaktorlu ANOVA' }, blurb: { en: 'Three fertilizers', az: 'Üç gübrə növü' } },
]

const EX = {
  die: [18, 22, 15, 25, 31, 9],
  table: [[30, 14, 6], [18, 22, 10], [7, 12, 21]],
  rows: { en: ['Morning', 'Afternoon', 'Evening'], az: ['Səhər', 'Günorta', 'Axşam'] },
  cols: { en: ['Espresso', 'Latte', 'Tea'], az: ['Espresso', 'Latte', 'Çay'] },
  bolts: '10.02, 9.98, 10.03, 9.97, 10.01, 10.04, 9.99, 9.96, 10.02, 10.00, 10.05, 9.98, 10.01, 9.97, 10.03, 9.99',
  wait: '4.8 3.9 5.6 4.2 6.1 4.9 3.7 5.3 4.6 5.8 4.4 5.1 3.8 5.5 4.7',
  branchA: '4.8, 3.9, 5.6, 4.2, 6.1, 4.9, 3.7, 5.3, 4.6, 5.8, 4.4, 5.1, 3.8, 5.5',
  branchB: '3.1, 4.4, 2.6, 5.9, 3.3, 2.2, 4.8, 3.6, 2.9, 6.4, 3.0, 4.1, 2.4, 3.8, 5.2, 2.7, 3.5, 4.0',
  before: '62 71 58 80 66 74 55 69 77 63 70 59',
  after: '66 74 57 85 71 75 61 72 80 64 76 63',
  fillA: '500.2, 499.8, 500.5, 499.6, 500.1, 500.4, 499.9, 500.3, 499.7, 500.0, 500.6, 499.5',
  fillB: '501.1, 498.7, 500.9, 499.2, 502.0, 498.4, 500.6, 499.0, 501.5, 498.9, 500.2, 501.8',
  anova: {
    en: 'Fertilizer A: 20.1, 22.3, 19.8, 21.5, 23.0, 20.7, 21.9\nFertilizer B: 23.4, 24.8, 22.9, 25.1, 23.7, 24.2, 26.0\nNo fertilizer: 21.0, 20.4, 22.6, 21.8, 19.9, 22.1, 20.8',
    az: 'Gübrə A: 20.1, 22.3, 19.8, 21.5, 23.0, 20.7, 21.9\nGübrə B: 23.4, 24.8, 22.9, 25.1, 23.7, 24.2, 26.0\nGübrəsiz: 21.0, 20.4, 22.6, 21.8, 19.9, 22.1, 20.8',
  },
}

const STEPS: BiText[] = [
  { en: 'Question', az: 'Sual' },
  { en: 'Statistic', az: 'Statistika' },
  { en: 'Distribution', az: 'Paylanma' },
  { en: 'Rejection region', az: 'Kritik oblast' },
  { en: 'Verdict', az: 'Nəticə' },
]
const SIZE_WORD: Record<string, BiText> = {
  negligible: { en: 'negligible effect', az: 'cüzi effekt' },
  small: { en: 'small effect', az: 'kiçik effekt' },
  medium: { en: 'medium effect', az: 'orta effekt' },
  large: { en: 'large effect', az: 'böyük effekt' },
}
const TAILED: TestKind[] = ['varci', 't1', 'welch', 'paired', 'fvar']

export default function TestLab() {
  const { L, T, lang } = useLang()
  const [kind, setKind] = useState<TestKind>('gof')
  const [alpha, setAlpha] = useState(0.05)
  const [tail, setTail] = useState<Tail>('two')
  const [step, setStep] = useState(0)

  // ---- per-test inputs
  const [die, setDie] = useState<number[]>(EX.die)
  const [table, setTable] = useState<number[][]>(EX.table)
  // null = still the built-in example, so it follows the UI language until the user edits it
  const [rowNamesRaw, setRowNames] = useState<string[] | null>(null)
  const [colNamesRaw, setColNames] = useState<string[] | null>(null)
  const rowNames = rowNamesRaw ?? EX.rows[lang]
  const colNames = colNamesRaw ?? EX.cols[lang]
  const [bolts, setBolts] = useState(EX.bolts)
  const [sigma0, setSigma0] = useState('0.0004')
  const [wait, setWait] = useState(EX.wait)
  const [mu0, setMu0] = useState('4')
  const [brA, setBrA] = useState(EX.branchA)
  const [brB, setBrB] = useState(EX.branchB)
  const [before, setBefore] = useState(EX.before)
  const [after, setAfter] = useState(EX.after)
  const [fillA, setFillA] = useState(EX.fillA)
  const [fillB, setFillB] = useState(EX.fillB)
  const [anovaRaw, setAnova] = useState<string | null>(null)
  const anova = anovaRaw ?? EX.anova[lang]
  const [anovaLayout, setAnovaLayout] = useState<'lines' | 'columns'>('lines')

  const choose = (k: TestKind) => {
    setKind(k)
    setStep(0)
    setTail(k === 'fvar' ? 'two' : 'two')
  }

  const built: Parsed<Built> = useMemo(() => {
    const t: Tail = TAILED.includes(kind) ? tail : 'right'
    try {
      switch (kind) {
        case 'gof': {
          if (die.some((v) => !Number.isInteger(v) || v < 0)) return { ok: false, error: L('Counts must be whole numbers ≥ 0.', 'Saylar 0-dan böyük və ya bərabər tam ədədlər olmalıdır.') }
          if (die.reduce((s, v) => s + v, 0) < 6) return { ok: false, error: L('Roll the die at least 6 times.', 'Zəri ən azı 6 dəfə atın.') }
          return { ok: true, value: buildGOF(die, alpha, lang) }
        }
        case 'indep': {
          const v = validateTable(table, lang)
          if (!v.ok) return v
          return { ok: true, value: buildIndep(table, rowNames, colNames, alpha, lang) }
        }
        case 'varci': {
          const x = parseNumbers(bolts, { en: 'the measurements', az: 'ölçmələr' }, 3, lang)
          if (!x.ok) return x
          const s0 = Number(sigma0)
          if (!(s0 > 0)) return { ok: false, error: L('The spec variance σ₀² must be a positive number.', 'Standart dispersiya σ₀² müsbət ədəd olmalıdır.') }
          return { ok: true, value: buildVarCI(x.value, s0, alpha, t, lang) }
        }
        case 't1': {
          const x = parseNumbers(wait, { en: 'the sample', az: 'seçmə' }, 2, lang)
          if (!x.ok) return x
          const m = Number(mu0)
          if (mu0.trim() === '' || !Number.isFinite(m)) return { ok: false, error: L('The claimed mean μ₀ must be a number.', 'İddia olunan orta qiymət μ₀ ədəd olmalıdır.') }
          return { ok: true, value: buildT1(x.value, m, alpha, t, lang) }
        }
        case 'welch': {
          const a = parseNumbers(brA, { en: 'group 1', az: '1-ci qrup' }, 2, lang); if (!a.ok) return a
          const b = parseNumbers(brB, { en: 'group 2', az: '2-ci qrup' }, 2, lang); if (!b.ok) return b
          return { ok: true, value: buildWelch(a.value, b.value, L<[string, string]>(['Branch A', 'Branch B'], ['A filialı', 'B filialı']), alpha, t, lang) }
        }
        case 'paired': {
          const b = parseNumbers(before, { en: '“before”', az: '“əvvəl” siyahısı' }, 2, lang); if (!b.ok) return b
          const a = parseNumbers(after, { en: '“after”', az: '“sonra” siyahısı' }, 2, lang); if (!a.ok) return a
          if (a.value.length !== b.value.length) return { ok: false, error: L(
            `Paired data need the same number of values in both lists (before has ${b.value.length}, after has ${a.value.length}).`,
            `Cüt məlumatlarda hər iki siyahıda eyni sayda qiymət olmalıdır, çünki hər qiymət eyni tələbəyə aiddir (“əvvəl”də ${b.value.length}, “sonra”da ${a.value.length} qiymət var).`,
          ) }
          return { ok: true, value: buildPaired(a.value, b.value, alpha, t, lang) }
        }
        case 'fvar': {
          const a = parseNumbers(fillA, { en: 'machine A', az: 'A dəzgahı' }, 2, lang); if (!a.ok) return a
          const b = parseNumbers(fillB, { en: 'machine B', az: 'B dəzgahı' }, 2, lang); if (!b.ok) return b
          return { ok: true, value: buildFVar(a.value, b.value, L<[string, string]>(['Machine A', 'Machine B'], ['A dəzgahı', 'B dəzgahı']), alpha, t, lang) }
        }
        case 'anova': {
          const g = parseGroups(anova, anovaLayout, lang)
          if (!g.ok) return g
          return { ok: true, value: buildAnova(g.value.groups, g.value.names, alpha, lang) }
        }
      }
    } catch (e) {
      return { ok: false, error: L(`Could not run the test: ${(e as Error).message}`, `Testi icra etmək mümkün olmadı: ${(e as Error).message}`) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, kind, alpha, tail, die, table, rowNames, colNames, bolts, sigma0, wait, mu0, brA, brB, before, after, fillA, fillB, anova, anovaLayout])

  const meta = TESTS.find((t) => t.id === kind)!
  const color = COLOR[meta.family]

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader
        kicker={L('Test Lab', 'Test laboratoriyası')}
        title={L('Hypothesis testing in five steps.', 'Statistik fərziyyənin yoxlanması beş addımda.')}
        lead={L(
          <>Every test, whatever its name, tells the same story: ask a question, squeeze the data into one <Term term="test statistic">number</Term>, ask what that number would look like if nothing were going on, and see whether yours is too surprising.</>,
          <>Adı nə olursa olsun, hər test eyni hekayəni danışır: sual veririk, bütün məlumatları bir <Term term="test statistic">ədədə</Term> (test statistikasına) sıxırıq, “heç bir effekt olmasaydı, bu ədəd necə olardı?” deyə soruşuruq və bizim ədədin həddən artıq təəccüblü olub-olmadığına baxırıq. Aşağıda testi seçin, məlumatları dəyişin və beş addımı bir-bir keçin.</>,
        )}
      />

      {/* ---- picker */}
      <div role="radiogroup" aria-label={L('Choose a test', 'Test seçin')} className="mb-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {TESTS.map((t) => {
          const active = t.id === kind
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(t.id)}
              className={`rounded-xl border px-4 py-3 text-left transition-colors ${active ? 'bg-surface shadow-sm' : 'border-line hover:bg-surface'}`}
              style={active ? { borderColor: COLOR[t.family], boxShadow: `inset 3px 0 0 ${COLOR[t.family]}` } : undefined}
            >
              <span className="flex items-center gap-2 text-sm font-medium text-ink"><Swatch color={COLOR[t.family]} />{T(t.name)}</span>
              <span className="mt-0.5 block text-xs text-muted">{T(t.blurb)}</span>
            </button>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* ---- data */}
        <div className="min-w-0 space-y-6">
          <Card title={L('Your data', 'Sizin məlumatlar')} accent={color}>
            {kind === 'gof' && <DieInput counts={die} onChange={setDie} />}
            {kind === 'indep' && (
              <TableInput table={table} rowNames={rowNames} colNames={colNames} onChange={(t, r, c) => { setTable(t); setRowNames(r); setColNames(c) }} />
            )}
            {kind === 'varci' && (
              <>
                <NumbersArea label={L('Bolt diameters (mm)', 'Boltların diametrləri (mm)')} value={bolts} onChange={setBolts} />
                <TextField label={L('Spec variance σ₀² (mm²)', 'Standart dispersiya σ₀² (mm²)')} value={sigma0} onChange={setSigma0} hint={L('The factory promises σ = 0.02 mm, i.e. σ² = 0.0004.', 'Zavod σ = 0.02 mm, yəni σ² = 0.0004 vəd edir. Biz yoxlayırıq: real səpələnmə bu vəddən fərqlənirmi?')} />
              </>
            )}
            {kind === 't1' && (
              <>
                <NumbersArea label={L('Wait times at the coffee shop (minutes)', 'Kafedə gözləmə vaxtları (dəqiqə)')} value={wait} onChange={setWait} />
                <TextField label={L('Claimed average μ₀ (minutes)', 'İddia olunan orta qiymət μ₀ (dəqiqə)')} value={mu0} onChange={setMu0} hint={L('The sign on the door says: “Your coffee in 4 minutes, on average.”', 'Qapıdakı yazı deyir: “Qəhvəniz orta hesabla 4 dəqiqəyə hazırdır.”')} />
              </>
            )}
            {kind === 'welch' && (
              <>
                <NumbersArea label={L('Branch A wait times (minutes)', 'A filialında gözləmə vaxtları (dəqiqə)')} value={brA} onChange={setBrA} />
                <NumbersArea label={L('Branch B wait times (minutes)', 'B filialında gözləmə vaxtları (dəqiqə)')} value={brB} onChange={setBrB} />
              </>
            )}
            {kind === 'paired' && (
              <>
                <NumbersArea label={L('Exam score before the revision course', 'Təkrar kursundan əvvəl imtahan balı')} value={before} onChange={setBefore} />
                <NumbersArea label={L('Same students, after (same order)', 'Həmin tələbələr, kursdan sonra (eyni ardıcıllıqla)')} value={after} onChange={setAfter} />
              </>
            )}
            {kind === 'fvar' && (
              <>
                <NumbersArea label={L('Machine A fills (ml)', 'A dəzgahının doldurduğu həcm (ml)')} value={fillA} onChange={setFillA} />
                <NumbersArea label={L('Machine B fills (ml)', 'B dəzgahının doldurduğu həcm (ml)')} value={fillB} onChange={setFillB} />
              </>
            )}
            {kind === 'anova' && (
              <>
                <div className="mb-2"><Segmented<'lines' | 'columns'> label={L('Data layout', 'Məlumatların düzülüşü')} value={anovaLayout} onChange={setAnovaLayout} options={[{ value: 'lines', label: L('Group per line', 'Hər sətirdə bir qrup') }, { value: 'columns', label: L('Group per column', 'Hər sütunda bir qrup') }]} /></div>
                <NumbersArea
                  label={L('Plant growth (cm)', 'Bitkilərin boyu (sm)')}
                  value={anova}
                  onChange={setAnova}
                  rows={6}
                  hint={anovaLayout === 'lines' ? L('One group per line, optionally “Name: 1, 2, 3”.', 'Hər sətirdə bir qrup; istəsəniz əvvəlinə ad yazın: “Ad: 1, 2, 3”.') : L('CSV columns, optional header row with group names.', 'CSV sütunları; birinci sətirdə qrup adları ola bilər.')}
                />
              </>
            )}
          </Card>

          <Card title={L('Settings', 'Parametrlər')}>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-sm text-ink-2">{L('Significance level', 'Əhəmiyyətlilik səviyyəsi')} <Term term="alpha">α</Term></p>
                <Segmented<string> label={L('Significance level', 'Əhəmiyyətlilik səviyyəsi')} value={String(alpha)} onChange={(v) => setAlpha(Number(v))}
                  options={[0.1, 0.05, 0.01].map((a) => ({ value: String(a), label: <span className="num">{a}</span> }))} />
              </div>
              {TAILED.includes(kind) && (
                <div>
                  <p className="mb-1 text-sm text-ink-2">{L('Alternative hypothesis', 'Alternativ fərziyyə H₁')}</p>
                  <Segmented<Tail> label={L('Tail', 'Quyruq')} value={tail} onChange={setTail}
                    options={[{ value: 'left', label: kind === 'fvar' || kind === 'varci' ? L('Smaller', 'Kiçikdir') : L('Less', 'Kiçikdir') }, { value: 'two', label: L('Two-sided', 'İkitərəfli') }, { value: 'right', label: kind === 'fvar' || kind === 'varci' ? L('Larger', 'Böyükdür') : L('Greater', 'Böyükdür') }]} />
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* ---- stepper */}
        <div className="min-w-0">
          {built.ok ? (
            <Stepper built={built.value} step={step} setStep={setStep} color={color} />
          ) : (
            <Card>
              <p role="alert" className="text-sm text-reject">{built.error}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- the 5-step stepper
function Stepper({ built: b, step, setStep, color }: { built: Built; step: number; setStep: (n: number | ((s: number) => number)) => void; color: string }) {
  const { L, T } = useLang()
  const [playing, setPlaying] = useState(false)
  const reduce = useReducedMotion()
  const last = STEPS.length - 1
  const playingRef = useRef(playing)
  playingRef.current = playing

  useEffect(() => {
    if (!playing) return
    if (step >= last) { setPlaying(false); return }
    const id = window.setTimeout(() => setStep((s) => Math.min(last, s + 1)), reduce ? 900 : 2200)
    return () => window.clearTimeout(id)
  }, [playing, step, last, setStep, reduce])

  // ← / → step through, unless the user is typing in a field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"], [role="radiogroup"]')) return
      if (e.key === 'ArrowRight') { setPlaying(false); setStep((s) => Math.min(last, s + 1)) }
      if (e.key === 'ArrowLeft') { setPlaying(false); setStep((s) => Math.max(0, s - 1)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last, setStep])

  const r = b.res

  return (
    <Card>
      {/* progress */}
      <ol className="mb-6 grid grid-cols-5 gap-2" aria-label={L('Steps', 'Addımlar')}>
        {STEPS.map((s, i) => (
          <li key={s.en}>
            <button
              type="button"
              onClick={() => { setPlaying(false); setStep(i) }}
              aria-current={i === step ? 'step' : undefined}
              className="w-full text-left"
            >
              <span className="block h-1 rounded-full transition-colors" style={{ background: i <= step ? color : 'var(--line)' }} />
              <span className={`mt-2 block text-[11px] font-medium uppercase tracking-wider ${i === step ? 'text-ink' : 'text-muted'}`}>
                <span className="num">{i + 1}</span> <span className="hidden sm:inline">{T(s)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <h2 className="mb-1 text-2xl font-semibold text-ink">{T(STEPS[step])}</h2>
      <p className="mb-5 text-sm text-muted">{b.title}</p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div aria-live="polite" className="min-h-[220px]">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.25 }}>
              {step === 0 && <StepQuestion b={b} />}
              {step === 1 && <StepStatistic b={b} color={color} />}
              {step === 2 && <StepDistribution b={b} color={color} />}
              {step === 3 && <StepRegion b={b} />}
              {step === 4 && <StepVerdict b={b} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <div>
          {step >= 2 ? (
            <TestChart b={b} step={step} color={color} />
          ) : (
            <div className="rounded-xl bg-surface-2 p-4">
              <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">{L('Data at a glance', 'Məlumatlara qısa baxış')}</p>
              <dl className="space-y-1.5">
                {b.summary.map((s) => (
                  <div key={s.label} className="flex justify-between gap-3 text-sm">
                    <dt className="text-ink-2">{s.label}</dt>
                    <dd className="num text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
              {step === 1 && (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">{L('Test statistic', 'Test statistikası')}</p>
                  <motion.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="num mt-1 text-3xl" style={{ color }}>
                    {r.symbol} = {fmt(r.statistic, 3)}
                  </motion.p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)) }} disabled={step === 0}>{L('Back', 'Geri')}</Button>
        <Button onClick={() => { setPlaying(false); setStep((s) => Math.min(last, s + 1)) }} disabled={step === last}>{L('Next', 'Növbəti')}</Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (playing) { setPlaying(false); return }
            if (step >= last) setStep(0)
            setPlaying(true)
          }}
        >
          {playing ? L('Pause', 'Dayandır') : L('Play all', 'Hamısını oynat')}
        </Button>
        <span className="ml-auto text-xs text-muted">{L('Tip: use the ← → keys', 'İpucu: addımlar arasında ← → düymələri ilə keçin')}</span>
      </div>
    </Card>
  )
}

function StepQuestion({ b }: { b: Built }) {
  const { L } = useLang()
  return (
    <div className="space-y-4">
      <p className="text-lg leading-relaxed text-ink">{b.question}</p>
      <div className="space-y-2 text-sm">
        <p><span className="font-medium text-ink"><Term term="null hypothesis">{L('Boring story (H₀)', 'Sıfır fərziyyə H₀ (“darıxdırıcı” hekayə)')}</Term>:</span> <span className="text-ink-2">{b.h0}</span></p>
        <p><span className="font-medium text-ink">{L('Interesting story (H₁)', 'Alternativ fərziyyə H₁ (“maraqlı” hekayə)')}:</span> <span className="text-ink-2">{b.h1}</span></p>
      </div>
      <p className="text-sm text-muted">{L('We assume the boring story is true and look for evidence strong enough to give it up.', 'Məhkəmədəki “təqsirsizlik prezumpsiyası” kimi: əvvəlcə sıfır fərziyyənin doğru olduğunu qəbul edirik və yalnız məlumatlar ona qarşı kifayət qədər güclü sübut verərsə, ondan imtina edirik.')}</p>
      <MathToggle>
        <Tex block>{b.h0Tex}</Tex>
        <Tex block>{b.h1Tex}</Tex>
      </MathToggle>
    </div>
  )
}

function StepStatistic({ b, color }: { b: Built; color: string }) {
  const { L } = useLang()
  return (
    <div className="space-y-4">
      <p className="leading-relaxed text-ink-2">{b.statWords}</p>
      <p className="text-sm text-ink">
        {L('Result', 'Nəticə')}: <span className="num text-lg" style={{ color }}>{b.res.symbol} = {fmt(b.res.statistic, 4)}</span>
      </p>
      <MathToggle label={L('Show the computation', 'Hesablamanı göstər')}>
        <Tex block>{b.statTex}</Tex>
      </MathToggle>
    </div>
  )
}

function StepDistribution({ b, color }: { b: Built; color: string }) {
  const { L } = useLang()
  return (
    <div className="space-y-4">
      <p className="leading-relaxed text-ink-2">{b.distWords}</p>
      <p className="text-sm text-ink">
        {L('Reference curve', 'İstinad əyrisi')}: <span className="num font-medium" style={{ color }}>{b.distLabel}</span>
      </p>
      <p className="text-sm text-muted">{L('This curve shows every value the statistic could take if H₀ were true, and how often. Taller means more common.', 'Bu əyri göstərir ki, H₀ doğru olsaydı, statistika hansı qiymətləri ala bilərdi və onlara nə qədər tez-tez rast gəlinərdi. Əyri harada hündürdürsə, o qiymətlər daha adidir; quyruqlardakı qiymətlər isə nadir və “təəccüblüdür”.')}</p>
    </div>
  )
}

function StepRegion({ b }: { b: Built }) {
  const { L } = useLang()
  const r = b.res
  const pct = `${+(r.alpha * 100).toFixed(2)}%`
  const where = L(
    r.tail === 'two' ? `beyond ${fmt(r.critical[0], 3)} or ${fmt(r.critical[1], 3)}` : r.tail === 'right' ? `above ${fmt(r.critical[0], 3)}` : `below ${fmt(r.critical[0], 3)}`,
    r.tail === 'two' ? `${fmt(r.critical[0], 3)}-dən kiçik və ya ${fmt(r.critical[1], 3)}-dən böyük` : r.tail === 'right' ? `${fmt(r.critical[0], 3)}-dən böyük` : `${fmt(r.critical[0], 3)}-dən kiçik`,
  )
  return (
    <div className="space-y-4">
      <p className="leading-relaxed text-ink-2">
        {L(
          <>The red <Term term="rejection region">rejection region</Term> holds the most extreme {pct} of the curve{r.tail === 'two' ? ', split between both tails' : ''}: values {where}. Landing there would be “too surprising” under H₀.</>,
          <>Qırmızı <Term term="rejection region">kritik oblast</Term> əyrinin ən ekstremal {pct} hissəsini tutur{r.tail === 'two' ? ' (bu sahə iki quyruq arasında bərabər bölünüb)' : ''}: bunlar {where} qiymətlərdir. Statistika bura düşərsə, H₀ doğru olduğu halda bu “həddən artıq təəccüblü” nəticə sayılır və biz H₀-ı rədd edirik. Sahənin α-ya bərabər olması o deməkdir ki, H₀ əslində doğru olsa belə, onu səhvən rədd etmək ehtimalımız α-dır (I növ xəta).</>,
        )}
      </p>
      <p className="text-ink">
        {L('Our statistic', 'Bizim statistika')} <span className="num">{r.symbol} = {fmt(r.statistic, 3)}</span>{' '}
        {r.reject ? <b style={{ color: REJECT }}>{L('lands inside the red region.', 'qırmızı oblastın içinə düşür.')}</b> : <b className="text-good">{L('lands outside the red region.', 'qırmızı oblastdan kənarda qalır.')}</b>}
      </p>
      <p className="text-sm text-ink-2">
        {L(
          <>The <Term term="p-value">p-value</Term> is the area at least as extreme as our statistic: <span className="num">{fmtP(r.pValue)}</span>.</>,
          <><Term term="p-value">p-qiymət</Term> əyrinin altında bizim statistika qədər və ya ondan da ekstremal olan sahədir: <span className="num">{fmtP(r.pValue)}</span>. Əgər p &lt; α olarsa, statistika mütləq qırmızı oblasta düşür, yəni bu iki qayda həmişə eyni qərarı verir.</>,
        )}
      </p>
      <MathToggle>
        <p>
          <Term term="critical value">{L('Critical value(s)', 'Kritik qiymət(lər)')}</Term>: <span className="num">{r.critical.map((c) => fmt(c, 4)).join(', ')}</span>
        </p>
        {r.tail === 'right' && <Tex block>{`p = P(${r.symbol} \\ge ${fmtShort(r.statistic, 4)} \\mid H_0) = ${fmtP(r.pValue)}`}</Tex>}
        {r.tail === 'left' && <Tex block>{`p = P(${r.symbol} \\le ${fmtShort(r.statistic, 4)} \\mid H_0) = ${fmtP(r.pValue)}`}</Tex>}
        {r.tail === 'two' && <Tex block>{`p = 2\\min\\{F(x_{obs}),\\,1-F(x_{obs})\\} = ${fmtP(r.pValue)}`}</Tex>}
      </MathToggle>
    </div>
  )
}

function StepVerdict({ b }: { b: Built }) {
  const { L, T } = useLang()
  const r = b.res
  const e = b.effect
  return (
    <div className="space-y-4">
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-display text-2xl font-semibold"
        style={{ color: r.reject ? REJECT : 'var(--c-good)' }}
      >
        {r.reject ? L('Reject H₀', 'H₀ rədd edilir') : L('Do not reject H₀', 'H₀ rədd edilmir')}
      </motion.p>
      <p className="leading-relaxed text-ink">{r.reject ? b.verdictReject : b.verdictKeep}</p>
      <div className="grid grid-cols-2 gap-3">
        <Stat label={L('p-value', 'p-qiymət')} value={fmtP(r.pValue)} sub={L(`vs α = ${r.alpha}`, `α = ${r.alpha} ilə müqayisə`)} />
        {e && <Stat label={e.label} value={fmt(e.value, 3)} sub={SIZE_WORD[e.size] ? T(SIZE_WORD[e.size]) : `${e.size} effect`} />}
      </div>
      {e && <p className="text-xs text-muted"><Term term="effect size">{L('Effect size', 'Effekt ölçüsü')}</Term>: {e.note}</p>}
      {b.extra}
      <p className="rounded-xl border border-line p-3 text-xs leading-relaxed text-ink-2">
        <b className="text-ink">{L('Keep in mind.', 'Yadda saxlayın.')}</b>{' '}
        {r.reject
          ? L('Statistically significant does not mean important. With enough data, even a tiny, useless difference becomes “significant”, so always look at the effect size.',
            '“Statistik əhəmiyyətli” olmaq “vacib” olmaq demək deyil. Məlumat kifayət qədər çox olduqda, hətta çox kiçik, praktik faydası olmayan fərq də “əhəmiyyətli” çıxır. Ona görə həmişə effekt ölçüsünə də baxın.')
          : L('Not rejecting H₀ does not prove it true. The sample may simply be too small to see a real but modest effect.',
            'H₀-ın rədd edilməməsi onun doğru olduğunu sübut etmir. Sadəcə seçmə real, amma kiçik effekti görmək üçün çox kiçik ola bilər (“sübutun olmaması olmamağın sübutu deyil”).')}{' '}
        {L('And a p-value is not the probability that H₀ is true.', 'Həm də p-qiymət H₀-ın doğru olma ehtimalı deyil: o, H₀ doğru olduğu halda bu qədər ekstremal məlumat alınma ehtimalıdır.')}
      </p>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="num mt-0.5 text-[15px] text-ink">{value}</div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- chart for steps 3-5
function TestChart({ b, step, color }: { b: Built; step: number; color: string }) {
  const { L } = useLang()
  const r = b.res
  const dist = r.dist
  let domain: [number, number]
  if (b.family === 't') {
    const m = Math.min(12, Math.max(4.5, Math.abs(r.statistic) * 1.15, Math.abs(r.critical[r.critical.length - 1]) * 1.3))
    domain = [-m, m]
  } else {
    const hiCrit = Math.max(...r.critical)
    const hi = Math.max(dist.plotRange()[1], hiCrit * 1.25)
    domain = [0, Math.min(Math.max(hi, r.statistic * 1.12), Math.max(hi, hiCrit * 2.5))]
  }
  const regions: RegionSpec[] = []
  const vlines: VLineSpec[] = []
  if (step >= 3) {
    if (r.tail === 'right') regions.push({ from: r.critical[0], to: domain[1], color: REJECT, opacity: 0.45 })
    if (r.tail === 'left') regions.push({ from: domain[0], to: r.critical[0], color: REJECT, opacity: 0.45 })
    if (r.tail === 'two') {
      regions.push({ from: domain[0], to: r.critical[0], color: REJECT, opacity: 0.45 })
      regions.push({ from: r.critical[1], to: domain[1], color: REJECT, opacity: 0.45 })
    }
    r.critical.forEach((c) => vlines.push({ x: c, color: REJECT, dashed: true, label: fmtShort(c, 3) }))
    const off = r.statistic > domain[1] || r.statistic < domain[0]
    const sx = Math.min(Math.max(r.statistic, domain[0]), domain[1])
    vlines.push({ x: sx, color: 'var(--ink)', label: `${off ? (r.statistic > domain[1] ? '→ ' : '← ') : ''}${r.symbol} = ${fmtShort(r.statistic, 3)}` })
  }
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <div className="mb-1 flex items-center justify-between text-xs text-muted">
        <span className="num" style={{ color }}>{b.distLabel}</span>
        {step >= 3 && <span className="inline-flex items-center gap-1.5"><Swatch color={REJECT} /> {L('rejection region, area α', 'kritik oblast, sahəsi α')} = {r.alpha}</span>}
      </div>
      <DistChart ariaLabel={L(`Reference distribution ${b.distLabel}`, `İstinad paylanması ${b.distLabel}`)} curves={[{ id: 'main', dist, color, width: 2.5, fillOpacity: step === 2 ? 0.1 : 0 }]} xDomain={domain} regions={regions} vlines={vlines} height={280} />
    </motion.div>
  )
}

// ---------------------------------------------------------------- inputs
function NumbersArea({ label, value, onChange, rows = 3, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const { L } = useLang()
  const id = useMemo(() => `ta-${label.replace(/\W+/g, '-')}`, [label])
  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink-2">{label}</label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        spellCheck={false}
        className="num w-full resize-y rounded-lg border border-line bg-surface-2 p-2 text-[13px] text-ink"
      />
      <p className="text-xs text-muted">{hint ?? L('Paste numbers separated by commas, spaces, semicolons or new lines.', 'Ədədləri vergül, boşluq, nöqtəli vergül və ya yeni sətirlə ayıraraq yazın (Excel/CSV-dən kopyalamaq da olar). Onluq kəsr üçün nöqtə işlədin: 4.2')}</p>
    </div>
  )
}

function TextField({ label, value, onChange, hint }: { label: ReactNode; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm font-medium text-ink-2">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" className="num w-full rounded-lg border border-line bg-surface-2 px-2 py-1.5 text-sm text-ink" />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  )
}

function DieInput({ counts, onChange }: { counts: number[]; onChange: (c: number[]) => void }) {
  const { L } = useLang()
  const roll = (loaded: boolean) => {
    const rng = mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0)
    const w = loaded ? [0.15, 0.15, 0.15, 0.15, 0.15, 0.25] : [1, 1, 1, 1, 1, 1].map(() => 1 / 6)
    const c = [0, 0, 0, 0, 0, 0]
    for (let i = 0; i < 120; i++) {
      let u = rng(), k = 0
      while (k < 5 && u > w[k]) { u -= w[k]; k++ }
      c[k]++
    }
    onChange(c)
  }
  const n = counts.reduce((s, v) => s + v, 0)
  const max = Math.max(...counts, 1)
  return (
    <div>
      <p className="mb-3 text-sm text-ink-2">{L('How many times did each face come up?', 'Hər üz neçə dəfə düşdü? İstənilən ədədi dəyişə bilərsiniz.')}</p>
      <div className="grid grid-cols-6 gap-2">
        {counts.map((c, i) => (
          <label key={i} className="flex flex-col items-center gap-1">
            <span className="flex h-16 w-full items-end justify-center rounded-md bg-surface-2">
              <motion.span className="block w-3/5 rounded-t" style={{ background: COLOR.chisq }} animate={{ height: `${(c / max) * 100}%` }} transition={{ duration: 0.3 }} />
            </span>
            <span className="text-xs text-muted">{L('Face', 'Üz')} {i + 1}</span>
            <input
              type="number"
              min={0}
              step={1}
              value={c}
              aria-label={L(`Count for face ${i + 1}`, `${i + 1} xallı üzün sayı`)}
              onChange={(e) => { const next = [...counts]; next[i] = Math.max(0, Math.round(Number(e.target.value) || 0)); onChange(next) }}
              className="num w-full rounded-md border border-line bg-surface-2 px-1 py-1 text-center text-sm text-ink"
            />
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">{L('Total rolls', 'Ümumi atış sayı')}: <span className="num">{n}</span></p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => roll(false)}>{L('Roll a fair die ×120', 'Düzgün zəri 120 dəfə at')}</Button>
        <Button variant="ghost" onClick={() => roll(true)}>{L('Roll a loaded die ×120', 'Saxta (ağırlaşdırılmış) zəri 120 dəfə at')}</Button>
      </div>
    </div>
  )
}

function TableInput({ table, rowNames, colNames, onChange }: {
  table: number[][]; rowNames: string[]; colNames: string[]; onChange: (t: number[][], r: string[], c: string[]) => void
}) {
  const { L, lang } = useLang()
  const rowWord = L('Row', 'Sətir')
  const colWord = L('Col', 'Sütun')
  const [paste, setPaste] = useState('')
  const [pasteErr, setPasteErr] = useState<string | null>(null)
  const R = table.length, C = table[0].length
  const setCell = (i: number, j: number, v: number) => {
    const t = table.map((r) => [...r])
    t[i][j] = Math.max(0, Math.round(v || 0))
    onChange(t, rowNames, colNames)
  }
  const addRow = () => onChange([...table, new Array(C).fill(5)], [...rowNames, `${rowWord} ${R + 1}`], colNames)
  const addCol = () => onChange(table.map((r) => [...r, 5]), rowNames, [...colNames, `${colWord} ${C + 1}`])
  const delRow = (i: number) => R > 2 && onChange(table.filter((_, k) => k !== i), rowNames.filter((_, k) => k !== i), colNames)
  const delCol = (j: number) => C > 2 && onChange(table.map((r) => r.filter((_, k) => k !== j)), rowNames, colNames.filter((_, k) => k !== j))
  const applyPaste = () => {
    const p = parseTable(paste, lang)
    if (!p.ok) { setPasteErr(p.error); return }
    setPasteErr(null)
    const t = p.value
    onChange(t, t.map((_, i) => rowNames[i] ?? `${rowWord} ${i + 1}`), t[0].map((_, j) => colNames[j] ?? `${colWord} ${j + 1}`))
  }
  const cell = 'num w-full min-w-[3.2rem] rounded-md border border-line bg-surface-2 px-1 py-1 text-center text-sm text-ink'
  const nameCell = 'w-full min-w-[4.5rem] rounded-md border border-transparent bg-transparent px-1 py-1 text-xs text-ink-2 hover:border-line focus:border-line'
  return (
    <div>
      <p className="mb-3 text-sm text-ink-2">{L('Counts of orders by time of day. Edit any number or name.', 'Günün vaxtına görə sifarişlərin sayı (qoşma cədvəl): sətirlər günün vaxtı, sütunlar içki növüdür. İstənilən ədədi və ya adı dəyişə bilərsiniz.')}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1">
          <thead>
            <tr>
              <th />
              {colNames.map((c, j) => (
                <th key={j} className="align-bottom">
                  <input aria-label={L(`Column ${j + 1} name`, `${j + 1}-ci sütunun adı`)} value={c} onChange={(e) => { const n = [...colNames]; n[j] = e.target.value; onChange(table, rowNames, n) }} className={`${nameCell} text-center font-medium`} />
                  {C > 2 && <button type="button" onClick={() => delCol(j)} className="text-[10px] text-muted hover:text-reject" aria-label={L(`Remove column ${c}`, `“${c}” sütununu sil`)}>{L('remove', 'sil')}</button>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <th className="text-left">
                  <input aria-label={L(`Row ${i + 1} name`, `${i + 1}-ci sətrin adı`)} value={rowNames[i]} onChange={(e) => { const n = [...rowNames]; n[i] = e.target.value; onChange(table, n, colNames) }} className={`${nameCell} font-medium`} />
                  {R > 2 && <button type="button" onClick={() => delRow(i)} className="block px-1 text-[10px] text-muted hover:text-reject" aria-label={L(`Remove row ${rowNames[i]}`, `“${rowNames[i]}” sətrini sil`)}>{L('remove', 'sil')}</button>}
                </th>
                {row.map((v, j) => (
                  <td key={j}>
                    <input type="number" min={0} value={v} aria-label={`${rowNames[i]}, ${colNames[j]}`} onChange={(e) => setCell(i, j, Number(e.target.value))} className={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex gap-2">
        <Button variant="ghost" onClick={addRow} disabled={R >= 8}>{L('Add row', 'Sətir əlavə et')}</Button>
        <Button variant="ghost" onClick={addCol} disabled={C >= 8}>{L('Add column', 'Sütun əlavə et')}</Button>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium text-ink-2">{L('Paste a table instead', 'Və ya cədvəli birbaşa yapışdırın')}</summary>
        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={4}
          placeholder={'30, 14, 6\n18, 22, 10\n7, 12, 21'}
          aria-label={L('Paste contingency table, one row per line', 'Qoşma cədvəli yapışdırın: hər sətirdə cədvəlin bir sətri')}
          className="num mt-2 w-full rounded-lg border border-line bg-surface-2 p-2 text-[13px] text-ink"
        />
        {pasteErr && <p role="alert" className="text-xs text-reject">{pasteErr}</p>}
        <Button variant="ghost" onClick={applyPaste} className="mt-1">{L('Use pasted table', 'Yapışdırılmış cədvəli istifadə et')}</Button>
      </details>
    </div>
  )
}
