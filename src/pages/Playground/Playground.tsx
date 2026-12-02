import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { make, normal } from '../../math'
import type { MomentValue } from '../../math/types'
import { DistChart, type BandSpec, type CurveSpec, type DotSpec, type RegionSpec, type VLineSpec } from '../../charts/DistChart'
import { Card, MathToggle, MomentText, PageHeader, Segmented, Slider, Swatch, Term, Tex } from '../../components/ui'
import { FAMILIES, MOMENT_META } from '../../content/families'
import { COLOR, REJECT, familyName } from '../../theme'
import { useLang, type Bi } from '../../i18n'
import { useTweened } from '../../lib/hooks'
import { fmt, fmtP, fmtShort } from '../../lib/format'
import { criticalFor, pValueFor, type Tail } from '../../math/tests'

type PlayFamily = 'chisq' | 't' | 'f'
const TABS: { id: PlayFamily; label: Bi }[] = [
  { id: 'chisq', label: { en: 'Chi-square χ²', az: 'Xi-kvadrat χ²' } },
  { id: 't', label: { en: "Student's t", az: 'Styudent t' } },
  { id: 'f', label: { en: "Fisher's F", az: 'Fişer F' } },
]
const DEFAULTS: Record<PlayFamily, number[]> = { chisq: [4], t: [3], f: [5, 12] }
type Mode = 'single' | 'compare' | 'normal'

