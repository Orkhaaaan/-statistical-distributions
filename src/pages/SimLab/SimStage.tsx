import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import * as d3 from 'd3'
import type { Distribution } from '../../math/types'
import type { Recipe, SimFamily } from '../../sim/protocol'
import { useSize } from '../../lib/hooks'
import { fmtShort } from '../../lib/format'
import { COLOR } from '../../theme'
import { useLang } from '../../i18n'

const H = 470
const M = { left: 44, right: 16 }
const STRIP_Y = 46
const MIX_Y = 118
const CHART_TOP = 150
const CHART_BOTTOM = H - 32
const MAX_ACTIVE = 14

interface Active { r: Recipe; born: number }

/**
 * The "rain" stage: Normal ingredients appear on the top strip at their actual values,
 * fly together into the transformation, and the result drops into the histogram,
 * which grows under the exact theoretical curve.
 */
export function SimStage({
  family, params, dist, domain, counts, n, recipes, speed,
}: {
  family: SimFamily; params: number[]; dist: Distribution; domain: [number, number]
  counts: number[]; n: number; recipes: Recipe[]; speed: number
}) {
  const [ref, { width }] = useSize<HTMLDivElement>()
  const reduce = useReducedMotion()
  const { L } = useLang()
  const w = Math.max(320, width)
  const innerW = w - M.left - M.right
  const color = COLOR[family]
  const dur = reduce ? 0 : Math.max(0.55, 1.7 - Math.log10(speed) * 0.55)

  // ---- active drops
  const [active, setActive] = useState<Active[]>([])
  const seen = useRef(new Set<number>())
  useEffect(() => {
    if (reduce || recipes.length === 0) return
    const now = performance.now()
    setActive((prev) => {
      const alive = prev.filter((a) => now - a.born < dur * 1000 + 200)
      for (const r of recipes) {
        if (seen.current.has(r.id) || alive.length >= MAX_ACTIVE) continue
        seen.current.add(r.id)
        alive.push({ r, born: now })
      }
      return alive
    })
  }, [recipes, reduce, dur])
  useEffect(() => {
    if (active.length === 0) return
    const t = setTimeout(() => setActive((prev) => prev.filter((a) => performance.now() - a.born < dur * 1000 + 200)), dur * 1000 + 250)
    return () => clearTimeout(t)
  }, [active, dur])
  useEffect(() => { if (n === 0) { seen.current.clear(); setActive([]) } }, [n])

  // ---- scales
  const xz = useMemo(() => d3.scaleLinear().domain([-3.6, 3.6]).range([0, innerW]), [innerW])
  const x = useMemo(() => d3.scaleLinear().domain(domain).range([0, innerW]), [domain, innerW])
  const bins = counts.length
  const bw = (domain[1] - domain[0]) / bins
  const density = counts.map((c) => (n > 0 ? c / (n * bw) : 0))

  // y scale from the theoretical curve (robust to the spike at 0)
  const curve = useMemo(() => {
    const pts: [number, number][] = []
    for (let i = 0; i <= 300; i++) {
      const xx = domain[0] + ((domain[1] - domain[0]) * i) / 300
      pts.push([xx, dist.pdf(xx <= 0 && dist.support[0] === 0 ? 1e-9 : xx)])
    }
    return pts
  }, [dist, domain])
  const ymax = useMemo(() => {
    const med = dist.quantile(0.5)
    const cap = 3 * dist.pdf(med)
    const m = Math.max(...curve.map((p) => (Number.isFinite(p[1]) ? p[1] : 0)))
    return Math.min(m, cap) * 1.12
  }, [curve, dist])
  const y = d3.scaleLinear().domain([0, ymax]).range([CHART_BOTTOM, CHART_TOP])
  const clampY = (v: number) => y(Math.min(v, ymax * 1.05))
  const line = d3.line<[number, number]>().x((d) => x(d[0])).y((d) => clampY(Number.isFinite(d[1]) ? d[1] : ymax))

  const sumSq = (k: number) =>
    k === 1 ? 'Z₁²' : k === 2 ? 'Z₁² + Z₂²' : k === 3 ? 'Z₁² + Z₂² + Z₃²' : `Z₁² + Z₂² + … + Z${sub(k)}²`
  const formula = family === 'chisq'
    ? sumSq(params[0])
    : family === 't'
      ? `Z ÷ √( (${sumSq(params[0])}) / ${params[0]} )`
      : L(`( χ² from ${params[0]} Normals ) / ${params[0]}  ÷  ( χ² from ${params[1]} Normals ) / ${params[1]}`, `( ${params[0]} Normaldan χ² ) / ${params[0]}  ÷  ( ${params[1]} Normaldan χ² ) / ${params[1]}`)

  return (
    <div ref={ref} className="w-full">
      <svg width={w} height={H} role="img" aria-label={L(`Simulation: Normal samples being transformed into ${dist.label}`, `Simulyasiya: Normal ədədlər ${dist.label} paylanmasına çevrilir`)}>
        <g transform={`translate(${M.left},0)`}>
          {/* Normal strip */}
          <text x={0} y={14} fontSize={11} fill="var(--muted)">{L('Ingredients: standard Normals Z ~ N(0, 1)', 'Tərkib hissələri: standart Normal ədədlər Z ~ N(0, 1)')}</text>
          <path
            d={d3.area<number>().x((v) => xz(v)).y0(STRIP_Y + 10).y1((v) => STRIP_Y + 10 - 26 * Math.exp(-v * v / 2))(d3.range(-3.6, 3.61, 0.1)) ?? ''}
            fill="var(--c-normal)" opacity={0.13}
          />
          <line x1={0} x2={innerW} y1={STRIP_Y + 10} y2={STRIP_Y + 10} stroke="var(--line)" />
          {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
            <text key={t} x={xz(t)} y={STRIP_Y + 24} textAnchor="middle" fontSize={9} className="num" fill="var(--muted)">{t}</text>
          ))}
          {/* transformation */}
          <text x={innerW / 2} y={MIX_Y - 12} textAnchor="middle" fontSize={12.5} className="num" fill={color}>{formula}</text>
          <line x1={innerW * 0.15} x2={innerW * 0.85} y1={MIX_Y} y2={MIX_Y} stroke={color} strokeOpacity={0.25} strokeDasharray="3 4" />

          {/* histogram */}
          {density.map((d, i) => (
            <rect key={i} x={x(domain[0] + i * bw) + 0.5} width={Math.max(0, x(domain[0] + (i + 1) * bw) - x(domain[0] + i * bw) - 1)}
              y={clampY(d)} height={Math.max(0, CHART_BOTTOM - clampY(d))} fill={color} opacity={0.32} />
          ))}
          <path d={line(curve) ?? ''} fill="none" stroke={color} strokeWidth={2.5} />
          <line x1={0} x2={innerW} y1={CHART_BOTTOM} y2={CHART_BOTTOM} stroke="var(--muted)" />
          {x.ticks(Math.max(3, Math.floor(innerW / 80))).map((t) => (
            <text key={t} x={x(t)} y={CHART_BOTTOM + 16} textAnchor="middle" fontSize={10} className="num" fill="var(--muted)">{fmtShort(t, 3)}</text>
          ))}

          {/* drops */}
          {active.map(({ r }) => (
            <Drop key={r.id} r={r} xz={xz} x={x} domain={domain} color={color} dur={dur} />
          ))}
        </g>
      </svg>
    </div>
  )
}

