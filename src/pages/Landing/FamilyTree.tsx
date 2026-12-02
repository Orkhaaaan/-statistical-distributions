import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { chisq, fisherF, normal, studentT } from '../../math'
import { boxMuller, mulberry32, sampleT } from '../../math/rng'
import { histogram } from '../../math/stats'
import { DistChart, type CurveSpec } from '../../charts/DistChart'
import { Button, Card, MathToggle, Slider, Tex } from '../../components/ui'
import { COLOR } from '../../theme'
import { fmt } from '../../lib/format'
import { cdfDistance, custom } from './custom'
import { useLang, localeOf, type Bi } from '../../i18n'

type RelId = 'tsq' | 'tnorm' | 'chinorm' | 'fchi'

const RELS: { id: RelId; tex: string; plain: Bi; from: keyof typeof NODE; to: keyof typeof NODE }[] = [
  { id: 'tsq', tex: 't^2 \\sim F(1,k)', plain: { en: 'Square a t and you get an F with 1 on top.', az: 't-ni kvadrata yüksəldin və surətində 1 olan F alın.' }, from: 't', to: 'f' },
  { id: 'tnorm', tex: 't(k)\\to N(0,1)', plain: { en: 'With lots of data, t becomes the Normal.', az: 'Məlumat çox olduqda t paylanması Normal paylanmaya çevrilir.' }, from: 't', to: 'normal' },
  { id: 'chinorm', tex: '\\chi^2(k)\\approx N(k,2k)', plain: { en: 'Add enough squares and χ² becomes a bell curve.', az: 'Kifayət qədər kvadrat toplasanız, χ² zəng əyrisinə çevrilir.' }, from: 'chisq', to: 'normal' },
  { id: 'fchi', tex: 'd_1F(d_1,d_2)\\to\\chi^2(d_1)', plain: { en: 'Make the bottom of F huge and it becomes a χ².', az: 'F-in məxrəcini çox böyük etsəniz, o χ²-yə çevrilir.' }, from: 'f', to: 'chisq' },
]

// node positions in a 760 × 360 diagram
const NODE = {
  normal: { x: 450, y: 60, label: { en: 'Normal', az: 'Normal' }, sub: 'Z', color: COLOR.normal },
  chisq: { x: 170, y: 215, label: { en: 'Chi-square', az: 'Xi-kvadrat' }, sub: 'ΣZ²', color: COLOR.chisq },
  t: { x: 730, y: 215, label: { en: "Student's t", az: 'Styudent t' }, sub: 'Z / √(χ²/k)', color: COLOR.t },
  f: { x: 450, y: 370, label: { en: "Fisher's F", az: 'Fişer F' }, sub: '(χ²/d₁)/(χ²/d₂)', color: COLOR.f },
}
/** where each relationship chip sits (the dashed curve passes through it) */
const CHIP: Record<RelId, { x: number; y: number }> = {
  tnorm: { x: 700, y: 92 }, chinorm: { x: 200, y: 92 }, tsq: { x: 700, y: 342 }, fchi: { x: 200, y: 342 },
}
// "born from" edges (solid)
const BIRTH: [keyof typeof NODE, keyof typeof NODE][] = [['normal', 'chisq'], ['normal', 't'], ['chisq', 't'], ['chisq', 'f']]

