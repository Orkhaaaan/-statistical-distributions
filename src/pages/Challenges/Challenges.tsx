import { useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { make } from '../../math'
import { DistChart, type RegionSpec, type VLineSpec, type BandSpec } from '../../charts/DistChart'
import { Button, Card, PageHeader, Segmented, Swatch } from '../../components/ui'
import { COLOR, REJECT } from '../../theme'
import { useLocalStorage } from '../../lib/hooks'
import { check, courseProblems, LEVEL_NAME, parseAnswer, randomProblem, type Level, type Problem } from './problems'
import { useLang } from '../../i18n'
import { Rich } from './Rich'

interface Progress {
  solved: string[]
  attempts: Record<string, number>
  infinite: { solved: number; streak: number; best: number }
}
const EMPTY: Progress = { solved: [], attempts: {}, infinite: { solved: 0, streak: 0, best: 0 } }

const LEVEL_COLOR: Record<Level, string> = { Easy: 'var(--c-good)', Medium: 'var(--c-f)', Hard: 'var(--c-reject)' }
const newSeed = () => Math.floor(Math.random() * 1_000_000)

export default function Challenges() {
  const { L, T } = useLang()
  const course = useMemo(() => courseProblems(), [])
  const [progress, setProgress] = useLocalStorage<Progress>('challenges-progress-v1', EMPTY)
  const [mode, setMode] = useState<'course' | 'infinite'>('course')
  const [idx, setIdx] = useState(() => Math.max(0, course.findIndex((p) => !progress.solved.includes(p.id))))
  const [seed, setSeed] = useState(newSeed)
  const [seedInput, setSeedInput] = useState('')

  const solvedCount = course.filter((p) => progress.solved.includes(p.id)).length
  const infiniteProblem = useMemo(() => randomProblem(seed), [seed])
  const problem = mode === 'course' ? course[idx] : infiniteProblem

  const onAttempt = (p: Problem, correct: boolean) => {
    setProgress((prev) => {
      const next: Progress = {
        solved: prev.solved,
        attempts: { ...prev.attempts, [p.id]: (prev.attempts[p.id] ?? 0) + 1 },
        infinite: { ...prev.infinite },
      }
      if (correct && !prev.solved.includes(p.id)) {
        next.solved = [...prev.solved, p.id]
        if (mode === 'infinite') {
          const streak = prev.infinite.streak + 1
          next.infinite = { solved: prev.infinite.solved + 1, streak, best: Math.max(prev.infinite.best, streak) }
        }
      }
      if (!correct && mode === 'infinite') next.infinite.streak = 0
      return next
    })
  }

  const reset = () => {
    if (window.confirm(L('Reset all challenge progress? This clears solved problems and your streak.', 'Bütün irəliləyiş sıfırlansın? Həll olunmuş tapşırıqlar və ardıcıl düzgün cavablar seriyası silinəcək.'))) setProgress(EMPTY)
  }

  const loadSeed = (e: FormEvent) => {
    e.preventDefault()
    const s = Number.parseInt(seedInput, 10)
    if (Number.isFinite(s) && s >= 0) setSeed(s)
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader
        kicker={L('Practice', 'Təcrübə')}
        title={L('Ten problems, from a first critical value to a real ML decision.', 'On tapşırıq: ilk kritik qiymətdən real maşın öyrənməsi qərarına qədər.')}
        lead={L('Type a number, check it, ask for a hint if you are stuck. Every answer is computed live by the same math engine that powers the rest of the app, and every solution comes with a picture.',
          'Cavabı ədəd şəklində yazın və “Yoxla” düyməsini basın. Çətinlik çəkirsinizsə, ipucuna baxın. Hər cavab tətbiqin qalan hissəsini işlədən eyni riyazi mühərrik tərəfindən canlı hesablanır, hər həllin isə addım-addım izahı və qrafiki var.')}
      />

      {/* -------- progress */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[240px] flex-1">
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="font-medium text-ink">{L('Course progress', 'Kurs üzrə irəliləyiş')}</span>
              <span className="num text-ink-2">{solvedCount} / {course.length}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={course.length} aria-valuenow={solvedCount} aria-label={L('Course problems solved', 'Həll olunmuş kurs tapşırıqları')}>
              <motion.div className="h-full rounded-full" style={{ background: COLOR.t }} initial={false} animate={{ width: `${(solvedCount / course.length) * 100}%` }} transition={{ duration: 0.4 }} />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <Mini label={L('Infinite solved', 'Sonsuz rejimdə həll')} value={progress.infinite.solved} />
            <Mini label={L('Streak', 'Seriya')} value={progress.infinite.streak} />
            <Mini label={L('Best streak', 'Ən yaxşı seriya')} value={progress.infinite.best} />
          </div>
          <Button variant="ghost" onClick={reset}>{L('Reset progress', 'İrəliləyişi sıfırla')}</Button>
        </div>
      </Card>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Segmented<'course' | 'infinite'>
          label={L('Problem set', 'Tapşırıq dəsti')}
          value={mode}
          onChange={setMode}
          options={[{ value: 'course', label: L('Course set (10)', 'Kurs tapşırıqları (10)') }, { value: 'infinite', label: L('Infinite mode', 'Sonsuz rejim') }]}
        />
        {mode === 'infinite' && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-ink-2">{L('Seed', 'Toxum (seed)')} <span className="num text-ink">{seed}</span></span>
            <Button onClick={() => setSeed(newSeed())}>{L('New problem', 'Yeni tapşırıq')}</Button>
            <form onSubmit={loadSeed} className="flex items-center gap-2">
              <label htmlFor="seed-in" className="text-muted">{L('Load seed', 'Toxumu yüklə')}</label>
              <input id="seed-in" inputMode="numeric" value={seedInput} onChange={(e) => setSeedInput(e.target.value)}
                className="num w-28 rounded-lg border border-line bg-surface px-2 py-1.5 text-ink" placeholder={L('e.g. 4242', 'məs. 4242')} />
              <Button variant="ghost" type="submit">{L('Go', 'Aç')}</Button>
            </form>
          </div>
        )}
      </div>

      <div className={`grid gap-6 ${mode === 'course' ? 'lg:grid-cols-[260px_minmax(0,1fr)]' : ''}`}>
        {mode === 'course' && (
          <nav aria-label={L('Problems', 'Tapşırıqlar')}>
            <ol className="space-y-1.5">
              {course.map((p, i) => {
                const done = progress.solved.includes(p.id)
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setIdx(i)}
                      aria-current={i === idx ? 'step' : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${i === idx ? 'border-line bg-surface' : 'border-transparent hover:bg-surface-2'}`}
                    >
                      <span className={`num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${done ? 'text-white' : 'border border-line text-muted'}`} style={done ? { background: 'var(--c-good)' } : undefined}>
                        {done ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 12l5 5L20 7" /></svg> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-ink">{T(p.title)}</span>
                        <span className="flex items-center gap-1.5 text-[11px] text-muted"><Swatch color={LEVEL_COLOR[p.level]} className="!h-1.5 !w-1.5" />{T(LEVEL_NAME[p.level])} · {T(p.topic)}</span>
                      </span>
                      {done && <span className="sr-only">{L('solved', 'həll olunub')}</span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
        )}

        <div className="min-w-0">
          <ProblemPanel
            key={problem.id}
            problem={problem}
            number={mode === 'course' ? idx + 1 : undefined}
            alreadySolved={progress.solved.includes(problem.id)}
            onAttempt={(ok) => onAttempt(problem, ok)}
          />
          <div className="mt-4 flex justify-between">
            {mode === 'course' ? (
              <>
                <Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>{L('Previous', 'Əvvəlki')}</Button>
                <Button variant="ghost" disabled={idx === course.length - 1} onClick={() => setIdx(idx + 1)}>{L('Next problem', 'Növbəti tapşırıq')}</Button>
              </>
            ) : (
              <span className="text-xs text-muted">{L('Share the seed with a classmate: the same seed always produces the same problem.', 'Toxumu (seed) qrup yoldaşınızla paylaşın: eyni toxum həmişə eyni tapşırığı yaradır, beləliklə cavabları müqayisə edə bilərsiniz.')}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="num text-lg text-ink">{value}</div>
    </div>
  )
}

function ProblemPanel({ problem, number, alreadySolved, onAttempt }: { problem: Problem; number?: number; alreadySolved: boolean; onAttempt: (correct: boolean) => void }) {
  const { L, T } = useLang()
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<'idle' | 'right' | 'wrong' | 'invalid'>(alreadySolved ? 'right' : 'idle')
  const [tries, setTries] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [showSolution, setShowSolution] = useState(false)

  const color = COLOR[problem.chart.family]
  const revealed = status === 'right' || showSolution

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = parseAnswer(input)
    if (Number.isNaN(v)) { setStatus('invalid'); return }
    const ok = check(problem, v)
    setTries((t) => t + 1)
    setStatus(ok ? 'right' : 'wrong')
    onAttempt(ok)
  }

  return (
    <Card accent={color}>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {number && <span className="num text-muted">{L('Problem', 'Tapşırıq')} {number}</span>}
        <span className="rounded-full px-2 py-0.5 font-medium" style={{ color: LEVEL_COLOR[problem.level], background: `color-mix(in srgb, ${LEVEL_COLOR[problem.level]} 12%, transparent)` }}>{T(LEVEL_NAME[problem.level])}</span>
        <span className="text-muted">{T(problem.topic)}</span>
      </div>
      <h2 className="mb-3 text-2xl font-semibold text-ink">{T(problem.title)}</h2>
      <p className="text-[16px] leading-relaxed text-ink"><Rich text={T(problem.statement)} /></p>

      <form onSubmit={submit} className="mt-5 flex flex-wrap items-center gap-3">
        <label htmlFor={`ans-${problem.id}`} className="font-display text-lg text-ink-2">{T(problem.ask)}</label>
        <input
          id={`ans-${problem.id}`}
          value={input}
          onChange={(e) => { setInput(e.target.value); if (status === 'invalid') setStatus('idle') }}
          inputMode="decimal"
          autoComplete="off"
          aria-describedby={`fb-${problem.id}`}
          className="num w-40 rounded-lg border border-line bg-surface px-3 py-2 text-ink"
          placeholder={L('your answer', 'cavabınız')}
        />
        <Button type="submit">{L('Check', 'Yoxla')}</Button>
        <Button variant="ghost" onClick={() => setShowHint((h) => !h)}>{showHint ? L('Hide hint', 'İpucunu gizlət') : L('Hint', 'İpucu')}</Button>
        <Button variant="ghost" onClick={() => setShowSolution((s) => !s)}>{showSolution ? L('Hide solution', 'Həlli gizlət') : L('Show solution', 'Həlli göstər')}</Button>
      </form>

      <div id={`fb-${problem.id}`} aria-live="polite" className="mt-3 min-h-[1.5rem] text-sm">
        {status === 'right' && <span style={{ color: 'var(--c-good)' }}>{L('Correct. The exact value is', 'Düzdür! Dəqiq qiymət:')} <span className="num">{problem.answer.toPrecision(6)}</span>.</span>}
        {status === 'wrong' && <span style={{ color: REJECT }}>{tries >= 2 ? L('Not quite: try the hint, or open the solution.', 'Hələ düz deyil. İpucuna baxın və ya həlli açın.') : L('Not quite. Check your arithmetic and try again.', 'Hələ düz deyil. Hesablamalarınızı yoxlayın və yenidən cəhd edin.')}</span>}
        {status === 'invalid' && <span className="text-muted">{L('Please enter a number, e.g. 2.228 or 0.035.', 'Zəhmət olmasa ədəd daxil edin, məsələn 2.228 və ya 0,035.')}</span>}
      </div>

      <AnimatePresence initial={false}>
        {showHint && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink-2">
            <span className="font-medium text-ink">{L('Hint. ', 'İpucu. ')}</span>{T(problem.hint)}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-5">
        <ProblemChart problem={problem} revealed={revealed} />
        <p className="mt-2 text-sm text-ink-2">{revealed ? T(problem.explain) : L('The picture fills in once you solve the problem or open the solution.', 'Tapşırığı həll etdikdən və ya həlli açdıqdan sonra qrafikdə cavab işarələnəcək.')}</p>
      </div>

      <AnimatePresence initial={false}>
        {showSolution && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-5 rounded-xl border border-line bg-surface-2 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{L('Step-by-step solution', 'Addım-addım həll')}</p>
              <ol className="space-y-2.5 text-[15px] leading-relaxed text-ink-2">
                {problem.steps.map((s, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex gap-3">
                    <span className="num mt-0.5 shrink-0 text-xs text-muted">{i + 1}.</span>
                    <span className="min-w-0 overflow-x-auto"><Rich text={T(s)} /></span>
                  </motion.li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

function ProblemChart({ problem, revealed }: { problem: Problem; revealed: boolean }) {
  const { L, T } = useLang()
  const { chart } = problem
  const dist = useMemo(() => make(chart.family, chart.params), [chart.family, chart.params])
  const color = COLOR[chart.family]
  const marks = chart.marks ?? []

  const domain = useMemo<[number, number]>(() => {
    let [lo, hi] = dist.plotRange()
    const xs = marks.map((m) => m.x).concat(chart.band ?? [])
    if (chart.family === 't') {
      const m = Math.max(4.2, ...xs.map((x) => Math.abs(x) * 1.2))
      return [-m, m]
    }
    for (const x of xs) { if (x > hi * 0.95) hi = x * 1.15; if (x < lo) lo = x }
    return [lo, hi]
  }, [dist, marks, chart.band, chart.family])

  const regions: RegionSpec[] = revealed ? (chart.shade ?? []).map(([from, to]) => ({ from, to, color: REJECT, opacity: 0.4 })) : []
  const vlines: VLineSpec[] = revealed ? marks.map((m) => ({ x: m.x, label: T(m.label), color: 'var(--ink)', dashed: true })) : []
  const bands: BandSpec[] = revealed && chart.band ? [{ from: chart.band[0], to: chart.band[1], color, opacity: 0.12 }] : []

  return (
    <DistChart
      ariaLabel={L(`Density of ${dist.label}${revealed ? ' with the solution marked' : ''}`, `${dist.label} paylanmasının sıxlıq funksiyası${revealed ? ', həll işarələnib' : ''}`)}
      curves={[{ id: 'main', dist, color, width: 2.5, fillOpacity: 0.06 }]}
      xDomain={domain}
      regions={regions}
      vlines={vlines}
      bands={bands}
      height={260}
    />
  )
}
