import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { make } from '../../math'
import { momentNumber, type MomentValue } from '../../math/types'
import type { InMsg, OutMsg, Progress, SimFamily } from '../../sim/protocol'
import { Button, Card, MathToggle, MomentText, PageHeader, Segmented, Slider, Term, Tex } from '../../components/ui'
import { COLOR, familyName } from '../../theme'
import { useLang, localeOf } from '../../i18n'
import { fmt, fmtP } from '../../lib/format'
import { useSize } from '../../lib/hooks'
import { SimStage } from './SimStage'

const BINS = 60
const BASE_RATE = 5 // samples per second at 1×
const SIZES = [1000, 10000, 50000]

export default function SimLab() {
  const [family, setFamily] = useState<SimFamily>('chisq')
  const [params, setParams] = useState<Record<SimFamily, number[]>>({ chisq: [3], t: [5], f: [5, 12] })
  const [seed, setSeed] = useState(2024)
  const [target, setTarget] = useState(10000)
  const [speedExp, setSpeedExp] = useState(0) // speed = 10^speedExp, 1×–100×
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [history, setHistory] = useState<{ n: number; errMean: number; errVar: number }[]>([])
  const workerRef = useRef<Worker | null>(null)
  const { L, lang } = useLang()
  const loc = localeOf(lang)

  const p = params[family]
  const dist = useMemo(() => make(family, p), [family, p])
  const theo = useMemo(() => dist.moments(), [dist])
  const domain = useMemo<[number, number]>(() => (family === 't' ? [-6, 6] : dist.plotRange()), [family, dist])
  const speed = Math.round(Math.pow(10, speedExp))
  const color = COLOR[family]

  const post = (m: InMsg) => workerRef.current?.postMessage(m)

  // ---- worker lifecycle
  useEffect(() => {
    const w = new Worker(new URL('../../sim/worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = w
    w.onmessage = (e: MessageEvent<OutMsg>) => {
      const m = e.data
      setProgress(m)
      if (m.done) setRunning(false)
    }
    return () => w.terminate()
  }, [])

  const start = useCallback(() => {
    setHistory([])
    post({ type: 'start', family, params: p, seed, target, rate: BASE_RATE * speed, lo: domain[0], hi: domain[1], bins: BINS })
    setRunning(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family, p, seed, target, domain])

  // restart whenever the experiment definition changes
  useEffect(() => {
    setProgress(null)
    setHistory([])
    setRunning(false)
    post({ type: 'stop' })
  }, [family, p, seed, target])

  useEffect(() => { post({ type: 'rate', rate: BASE_RATE * speed }) }, [speed])

  // ---- error history for the law-of-large-numbers plot
  useEffect(() => {
    if (!progress || progress.n < 10) return
    const mu = momentNumber(theo.mean), v = momentNumber(theo.variance)
    setHistory((h) => {
      const last = h[h.length - 1]
      if (last && progress.n < last.n * 1.08) return h
      return [...h, { n: progress.n, errMean: Math.abs(progress.moments.mean - mu), errVar: Math.abs(progress.moments.variance - v) }]
    })
  }, [progress, theo])

  const toggle = () => {
    if (!progress || progress.n === 0 || progress.done) { start(); return }
    if (running) { post({ type: 'pause' }); setRunning(false) } else { post({ type: 'resume' }); setRunning(true) }
  }
  const finish = () => {
    if (!progress) {
      post({ type: 'start', family, params: p, seed, target, rate: BASE_RATE * speed, lo: domain[0], hi: domain[1], bins: BINS })
      post({ type: 'step', count: target })
    } else post({ type: 'step', count: target - progress.n })
    setRunning(false)
  }
  const reset = () => { post({ type: 'stop' }); setProgress(null); setHistory([]); setRunning(false) }

  const n = progress?.n ?? 0
  const m = progress?.moments

  const setFamilyParam = (i: number, v: number) => setParams((ps) => ({ ...ps, [family]: ps[family].map((x, j) => (j === i ? v : x)) }))

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader
        kicker={L('Simulation Lab', 'Simulyasiya laboratoriyası')}
        title={L('Watch a distribution being built, one Normal at a time.', 'Paylanmanın necə qurulduğunu izləyin: hər dəfə bir Normal ədəd.')}
        lead={L(<>Gray dots are random bell-curve numbers. They get squared, added and divided, and each result drops into the histogram. The more drops, the closer the bars hug the exact curve. That is the <Term term="law of large numbers">law of large numbers</Term>, live.</>,
          <>Boz nöqtələr zəng əyrisindən götürülmüş təsadüfi ədədlərdir (standart Normal Z). Onlar kvadrata yüksəldilir, toplanır və bölünür, hər nəticə isə damcı kimi aşağıdakı histoqrama düşür. Damcılar artdıqca sütunlar dəqiq nəzəri əyriyə getdikcə daha sıx yapışır. Bu, gözünüz qarşısında işləyən <Term term="law of large numbers">böyük ədədlər qanunudur</Term>. Burada heç bir düstur “aldatmır”: paylanma sözün həqiqi mənasında Normal ədədlərdən yığılır.</>)}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <Segmented<SimFamily>
                label={L('Distribution to build', 'Qurulacaq paylanma')}
                value={family}
                onChange={setFamily}
                options={(['chisq', 't', 'f'] as SimFamily[]).map((f) => ({ value: f, label: <span style={{ color: f === family ? COLOR[f] : undefined }}>{familyName(f, lang)}</span> }))}
              />
              <div className="num text-sm text-muted">
                n = <span className="text-ink">{n.toLocaleString(loc)}</span> / {target.toLocaleString(loc)}
                {progress && progress.outside > 0 && <span className="ml-2">({progress.outside} {L('off-chart', 'qrafikdən kənarda')})</span>}
              </div>
            </div>
            <SimStage family={family} params={p} dist={dist} domain={domain} counts={progress?.counts ?? new Array(BINS).fill(0)} n={n} recipes={progress?.recipes ?? []} speed={speed} />

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button onClick={toggle}>{running ? L('Pause', 'Dayandır') : n > 0 && !progress?.done ? L('Resume', 'Davam et') : n > 0 ? L('Run again', 'Yenidən başlat') : L('Start', 'Başlat')}</Button>
              <Button variant="ghost" onClick={finish} disabled={progress?.done}>{L('Skip to N', 'Birbaşa N-ə keç')}</Button>
              <Button variant="ghost" onClick={reset}>{L('Reset', 'Sıfırla')}</Button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {family === 'f' ? (
                <>
                  <Slider label={L('d₁ (numerator df)', 'd₁ (surətin sərbəstlik dərəcəsi)')} value={p[0]} min={1} max={30} onChange={(v) => setFamilyParam(0, v)} color={color} />
                  <Slider label={L('d₂ (denominator df)', 'd₂ (məxrəcin sərbəstlik dərəcəsi)')} value={p[1]} min={1} max={40} onChange={(v) => setFamilyParam(1, v)} color={color} />
                </>
              ) : (
                <Slider label={<><Term term="degrees of freedom">{L('Degrees of freedom', 'Sərbəstlik dərəcələri')}</Term> k</>} value={p[0]} min={1} max={30} onChange={(v) => setFamilyParam(0, v)} color={color} />
              )}
              <Slider label={L('Speed', 'Sürət')} value={speedExp} min={0} max={2} step={0.01} onChange={setSpeedExp} format={() => L(`${speed}×  (${BASE_RATE * speed}/s)`, `${speed}×  (${BASE_RATE * speed}/san)`)} color="var(--ink)" />
              <div>
                <span className="text-sm font-medium text-ink-2">{L('Sample size N', 'Seçmənin həcmi N')}</span>
                <div className="mt-1.5">
                  <Segmented<string> label={L('Sample size', 'Seçmənin həcmi')} value={String(target)} onChange={(v) => setTarget(Number(v))}
                    options={SIZES.map((s) => ({ value: String(s), label: <span className="num">{s.toLocaleString(loc)}</span> }))} />
                </div>
              </div>
              <div>
                <label htmlFor="seed" className="text-sm font-medium text-ink-2">{L('Seed (same seed = same experiment)', 'Toxum (seed): eyni toxum = eyni təcrübə')}</label>
                <div className="mt-1.5 flex gap-2">
                  <input id="seed" type="number" value={seed} onChange={(e) => setSeed(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="num w-32 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm" />
                  <Button variant="ghost" onClick={() => setSeed(Math.floor(Math.random() * 1e6))}>{L('New seed', 'Yeni toxum')}</Button>
                </div>
              </div>
            </div>
          </Card>

          <Card title={L('How close is the experiment to the theory?', 'Təcrübə nəzəriyyəyə nə qədər yaxındır?')}>
            <p className="-mt-1 mb-3 text-sm text-ink-2">{L('The gap between the sample average and the true mean shrinks roughly like 1/√N: every 100× more data buys one more correct digit.',
              'Seçmə ortası ilə həqiqi orta qiymət arasındakı fərq təxminən 1/√N kimi azalır: məlumatı 100 dəfə artırmaq düzgün rəqəmlərin sayını təxminən bir vahid artırır. Qırıq xətt bu ideal sürəti göstərir.')}</p>
            <ErrorPlot history={history} color={color} />
            <MathToggle>
              <p>{L('Law of large numbers: ', 'Böyük ədədlər qanunu: ')}<Tex>{'\\bar X_N \\xrightarrow{\\;a.s.\\;} E[X]'}</Tex>{L('. If the variance is finite, the typical error is the standard error', '. Dispersiya sonludursa, tipik xəta standart xətaya bərabərdir')}</p>
              <Tex block>{'\\operatorname{SE}(\\bar X_N)=\\frac{\\sigma}{\\sqrt N}'}</Tex>
              <p>{L('so on log–log axes the error falls along a line of slope −½ (dashed). When the variance is infinite (t with k ≤ 2, F with d₂ ≤ 4) the average still converges if the mean exists, but far more slowly and erratically; when even the mean does not exist (t(1), Cauchy) it never settles at all. Try it.',
                'Ona görə də loqarifmik oxlarda xəta meyli −½ olan düz xətt (qırıq xətt) boyunca azalır. Dispersiya sonsuz olduqda (k ≤ 2 olan t, d₂ ≤ 4 olan F) orta qiymət mövcuddursa, ortalama yenə ona yaxınlaşır, amma çox yavaş və “sıçrayışlarla”. Orta qiymətin özü belə mövcud olmadıqda (t(1), yəni Koşi paylanması) ortalama heç vaxt sabitləşmir. Özünüz yoxlayın: t paylanmasını seçib k = 1 qoyun.')}</p>
            </MathToggle>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={<>{L('Empirical vs. theoretical', 'Empirik və nəzəri')} <span className="font-normal text-muted">{dist.label}</span></>}>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="pb-2 font-medium">{L('Characteristic', 'Xarakteristika')}</th>
                  <th className="pb-2 text-right font-medium">{L('Theory', 'Nəzəri')}</th>
                  <th className="pb-2 text-right font-medium">{L('Sample', 'Seçmə')}</th>
                  <th className="pb-2 text-right font-medium">{L('|Error|', '|Xəta|')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <Row name={L('Mean', 'Orta qiymət')} term="mean" theo={theo.mean} emp={m?.mean} />
                <Row name={L('Variance', 'Dispersiya')} term="variance" theo={theo.variance} emp={m?.variance} />
                <Row name={L('Skewness', 'Asimmetriya')} term="skewness" theo={theo.skewness} emp={m?.skewness} />
                <Row name={L('Ex. kurtosis', 'Ekssess')} term="excess kurtosis" theo={theo.exKurtosis} emp={m?.exKurtosis} />
              </tbody>
            </table>
            <p className="mt-3 text-xs leading-snug text-muted">
              {L('Higher moments converge more slowly: skewness and kurtosis depend on cubes and fourth powers, so a single extreme value moves them a lot.',
                'Yüksək tərtibli momentlər daha yavaş yaxınlaşır: asimmetriya və ekssess kublardan və dördüncü dərəcələrdən asılıdır, ona görə tək bir ekstremal qiymət onları xeyli dəyişə bilər. Nəzəri qiymət ∞ və ya təyin olunmayıbsa, seçmə qiyməti heç vaxt sabitləşmir.')}
            </p>
          </Card>

          <Card title={<><Term term="q-q plot">{L('Q-Q plot', 'Q-Q qrafiki')}</Term></>}>
            <p className="-mt-1 mb-2 text-sm text-ink-2">{L('Dots on the diagonal mean the sample’s quantiles match the theory’s.', 'Nöqtələr diaqonal üzərindədirsə, seçmənin kvantilləri nəzəri kvantillərlə üst-üstə düşür, yəni seçmə həqiqətən bu paylanmadandır.')}</p>
            <QQPlot points={progress?.qq ?? []} dist={dist} color={color} />
          </Card>

          <Card title={<><Term term="kolmogorov–smirnov">{L('Kolmogorov–Smirnov', 'Kolmoqorov–Smirnov')}</Term> {L('check', 'yoxlaması')}</>}>
            {progress?.ks ? (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <Mini label="D" value={fmt(progress.ks.D, 4)} />
                  <Mini label={L('D crit (5%)', 'D kritik (5%)')} value={fmt(1.358 / Math.sqrt(n), 4)} />
                  <Mini label={L('p-value', 'p-qiymət')} value={fmtP(progress.ks.p)} />
                </div>
                <p className="mt-3 text-sm text-ink-2">
                  {progress.ks.p > 0.05
                    ? L('The largest gap between the sample’s cumulative curve and the theory is small: no evidence of a mismatch.', 'Seçmənin empirik paylanma funksiyası ilə nəzəri funksiya arasındakı ən böyük fərq kiçikdir: uyğunsuzluğa dair heç bir sübut yoxdur. Seçmə həqiqətən bu paylanmadan gəlir.')
                    : L('The gap is larger than chance would usually produce. With the correct recipe this happens about 5% of the time — try another seed.', 'Fərq adətən təsadüfün yaratdığından böyükdür. Resept düzgün olsa belə, bu halların təxminən 5%-ində baş verir (bu, α = 0,05-in mənasıdır) — başqa toxumla yoxlayın.')}
                </p>
                <MathToggle>
                  <Tex block>{'D_N=\\sup_x\\,\\lvert F_N(x)-F(x)\\rvert,\\qquad P(\\sqrt N D_N>\\lambda)\\to 2\\sum_{j\\ge1}(-1)^{j-1}e^{-2j^2\\lambda^2}'}</Tex>
                  <p>{L('p-value from the Kolmogorov limit distribution with Stephens’ small-sample correction λ = (√N + 0.12 + 0.11/√N)·D.', 'p-qiymət Kolmoqorovun limit paylanmasından, Stefensin kiçik seçmə düzəlişi ilə hesablanır: λ = (√N + 0.12 + 0.11/√N)·D.')}</p>
                </MathToggle>
              </>
            ) : <p className="text-sm text-muted">{L('Press Start to collect samples.', 'Seçmə toplamaq üçün “Başlat” düyməsini basın.')}</p>}
          </Card>
        </div>
      </div>
    </div>
  )
}

function Row({ name, term, theo, emp }: { name: string; term: string; theo: MomentValue; emp?: number }) {
  const t = momentNumber(theo)
  const err = emp !== undefined && Number.isFinite(t) && Number.isFinite(emp) ? Math.abs(emp - t) : NaN
  return (
    <tr>
      <td className="py-2 text-ink"><Term term={term}>{name}</Term></td>
      <td className="py-2 text-right"><MomentText m={theo} digits={3} /></td>
      <td className="num py-2 text-right">{emp !== undefined && Number.isFinite(emp) ? fmt(emp, 3) : '—'}</td>
      <td className="num py-2 text-right text-muted">{Number.isFinite(err) ? fmt(err, 3) : '—'}</td>
    </tr>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-2 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>
      <div className="num text-sm">{value}</div>
    </div>
  )
}

function QQPlot({ points, dist, color }: { points: [number, number][]; dist: ReturnType<typeof make>; color: string }) {
  const [ref, { width }] = useSize<HTMLDivElement>()
  const size = Math.max(200, Math.min(width, 340))
  const pad = 30
  const lo = dist.quantile(0.01), hi = dist.quantile(0.99)
  const x = d3.scaleLinear().domain([lo, hi]).range([pad, size - 8])
  const y = d3.scaleLinear().domain([lo, hi]).range([size - pad, 8])
  const pts = points.filter(([a, b]) => a >= lo && a <= hi && b >= lo && b <= hi)
  const { L } = useLang()
  return (
    <div ref={ref}>
      <svg width={size} height={size} role="img" aria-label={L('Q-Q plot of sample against theoretical quantiles', 'Seçmə kvantillərinin nəzəri kvantillərə qarşı Q-Q qrafiki')}>
        <rect x={pad} y={8} width={size - pad - 8} height={size - pad - 8} fill="none" stroke="var(--line)" />
        <line x1={x(lo)} y1={y(lo)} x2={x(hi)} y2={y(hi)} stroke="var(--muted)" strokeDasharray="4 4" />
        {pts.map(([a, b], i) => <circle key={i} cx={x(a)} cy={y(b)} r={2.4} fill={color} opacity={0.75} />)}
        <text x={(size + pad) / 2} y={size - 6} textAnchor="middle" fontSize={10} fill="var(--muted)">{L('theoretical quantile', 'nəzəri kvantil')}</text>
        <text transform={`translate(10,${size / 2}) rotate(-90)`} textAnchor="middle" fontSize={10} fill="var(--muted)">{L('sample quantile', 'seçmə kvantili')}</text>
      </svg>
    </div>
  )
}

function ErrorPlot({ history, color }: { history: { n: number; errMean: number }[]; color: string }) {
  const [ref, { width }] = useSize<HTMLDivElement>()
  const w = Math.max(300, width)
  const h = 200
  const m = { l: 48, r: 12, t: 10, b: 28 }
  const pts = history.filter((d) => d.errMean > 0 && Number.isFinite(d.errMean))
  const { L } = useLang()
  if (pts.length < 2) return <div ref={ref} className="flex h-[200px] items-center justify-center text-sm text-muted">{L('The error curve appears as samples arrive.', 'Xəta əyrisi seçmə toplandıqca görünəcək.')}</div>
  const x = d3.scaleLog().domain([10, Math.max(100, pts[pts.length - 1].n)]).range([m.l, w - m.r])
  const ys = pts.map((d) => d.errMean)
  const y = d3.scaleLog().domain([Math.max(1e-5, d3.min(ys)! / 3), d3.max(ys)! * 3]).range([h - m.b, m.t]).clamp(true)
  // reference slope −1/2 through the first point
  const c = pts[0].errMean * Math.sqrt(pts[0].n)
  const ref1 = (n: number) => c / Math.sqrt(n)
  const line = d3.line<{ n: number; errMean: number }>().x((d) => x(d.n)).y((d) => y(d.errMean))
  return (
    <div ref={ref}>
      <svg width={w} height={h} role="img" aria-label={L('Absolute error of the sample mean versus N on log-log axes', 'Seçmə ortasının mütləq xətasının N-dən asılılığı (loqarifmik oxlar)')}>
        {x.ticks(4).map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={m.t} y2={h - m.b} stroke="var(--line)" strokeDasharray="2 4" />
            <text x={x(t)} y={h - 10} textAnchor="middle" fontSize={10} className="num" fill="var(--muted)">{d3.format('~s')(t)}</text>
          </g>
        ))}
        {y.ticks(6).filter((t) => Math.abs(Math.log10(t) - Math.round(Math.log10(t))) < 1e-9).map((t) => (
          <text key={t} x={m.l - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={10} className="num" fill="var(--muted)">{d3.format('.0e')(t)}</text>
        ))}
        <line x1={x(x.domain()[0])} y1={y(ref1(x.domain()[0]))} x2={x(x.domain()[1])} y2={y(ref1(x.domain()[1]))} stroke="var(--muted)" strokeDasharray="5 4" />
        <path d={line(pts) ?? ''} fill="none" stroke={color} strokeWidth={2} />
        <text x={w - m.r} y={m.t + 10} textAnchor="end" fontSize={10} fill="var(--muted)">{L('|sample mean − true mean| vs N', '|seçmə ortası − həqiqi orta| və N')}</text>
      </svg>
    </div>
  )
}