export default function Playground() {
  const { family: raw } = useParams()
  const family: PlayFamily = raw === 't' || raw === 'f' ? raw : 'chisq'
  const { L, T } = useLang()
  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <nav aria-label={L('Distributions', 'Paylanmalar')} className="mb-8 flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.id}
            to={`/playground/${t.id}`}
            aria-current={t.id === family ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition-colors ${t.id === family ? 'border-transparent text-white' : 'border-line text-ink-2 hover:text-ink'}`}
            style={t.id === family ? { background: COLOR[t.id] } : undefined}
          >
            {t.id !== family && <Swatch color={COLOR[t.id]} />}
            {T(t.label)}
          </Link>
        ))}
      </nav>
      {/* key resets state when switching family */}
      <FamilyPlayground key={family} family={family} />
    </div>
  )
}

function FamilyPlayground({ family }: { family: PlayFamily }) {
  const c = FAMILIES[family]
  const color = COLOR[family]
  const { L, T, lang } = useLang()
  const [params, setParams] = useState<number[]>(DEFAULTS[family])
  const [mode, setMode] = useState<Mode>('single')
  const [show, setShow] = useState({ mean: true, band: true, mode: true, median: false })

  const tweened = useTweened(params)
  const dist = useMemo(() => make(family, params), [family, params])
  const live = useMemo(() => make(family, tweened), [family, tweened])
  const moments = useMemo(() => dist.moments(), [dist])
  const liveMoments = useMemo(() => live.moments(), [live])

  const domainTarget = useMemo<number[]>(() => {
    if (family === 't') return [-5, 5]
    if (mode === 'compare') {
      const hi = Math.max(...compareSet(family, params).map((p) => make(family, p).plotRange()[1]))
      return [0, hi]
    }
    if (mode === 'normal' && family === 'chisq') {
      const k = params[0]
      return [Math.min(0, k - 4.2 * Math.sqrt(2 * k)), Math.max(dist.plotRange()[1], k + 4.2 * Math.sqrt(2 * k))]
    }
    return dist.plotRange()
  }, [family, params, mode, dist])
  const domain = useTweened(domainTarget) as [number, number]

  // ---------------- curves
  const curves: CurveSpec[] = [{ id: 'main', dist: live, color, fillOpacity: 0.08, width: 3 }]
  if (mode === 'compare') {
    compareSet(family, params).forEach((p, i) => {
      curves.push({ id: `cmp${i}`, dist: make(family, p), color, width: 1.5, dashed: true, label: make(family, p).label })
    })
  }
  if (mode === 'normal') {
    if (family === 't') curves.push({ id: 'normal', dist: normal(0, 1), color: COLOR.normal, dashed: true, width: 2, label: 'N(0, 1)' })
    if (family === 'chisq') {
      const k = tweened[0]
      curves.push({ id: 'normal', dist: normal(k, Math.sqrt(2 * k)), color: COLOR.normal, dashed: true, width: 2, label: `N(k, 2k)` })
    }
    if (family === 'f') {
      // d1·F → χ²(d1) as d2 → ∞ ; show the F-scaled χ²: density of χ²(d1)/d1
      const d1 = tweened[0]
      const chi = make('chisq', [d1])
      const scaled = { ...chi, pdf: (x: number) => d1 * chi.pdf(d1 * x), quantile: (p: number) => chi.quantile(p) / d1, label: `χ²(d₁)/d₁` }
      curves.push({ id: 'normal', dist: scaled, color: COLOR.chisq, dashed: true, width: 2, label: 'χ²(d₁)/d₁' })
    }
  }

  // ---------------- markers (on the live curve)
  const vlines: VLineSpec[] = []
  const bands: BandSpec[] = []
  const dots: DotSpec[] = []
  const lm = liveMoments
  if (show.band && lm.mean.kind === 'finite' && lm.sd.kind === 'finite') {
    bands.push({ from: lm.mean.value - lm.sd.value, to: lm.mean.value + lm.sd.value, color, opacity: 0.1 })
  }
  if (show.mean && lm.mean.kind === 'finite') vlines.push({ x: lm.mean.value, color, label: L('mean', 'orta') })
  if (show.median && lm.median.kind === 'finite') vlines.push({ x: lm.median.value, color: 'var(--ink-2)', label: L('median', 'mediana'), dashed: true })
  if (show.mode && lm.mode.kind === 'finite') dots.push({ x: lm.mode.value, color, label: show.mean && Math.abs(lm.mode.value - (lm.mean.kind === 'finite' ? lm.mean.value : NaN)) < 0.05 * (domain[1] - domain[0]) ? undefined : L('mode', 'moda'), curveId: 'main' })

  return (
    <div>
      <PageHeader kicker={familyName(family, lang)} color={color} title={T(c.oneLiner)} lead={<span>{T(c.birthPlain)}</span>} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* -------- chart + controls */}
        <div className="space-y-6">
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="font-display text-2xl font-semibold" style={{ color }}>{dist.label}</div>
              <Segmented<Mode>
                label={L('Compare mode', 'Müqayisə rejimi')}
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'single', label: L('Single', 'Tək') },
                  { value: 'compare', label: L('Compare df', 'df-ləri müqayisə et') },
                  ...(family === 't' ? [{ value: 'normal' as Mode, label: L('vs Normal', 'Normal ilə') }] : []),
                  ...(family === 'chisq' ? [{ value: 'normal' as Mode, label: L('vs N(k, 2k)', 'N(k, 2k) ilə') }] : []),
                  ...(family === 'f' ? [{ value: 'normal' as Mode, label: L('vs χ²(d₁)/d₁', 'χ²(d₁)/d₁ ilə') }] : []),
                ]}
              />
            </div>
            <DistChart
              ariaLabel={L(`Density of ${dist.label}`, `${dist.label} paylanmasının sıxlıq funksiyası`)}
              curves={curves}
              xDomain={domain}
              vlines={vlines}
              bands={bands}
              dots={dots}
              height={380}
            />
            <CurveLegend curves={curves} />
            <div className={`mt-4 grid gap-5 ${family === 'f' ? 'md:grid-cols-2' : ''}`}>
              {family === 'f' ? (
                <>
                  <Slider label={<><Term term="degrees of freedom">d₁</Term> {L('(top: numerator)', '(surətin sərbəstlik dərəcəsi)')}</>} value={params[0]} min={1} max={40} onChange={(v) => setParams([v, params[1]])} color={color} />
                  <Slider label={<><Term term="degrees of freedom">d₂</Term> {L('(bottom: denominator)', '(məxrəcin sərbəstlik dərəcəsi)')}</>} value={params[1]} min={1} max={60} onChange={(v) => setParams([params[0], v])} color={color} />
                </>
              ) : (
                <Slider
                  label={<><Term term="degrees of freedom">{L('Degrees of freedom', 'Sərbəstlik dərəcələri')}</Term> k</>}
                  value={params[0]} min={1} max={family === 'chisq' ? 60 : 50} onChange={(v) => setParams([v])} color={color}
                  hint={family === 't' ? L('Slide right: the tails slim down and the curve becomes the Normal.', 'Sağa sürüşdürün: quyruqlar incəlir və əyri Normal paylanmaya çevrilir. Səbəb: məlumat artdıqca səpələnmənin qiymətləndirilməsi dəqiqləşir.') : L('Slide right: the hump moves to k and becomes more symmetric.', 'Sağa sürüşdürün: zirvə k-ya doğru hərəkət edir və əyri getdikcə simmetrikləşir (zəng formasına yaxınlaşır).')}
                />
              )}
            </div>
            <fieldset className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
              <legend className="sr-only">{L('Markers on the chart', 'Qrafikdəki işarələr')}</legend>
              {([['mean', L('Mean line', 'Orta qiymət xətti')], ['band', L('Mean ± 1 sd band', 'Orta ± 1 meyl zolağı')], ['mode', L('Mode dot', 'Moda nöqtəsi')], ['median', L('Median line', 'Mediana xətti')]] as const).map(([k, l]) => (
                <label key={k} className="inline-flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} style={{ accentColor: color }} />
                  {l}
                </label>
              ))}
            </fieldset>
          </Card>

          <CriticalFinder family={family} params={params} />
        </div>

        {/* -------- side: personality + characteristics */}
        <div className="space-y-6">
          <Card accent={color}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{L('Personality', 'Xarakteri')}</p>
            <p className="text-[15px] leading-relaxed text-ink">{T(c.personality)}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-2">{T(c.explain)}</p>
            <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{L('Where it is used', 'Harada istifadə olunur')}</p>
            <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink-2">
              {c.uses.map((u) => <li key={u.en}>{T(u)}</li>)}
            </ul>
            <MathToggle>
              <p className="mb-1 font-medium text-ink">{L('How it is born', 'Necə yaranır')}</p>
              <Tex block>{L(c.birth, c.birth.replace('\\text{ independent}', '\\text{ müstəqil}'))}</Tex>
              <p className="mb-1 mt-3 font-medium text-ink">{L('Density', 'Sıxlıq funksiyası')}</p>
              <Tex block>{c.pdf}</Tex>
              <p className="mb-1 mt-3 font-medium text-ink">{L('Cumulative distribution', 'Paylanma funksiyası')}</p>
              <Tex block>{c.cdf}</Tex>
            </MathToggle>
          </Card>

          <Card title={L(<>Numerical characteristics <span className="font-normal text-muted">of {dist.label}</span></>, <>{dist.label} <span className="font-normal text-muted">paylanmasının ədədi xarakteristikaları</span></>)}>
            <ul className="divide-y divide-line">
              {MOMENT_META.map((m) => (
                <MomentRow key={m.key} name={T(m.name)} term={m.term} meaning={T(m.meaning)} value={moments[m.key]} formula={T(c.formulas[m.key])} color={color} />
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

function compareSet(family: PlayFamily, params: number[]): number[][] {
  if (family === 'f') {
    const [, d2] = params
    return [1, 3, 10, 30].filter((d) => d !== params[0]).slice(0, 3).map((d) => [d, d2])
  }
  return [1, 3, 10, 30].filter((d) => d !== params[0]).slice(0, 3).map((d) => [d])
}

function CurveLegend({ curves }: { curves: CurveSpec[] }) {
  if (curves.length < 2) return null
  return (
    <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-2">
      {curves.map((c) => (
        <span key={c.id} className="inline-flex items-center gap-1.5">
          <svg width="22" height="6" aria-hidden><line x1="0" y1="3" x2="22" y2="3" stroke={c.color} strokeWidth={c.id === 'main' ? 3 : 1.6} strokeDasharray={c.dashed ? '5 4' : undefined} /></svg>
          <span className="num">{c.id === 'main' ? c.dist.label.replace(/\d+\.\d+/g, (s) => (+s).toFixed(0)) : c.label}</span>
        </span>
      ))}
    </div>
  )
}

function MomentRow({ name, term, meaning, value, formula, color }: { name: string; term: string; meaning: string; value: MomentValue; formula: string; color: string }) {
  const [open, setOpen] = useState(false)
  const { L, T } = useLang()
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink"><Term term={term}>{name}</Term></span>
        <motion.span key={value.kind === 'finite' ? value.value.toFixed(6) : value.kind} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="text-[15px]" style={{ color: value.kind === 'finite' ? color : undefined }}>
          <MomentText m={value} />
        </motion.span>
      </div>
      <p className="mt-0.5 text-xs leading-snug text-muted">
        {value.kind === 'finite' ? meaning : T(value.why)}
      </p>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 text-[11px] font-medium text-muted hover:text-ink">
        {open ? L('hide formula', 'düsturu gizlət') : L('formula', 'düstur')}
      </button>
      {open && <div className="mt-1 overflow-x-auto text-sm"><Tex>{formula}</Tex></div>}
    </li>
  )
}

// ---------------------------------------------------------------- critical value finder
function CriticalFinder({ family, params }: { family: PlayFamily; params: number[] }) {
  const color = COLOR[family]
  const { L } = useLang()
  const dist = useMemo(() => make(family, params), [family, params])
  const [alpha, setAlpha] = useState(0.05)
  const [tail, setTail] = useState<Tail>(family === 't' ? 'two' : 'right')
  const [statQ, setStatQ] = useState(0.9) // statistic chosen as a quantile so the slider adapts to any df

  const crit = criticalFor(dist, alpha, tail)
  const stat = dist.quantile(statQ)
  const p = pValueFor(dist, stat, tail)
  const reject = p < alpha
  const domain: [number, number] = family === 't' ? [-5, 5] : [0, Math.max(dist.plotRange()[1], crit[crit.length - 1] * 1.15)]

  const regions: RegionSpec[] = []
  if (tail === 'right') regions.push({ from: crit[0], to: domain[1], color: REJECT, opacity: 0.45 })
  if (tail === 'left') regions.push({ from: domain[0], to: crit[0], color: REJECT, opacity: 0.45 })
  if (tail === 'two') {
    regions.push({ from: domain[0], to: crit[0], color: REJECT, opacity: 0.45 })
    regions.push({ from: crit[1], to: domain[1], color: REJECT, opacity: 0.45 })
  }
  const vlines: VLineSpec[] = [
    ...crit.map((c) => ({ x: c, color: REJECT, dashed: true, label: fmtShort(c, 4) })),
    { x: stat, color: 'var(--ink)', label: L(`your statistic = ${fmtShort(stat, 3)}`, `sizin statistika = ${fmtShort(stat, 3)}`) },
  ]

  return (
    <Card title={L('Critical value finder', 'Kritik qiymət tapıcı')}>
      <p className="-mt-1 mb-4 text-sm text-ink-2">
        {L(<>
          Pick a surprise threshold <Term term="alpha">α</Term> and which tail counts as “surprising”. The red{' '}
          <Term term="rejection region">rejection region</Term> holds exactly α of the area. Then drag your statistic and watch the{' '}
          <Term term="p-value">p-value</Term>.
        </>, <>
          Əvvəlcə “təəccüb həddi” olan <Term term="alpha">əhəmiyyətlilik səviyyəsi α</Term>-nı və hansı quyruğun “təəccüblü” sayıldığını seçin.
          Qırmızı <Term term="rejection region">kritik oblast</Term> əyrinin altındakı sahənin düz α hissəsini tutur: H₀ doğru olsa belə,
          statistika ora yalnız α ehtimalı ilə düşür. Sonra öz statistikanızı sürüşdürün və <Term term="p-value">p-qiymətin</Term> necə dəyişdiyinə baxın:
          statistika kritik oblasta girən kimi p-qiymət α-dan kiçik olur.
        </>)}
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <Segmented<string>
          label={L('Significance level', 'Əhəmiyyətlilik səviyyəsi')}
          value={String(alpha)}
          onChange={(v) => setAlpha(Number(v))}
          options={[0.1, 0.05, 0.01, 0.001].map((a) => ({ value: String(a), label: <span className="num">α = {a}</span> }))}
        />
        <Segmented<Tail>
          label={L('Tail', 'Quyruq')}
          value={tail}
          onChange={setTail}
          options={[{ value: 'left', label: L('Left', 'Sol') }, { value: 'two', label: L('Two-sided', 'İkitərəfli') }, { value: 'right', label: L('Right', 'Sağ') }]}
        />
      </div>
      <DistChart ariaLabel={L('Rejection region', 'Kritik oblast')} curves={[{ id: 'main', dist, color, width: 2.5 }]} xDomain={domain} regions={regions} vlines={vlines} height={260} />
      <div className="mt-3">
        <Slider label={L('Your test statistic', 'Sizin test statistikanız')} value={statQ} min={0.001} max={0.999} step={0.001} onChange={setStatQ} color="var(--ink)" format={() => fmt(stat, 3)} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={L('Critical value(s)', 'Kritik qiymət(lər)')} value={crit.map((c) => fmt(c, 4)).join('  ,  ')} />
        <Stat label={L('Statistic', 'Statistika')} value={fmt(stat, 4)} />
        <Stat label={L('p-value', 'p-qiymət')} value={fmtP(p)} color={reject ? REJECT : undefined} />
        <Stat label={L('Verdict', 'Nəticə')} value={reject ? L('Reject H₀', 'H₀ rədd edilir') : L('Keep H₀', 'H₀ rədd edilmir')} color={reject ? REJECT : 'var(--c-good)'} />
      </div>
      <MathToggle>
        <p>
          {tail === 'right' && <Tex>{`c = F^{-1}(1-\\alpha),\\qquad p = P(X \\ge x_{obs}) = 1 - F(x_{obs})`}</Tex>}
          {tail === 'left' && <Tex>{`c = F^{-1}(\\alpha),\\qquad p = P(X \\le x_{obs}) = F(x_{obs})`}</Tex>}
          {tail === 'two' && <Tex>{`c_{1,2} = F^{-1}(\\alpha/2),\\,F^{-1}(1-\\alpha/2),\\qquad p = 2\\min\\{F(x_{obs}),\\,1-F(x_{obs})\\}`}</Tex>}
        </p>
        <p className="mt-2">{L('Quantiles are found by Newton’s method on the CDF with a bisection safety net; the upper tail is solved on the survival function so tiny areas keep full precision.',
          'Kvantillər paylanma funksiyası F(x) üzərində Nyuton üsulu ilə tapılır; Nyuton addımı etibarlı intervaldan çıxarsa, yarıya bölmə (bisection) üsuluna keçilir. Yuxarı quyruq üçün 1 − F(x) birbaşa həll edilir ki, çox kiçik sahələrdə də dəqiqlik itməsin.')}</p>
        <p className="mt-2">{L('Reading the verdict: “Reject H₀” means data this extreme would be rare if H₀ were true. “Keep H₀” does not prove H₀; it only means the evidence is not strong enough.',
          'Nəticəni necə oxumaq: “H₀ rədd edilir” o deməkdir ki, H₀ doğru olsaydı, bu qədər ekstremal nəticə nadir hal olardı. “H₀ rədd edilmir” isə H₀-ın doğru olduğunu sübut etmir; sadəcə sübutun kifayət qədər güclü olmadığını göstərir.')}</p>
      </MathToggle>
    </Card>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="num mt-0.5 text-[15px]" style={{ color }}>{value}</div>
    </div>
  )
}