export function FamilyTree() {
  const [active, setActive] = useState<RelId>('tsq')
  const { L, T } = useLang()
  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-4xl">
        <svg viewBox="0 0 900 430" className="w-full" role="img" aria-label={L('Family tree of the Normal, chi-square, t and F distributions', 'Normal, xi-kvadrat, t və F paylanmalarının ailə ağacı')}>
          {BIRTH.map(([a, b]) => (
            <line key={a + b} x1={NODE[a].x} y1={NODE[a].y} x2={NODE[b].x} y2={NODE[b].y} stroke="var(--line)" strokeWidth={2.5} />
          ))}
          {RELS.map((r) => {
            const a = NODE[r.from], b = NODE[r.to], c = CHIP[r.id]
            // quadratic Bézier through the chip at t = ½: control = 2·chip − midpoint
            const qx = 2 * c.x - (a.x + b.x) / 2, qy = 2 * c.y - (a.y + b.y) / 2
            const on = active === r.id
            return (
              <g key={r.id} role="button" tabIndex={0} aria-pressed={on} aria-label={L(`Play proof: ${r.plain.en}`, `İsbatı göstər: ${r.plain.az}`)}
                onClick={() => setActive(r.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(r.id) } }}
                className="cursor-pointer outline-none">
                <path d={`M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`} fill="none" stroke="transparent" strokeWidth={24} />
                <path d={`M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`} fill="none" stroke={on ? 'var(--ink)' : 'var(--muted)'} strokeWidth={on ? 2.5 : 1.5} strokeDasharray="6 5" />
                <foreignObject x={c.x - 120} y={c.y - 20} width={240} height={42}>
                  <div className={`mx-auto w-fit whitespace-nowrap rounded-full border px-3 py-1 text-[15px] transition-colors ${on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink hover:border-ink'}`}>
                    <Tex>{r.tex}</Tex>
                  </div>
                </foreignObject>
              </g>
            )
          })}
          {Object.entries(NODE).map(([id, n]) => (
            <g key={id} transform={`translate(${n.x},${n.y})`}>
              <rect x={-92} y={-32} width={184} height={64} rx={16} fill="var(--surface)" stroke={n.color} strokeWidth={2} />
              <text y={-3} textAnchor="middle" fontSize={19} fontWeight={600} fill={n.color} style={{ fontFamily: 'var(--font-display)' }}>{T(n.label)}</text>
              <text y={18} textAnchor="middle" fontSize={13} fill="var(--muted)" className="num">{n.sub}</text>
            </g>
          ))}
        </svg>
        <p className="mt-2 text-center text-sm text-muted">{L('Solid lines: “is built from”. Dashed curves: limits and identities. Click one to watch the proof.', 'Bütöv xətlər: “...-dan qurulur”. Qırıq əyrilər: limit münasibətləri və eyniliklər. İsbatı görmək üçün birinə klikləyin.')}</p>
      </div>
      <div className="mx-auto max-w-4xl">
        <RelationshipPlayer key={active} id={active} />
      </div>
    </div>
  )
}

/** Animate a parameter from `from` to `to` on a log scale. */
function useSweep(from: number, to: number, ms: number) {
  const [v, setV] = useState(from)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)
  const reduce = useReducedMotion()
  const play = () => {
    if (reduce) { setV(to); return }
    cancelAnimationFrame(raf.current)
    const start = performance.now()
    setPlaying(true)
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setV(Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * t))
      if (t < 1) raf.current = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return { v, setV: (x: number) => { cancelAnimationFrame(raf.current); setPlaying(false); setV(x) }, play, playing }
}

function RelationshipPlayer({ id }: { id: RelId }) {
  const rel = RELS.find((r) => r.id === id)!
  const { T } = useLang()
  return (
    <Card>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-1 text-xl"><Tex>{rel.tex}</Tex></div>
        <p className="mb-4 text-[15px] text-ink-2">{T(rel.plain)}</p>
        {id === 'tsq' && <TSquared />}
        {id === 'tnorm' && <TToNormal />}
        {id === 'chinorm' && <ChiToNormal />}
        {id === 'fchi' && <FToChi />}
      </motion.div>
    </Card>
  )
}

function Distance({ d, label }: { d: number; label: string }) {
  return (
    <div className="mt-3 flex items-center gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-ink transition-[width] duration-100" style={{ width: `${Math.min(100, d * 400)}%` }} />
      </div>
      <span className="num w-20 text-right">{fmt(d, 4)}</span>
    </div>
  )
}

