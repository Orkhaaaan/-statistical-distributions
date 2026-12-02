import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import * as d3 from 'd3'
import { boxMuller, mulberry32 } from '../../math/rng'
import { chisq, fisherF, normal, studentT } from '../../math'
import type { Distribution } from '../../math/types'
import { useSize, useTweened } from '../../lib/hooks'
import { COLOR } from '../../theme'
import { Tex } from '../../components/ui'
import { useLang } from '../../i18n'

const H = 400
const M = { l: 24, r: 24, t: 40, b: 40 }

/** Cycle through a list of values while `active`. */
function useCycle<T>(values: T[], ms: number, active: boolean): T {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!active || reduce) { setI(reduce ? values.length - 1 : 0); return }
    setI(0)
    const t = setInterval(() => setI((v) => (v + 1) % values.length), ms)
    return () => clearInterval(t)
  }, [active, ms, values.length, reduce])
  return values[i]
}

const z = boxMuller(mulberry32(31))
const ZS = Array.from({ length: 70 }, () => z())

/**
 * The sticky visual of the origin story. `step`:
 * 0 one Normal number · 1 square it · 2 add k squares = χ² · 3 Normal ÷ √(χ²/k) = t · 4 ratio of χ²'s = F
 */
export function StoryStage({ step }: { step: number }) {
  const [ref, { width }] = useSize<HTMLDivElement>()
  const reduce = useReducedMotion()
  const { L } = useLang()
  const w = Math.max(300, width)
  const innerW = w - M.l - M.r
  const innerH = H - M.t - M.b

  // step 0: dots arrive one by one
  const [count, setCount] = useState(1)
  useEffect(() => {
    if (step > 1) return
    if (reduce) { setCount(ZS.length); return }
    setCount(1)
    const t = setInterval(() => setCount((c) => (c >= ZS.length ? c : c + 1)), 160)
    return () => clearInterval(t)
  }, [step === 0 || step === 1, reduce]) // eslint-disable-line react-hooks/exhaustive-deps

  const k = useCycle([1, 2, 3, 5, 10], 1700, step === 2)
  const tk = useCycle([1, 2, 4, 10, 30], 1700, step === 3)
  const fp = useCycle<[number, number]>([[1, 5], [3, 10], [6, 20], [12, 40], [30, 60]], 1700, step === 4)

  const domainTarget = step === 0 ? [-4, 4] : step === 1 ? [0, 9] : step === 2 ? [0, 22] : step === 3 ? [-5, 5] : [0, 4.5]
  const [d0, d1] = useTweened(domainTarget, 700)
  const [kk] = useTweened([k], 600)
  const [tkk] = useTweened([tk], 600)
  const [f1, f2] = useTweened(fp, 600)

  const x = d3.scaleLinear().domain([d0, d1]).range([0, innerW])

  // main curve per step
  const curve: { dist: Distribution; color: string } | null = useMemo(() => {
    if (step === 0) return { dist: normal(0, 1), color: COLOR.normal }
    if (step === 1) return { dist: chisq(1), color: COLOR.chisq }
    if (step === 2) return { dist: chisq(kk), color: COLOR.chisq }
    if (step === 3) return { dist: studentT(tkk), color: COLOR.t }
    return { dist: fisherF(f1, f2), color: COLOR.f }
  }, [step, kk, tkk, f1, f2])

  const yMax = step === 0 ? 0.45 : step === 1 ? 1.0 : step === 2 ? Math.max(0.17, Math.min(0.5, chisq(kk).pdf(Math.max(kk - 2, 0.6)) * 1.15)) : step === 3 ? 0.45 : 1.1
  const y = d3.scaleLinear().domain([0, yMax]).range([innerH, 0])
  const pts = useMemo(() => {
    if (!curve) return []
    const out: [number, number][] = []
    const lo = Math.max(d0, curve.dist.support[0])
    for (let i = 0; i <= 300; i++) {
      const xx = lo + ((d1 - lo) * i) / 300
      const v = curve.dist.pdf(xx === 0 ? 1e-6 : xx)
      out.push([xx, Number.isFinite(v) ? Math.min(v, yMax * 1.3) : yMax * 1.3])
    }
    return out
  }, [curve, d0, d1, yMax])
  const line = d3.line<[number, number]>().x((p) => x(p[0])).y((p) => y(p[1]))
  const area = d3.area<[number, number]>().x((p) => x(p[0])).y0(innerH).y1((p) => y(p[1]))

  // dot plot of the Normal draws (step 0) → their squares (step 1)
  const dots = useMemo(() => {
    const vals = ZS.slice(0, count).map((v) => (step === 1 ? v * v : v))
    const binW = step === 1 ? 0.25 : 0.25
    const stack = new Map<number, number>()
    return vals.map((v, i) => {
      const b = Math.round(v / binW)
      const h = stack.get(b) ?? 0
      stack.set(b, h + 1)
      return { i, v, src: ZS[i], level: h }
    })
  }, [count, step])
  const maxLevel = dots.reduce((m, d) => Math.max(m, d.level), 0)
  const spacing = Math.min(11, (innerH - 12) / (maxLevel + 1))

  const normalRef = step === 3 ? normal(0, 1) : null
  const nPts = normalRef ? d3.range(-5, 5.01, 0.05).map((v) => [v, normalRef.pdf(v)] as [number, number]) : []

  const eq =
    step === 0 ? 'Z \\sim N(0,1)'
      : step === 1 ? 'Z^2 \\sim \\chi^2(1)'
        : step === 2 ? `${k === 1 ? 'Z_1^2' : k === 2 ? 'Z_1^2+Z_2^2' : k === 3 ? 'Z_1^2+Z_2^2+Z_3^2' : `Z_1^2+\\cdots+Z_{${k}}^2`} \\sim \\chi^2(${k})`
          : step === 3 ? `\\dfrac{Z}{\\sqrt{V/${tk}}} \\sim t(${tk})`
            : `\\dfrac{U/${fp[0]}}{V/${fp[1]}} \\sim F(${fp[0]},\\,${fp[1]})`

  return (
    <div ref={ref} className="w-full">
      <div className="mb-2 h-12 text-center text-xl" style={{ color: curve?.color }}>
        <Tex>{eq}</Tex>
      </div>
      <svg width={w} height={H} role="img" aria-label={L('Animated construction of the distributions', 'Paylanmaların animasiyalı qurulması')}>
        <g transform={`translate(${M.l},${M.t})`}>
          <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="var(--muted)" />
          {x.ticks(8).map((t) => (
            <text key={t} x={x(t)} y={innerH + 18} textAnchor="middle" fontSize={11} className="num" fill="var(--muted)">{t}</text>
          ))}
          {normalRef && <path d={line(nPts) ?? ''} fill="none" stroke={COLOR.normal} strokeWidth={2} strokeDasharray="6 5" />}
          {curve && (
            <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
              <path d={area(pts) ?? ''} fill={curve.color} opacity={step <= 1 ? 0.06 : 0.12} />
              <path d={line(pts) ?? ''} fill="none" stroke={curve.color} strokeWidth={step <= 1 ? 2 : 3} strokeDasharray={step === 0 ? '0' : undefined} />
            </motion.g>
          )}
          {step <= 1 &&
            dots.map((d) => (
              <motion.circle
                key={d.i}
                r={5}
                initial={{ cx: x(d.src), cy: -30, opacity: 0 }}
                animate={{ cx: x(d.v), cy: innerH - 6 - d.level * spacing, opacity: 1, fill: step === 1 ? COLOR.chisq : COLOR.normal }}
                transition={{ duration: reduce ? 0 : 0.7, ease: 'easeOut' }}
                stroke="var(--surface)"
                strokeWidth={1.5}
              />
            ))}
          {step === 3 && (
            <g fontSize={12}>
              <text x={innerW - 4} y={14} textAnchor="end" fill={COLOR.t}>t({tk}) — {L('fatter tails', 'qalın quyruqlar')}</text>
              <text x={innerW - 4} y={32} textAnchor="end" fill={COLOR.normal}>{L('Normal (dashed)', 'Normal (qırıq xətt)')}</text>
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}