function sub(k: number): string {
  return String(k).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join('')
}

function Drop({ r, xz, x, domain, color, dur }: {
  r: Recipe; xz: d3.ScaleLinear<number, number>; x: d3.ScaleLinear<number, number>
  domain: [number, number]; color: string; dur: number
}) {
  const inRange = r.value >= domain[0] && r.value <= domain[1]
  const tx = x(Math.min(Math.max(r.value, domain[0]), domain[1]))
  const t1 = dur * 0.45
  const ingredients = [
    ...r.top.map((v) => ({ v, hollow: false })),
    ...r.bottom.map((v) => ({ v, hollow: true })),
  ]
  return (
    <g>
      {ingredients.map((ing, i) => {
        const sx = xz(Math.max(-3.5, Math.min(3.5, ing.v)))
        return (
          <motion.circle
            key={i}
            r={3.5}
            fill={ing.hollow ? 'var(--surface)' : 'var(--c-normal)'}
            stroke="var(--c-normal)"
            strokeWidth={1.5}
            initial={{ cx: sx, cy: STRIP_Y, opacity: 0 }}
            animate={{ cx: [sx, sx, tx], cy: [STRIP_Y, STRIP_Y, MIX_Y], opacity: [0, 1, 0.2] }}
            transition={{ duration: t1, times: [0, 0.25, 1], ease: 'easeIn' }}
          />
        )
      })}
      <motion.circle
        r={5}
        fill={color}
        initial={{ cx: tx, cy: MIX_Y, opacity: 0 }}
        animate={{ cy: [MIX_Y, MIX_Y, CHART_BOTTOM - 4], opacity: [0, 1, inRange ? 0 : 0.4] }}
        transition={{ duration: dur, times: [0, 0.45, 1], ease: 'easeIn' }}
      />
    </g>
  )
}