function TSquared() {
  const { L, lang } = useLang()
  const [k, setK] = useState(5)
  const [n, setN] = useState(0)
  const reduce = useReducedMotion()
  const samples = useMemo(() => {
    const z = boxMuller(mulberry32(99 + k))
    return Array.from({ length: 6000 }, () => sampleT(z, k) ** 2)
  }, [k])
  useEffect(() => {
    if (reduce) { setN(samples.length); return }
    setN(0)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 3000)
      setN(Math.floor(samples.length * t * t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [samples, reduce])
  const f = fisherF(1, k)
  const bins = histogram(samples.slice(0, Math.max(1, n)), 0, 6, 48)
  return (
    <div>
      <p className="mb-2 text-sm text-ink-2">{L(<>Bars: squares of simulated t({k}) values. Curve: the exact F(1, {k}) density. They agree because t² = Z²/(V/k) = (χ²(1)/1)/(χ²(k)/k).</>,
        <>Sütunlar: kompüterdə yaradılmış t({k}) qiymətlərinin kvadratları. Əyri: F(1, {k}) paylanmasının dəqiq sıxlıq funksiyası. Onlar üst-üstə düşür, çünki t² = Z²/(V/k) = (χ²(1)/1)/(χ²(k)/k), bu isə tam olaraq F-in tərifidir.</>)}</p>
      <DistChart ariaLabel={L('Histogram of squared t samples against the F(1,k) density', 'Kvadrata yüksəldilmiş t qiymətlərinin histoqramı və F(1,k) sıxlığı')} curves={[{ id: 'f', dist: f, color: COLOR.f, width: 2.5 }]}
        bars={bins} barColor={COLOR.t} xDomain={[0, 6]} yMax={1.2} height={260} />
      <div className="num mt-1 text-xs text-muted">{n.toLocaleString(localeOf(lang))} {L('squared t values', 'kvadrat t qiyməti')}</div>
      <Slider label="k" value={k} min={1} max={30} onChange={setK} color={COLOR.f} />
      <MathToggle>
        <Tex block>{'T=\\frac{Z}{\\sqrt{V/k}}\\;\\Rightarrow\\;T^2=\\frac{Z^2/1}{V/k},\\quad Z^2\\sim\\chi^2(1)\\perp V\\sim\\chi^2(k)\\;\\Rightarrow\\;T^2\\sim F(1,k).'}</Tex>
        <p>{L('Consequence: a two-sided t-test and the F-test with one numerator df give identical p-values (e.g. regression with one predictor).', 'Nəticə: ikitərəfli t-testi ilə surətinin sərbəstlik dərəcəsi 1 olan F-testi eyni p-qiyməti verir (məsələn, bir dəyişənli reqressiyada əmsalın t-testi ilə modelin F-testi eynidir).')}</p>
      </MathToggle>
    </div>
  )
}

function TToNormal() {
  const { L } = useLang()
  const s = useSweep(1, 200, 5000)
  useEffect(() => { s.play() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const k = s.v
  const t = studentT(k)
  const N = normal(0, 1)
  const curves: CurveSpec[] = [
    { id: 't', dist: t, color: COLOR.t, width: 3, fillOpacity: 0.08 },
    { id: 'n', dist: N, color: COLOR.normal, dashed: true, width: 2 },
  ]
  return (
    <div>
      <DistChart ariaLabel={L('t density approaching the Normal', 't sıxlığının Normal paylanmaya yaxınlaşması')} curves={curves} xDomain={[-5, 5]} yMax={0.45} height={260} />
      <Distance d={cdfDistance(t.cdf, N.cdf, -6, 6)} label="max |F_t − Φ|" />
      <div className="mt-3 flex items-end gap-3">
        <div className="flex-1"><Slider label={L('k (log scale)', 'k (loqarifmik şkala)')} value={Math.log(k)} min={0} max={Math.log(200)} step={0.01} onChange={(v) => s.setV(Math.exp(v))} format={() => k.toFixed(k < 10 ? 1 : 0)} color={COLOR.t} /></div>
        <Button variant="ghost" onClick={s.play} disabled={s.playing}>{L('Replay', 'Yenidən oynat')}</Button>
      </div>
      <MathToggle>
        <p>{L('By the law of large numbers V/k → 1 (since E[V] = k, Var(V/k) = 2/k → 0), so T = Z/√(V/k) → Z in distribution (Slutsky). The density ratio also converges pointwise:', 'Böyük ədədlər qanununa görə V/k → 1 (çünki E[V] = k, Var(V/k) = 2/k → 0). Deməli, T = Z/√(V/k) paylanmaya görə Z-ə yığılır (Slutski teoremi). Sıxlıq funksiyası da hər nöqtədə yaxınlaşır:')}</p>
        <Tex block>{'\\left(1+\\frac{x^2}{k}\\right)^{-\\frac{k+1}{2}}\\longrightarrow e^{-x^2/2}'}</Tex>
        <p>{L('Rule of thumb: for k ≥ 30 the t critical values are within ~4% of the Normal ones.', 'Praktik qayda: k ≥ 30 olduqda t-nin kritik qiymətləri Normal paylanmanın kritik qiymətlərindən təxminən 4%-dən az fərqlənir. Buna görə böyük seçmələrdə t əvəzinə Normal paylanmadan istifadə etmək olar.')}</p>
      </MathToggle>
    </div>
  )
}

function ChiToNormal() {
  const { L } = useLang()
  const s = useSweep(1, 300, 5000)
  useEffect(() => { s.play() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const k = s.v
  const c = chisq(k)
  const sd = Math.sqrt(2 * k)
  // standardized χ²: Z = (Q − k)/√(2k)
  const std = custom({
    family: 'chisq', label: L('standardized χ²', 'standartlaşdırılmış χ²'), support: [-k / sd, Infinity],
    pdf: (z) => sd * c.pdf(k + z * sd), cdf: (z) => c.cdf(k + z * sd), sf: (z) => c.sf(k + z * sd), range: [-4, 4],
  })
  const N = normal(0, 1)
  return (
    <div>
      <p className="mb-2 text-sm text-ink-2">{L('Curve: χ²(k) shifted by its mean k and scaled by its sd √(2k). Dashed: N(0, 1).', 'Əyri: orta qiyməti k qədər sürüşdürülmüş və orta kvadratik meyli √(2k)-ya bölünmüş χ²(k), yəni (χ² − k)/√(2k). Qırıq xətt: N(0, 1).')}</p>
      <DistChart ariaLabel={L('Standardized chi-square approaching the Normal', 'Standartlaşdırılmış xi-kvadratın Normal paylanmaya yaxınlaşması')} curves={[
        { id: 'c', dist: std, color: COLOR.chisq, width: 3, fillOpacity: 0.08 },
        { id: 'n', dist: N, color: COLOR.normal, dashed: true, width: 2 },
      ]} xDomain={[-4, 4]} yMax={0.6} height={260} />
      <Distance d={cdfDistance(std.cdf, N.cdf, -5, 5)} label="max |F − Φ|" />
      <div className="mt-3 flex items-end gap-3">
        <div className="flex-1"><Slider label={L('k (log scale)', 'k (loqarifmik şkala)')} value={Math.log(k)} min={0} max={Math.log(300)} step={0.01} onChange={(v) => s.setV(Math.exp(v))} format={() => k.toFixed(k < 10 ? 1 : 0)} color={COLOR.chisq} /></div>
        <Button variant="ghost" onClick={s.play} disabled={s.playing}>{L('Replay', 'Yenidən oynat')}</Button>
      </div>
      <MathToggle>
        <p>{L('χ²(k) is a sum of k independent Z² terms, each with mean 1 and variance 2. The central limit theorem gives', 'χ²(k) orta qiyməti 1, dispersiyası 2 olan k sayda müstəqil Z² toplananın cəmidir. Mərkəzi limit teoreminə görə')}</p>
        <Tex block>{'\\frac{\\chi^2(k)-k}{\\sqrt{2k}}\\xrightarrow{d}N(0,1).'}</Tex>
        <p>{L('The skewness √(8/k) shows how slowly: at k = 50 it is still 0.4. Wilson–Hilferty’s cube-root transform converges much faster and is used here as the starting guess for quantiles.', 'Asimmetriya əmsalı √(8/k) yaxınlaşmanın nə qədər yavaş olduğunu göstərir: k = 50 olduqda belə o hələ 0,4-dür. Uilson–Hilfertinin kub kökü çevirməsi daha sürətli yaxınlaşır və bu proqramda kvantillərin ilkin yaxınlaşması kimi istifadə olunur.')}</p>
      </MathToggle>
    </div>
  )
}

function FToChi() {
  const { L } = useLang()
  const [d1, setD1] = useState(4)
  const s = useSweep(1, 500, 5000)
  useEffect(() => { s.play() }, [d1]) // eslint-disable-line react-hooks/exhaustive-deps
  const d2 = s.v
  const F = fisherF(d1, d2)
  const scaled = custom({
    family: 'f', label: 'd₁·F', support: [0, Infinity],
    pdf: (x) => F.pdf(x / d1) / d1, cdf: (x) => F.cdf(x / d1), sf: (x) => F.sf(x / d1), range: [0, 15],
  })
  const C = chisq(d1)
  return (
    <div>
      <p className="mb-2 text-sm text-ink-2">{L('Curve: density of d₁·F(d₁, d₂) as d₂ grows. Dashed: χ²(d₁). The bottom χ²(d₂)/d₂ settles at 1, leaving the top alone.', 'Əyri: d₂ artdıqca d₁·F(d₁, d₂)-nin sıxlığı. Qırıq xətt: χ²(d₁). Məxrəcdəki χ²(d₂)/d₂ böyük ədədlər qanununa görə 1-ə yaxınlaşır və yalnız surət qalır.')}</p>
      <DistChart ariaLabel={L('Scaled F density approaching the chi-square', 'Miqyaslanmış F sıxlığının xi-kvadrata yaxınlaşması')} curves={[
        { id: 'f', dist: scaled, color: COLOR.f, width: 3, fillOpacity: 0.08 },
        { id: 'c', dist: C, color: COLOR.chisq, dashed: true, width: 2 },
      ]} xDomain={[0, Math.max(10, C.quantile(0.99))]} yMax={Math.min(0.6, C.pdf(Math.max(d1 - 2, 0.5)) * 1.5)} height={260} />
      <Distance d={cdfDistance(scaled.cdf, C.cdf, 0, 30)} label="max |F − F_χ²|" />
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <Slider label="d₁" value={d1} min={1} max={12} onChange={setD1} color={COLOR.chisq} />
        <Slider label={L('d₂ (log scale)', 'd₂ (loqarifmik şkala)')} value={Math.log(d2)} min={0} max={Math.log(500)} step={0.01} onChange={(v) => s.setV(Math.exp(v))} format={() => d2.toFixed(d2 < 10 ? 1 : 0)} color={COLOR.f} />
        <Button variant="ghost" onClick={s.play} disabled={s.playing}>{L('Replay', 'Yenidən oynat')}</Button>
      </div>
      <MathToggle>
        <Tex block>{'d_1F=\\frac{U}{V/d_2},\\qquad \\frac{V}{d_2}\\xrightarrow{p}1\\;\\Rightarrow\\; d_1F\\xrightarrow{d}U\\sim\\chi^2(d_1).'}</Tex>
        <p>{L('This is why a Wald χ² test and an F-test agree for large samples: the F just accounts for the extra uncertainty from estimating σ² with finite d₂.', 'Buna görə böyük seçmələrdə Vald χ²-testi ilə F-testi eyni nəticə verir: F sadəcə σ²-nin sonlu d₂ ilə qiymətləndirilməsindən yaranan əlavə qeyri-müəyyənliyi nəzərə alır.')}</p>
      </MathToggle>
    </div>
  )
}
