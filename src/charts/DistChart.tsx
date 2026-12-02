import { useId, useMemo, type ReactNode } from 'react'
import * as d3 from 'd3'
import type { Distribution } from '../math/types'
import type { Bin } from '../math/stats'
import { useSize } from '../lib/hooks'
import { fmtShort } from '../lib/format'

export interface CurveSpec { id: string; dist: Distribution; color: string; dashed?: boolean; width?: number; fillOpacity?: number; label?: string }
export interface RegionSpec { from: number; to: number; color: string; curveId?: string; opacity?: number }
export interface VLineSpec { x: number; color: string; label?: string; dashed?: boolean }
export interface BandSpec { from: number; to: number; color: string; label?: string; opacity?: number }
export interface DotSpec { x: number; color: string; label?: string; curveId?: string }

export interface Scales { x: d3.ScaleLinear<number, number>; y: d3.ScaleLinear<number, number>; width: number; height: number; innerW: number; innerH: number; margin: typeof MARGIN }

const MARGIN = { top: 28, right: 16, bottom: 34, left: 44 }
const N_POINTS = 360

/** Robust y-maximum: ignores pdf spikes to +∞ at 0 (χ²(1), F(1,·)) by capping at 3× the density at the median. */
export function autoYMax(curves: CurveSpec[], domain: [number, number]): number {
  let ymax = 0
  for (const c of curves) {
    let m = 0
    for (let i = 0; i <= 200; i++) {
      const x = domain[0] + ((domain[1] - domain[0]) * i) / 200
      const v = c.dist.pdf(x)
      if (Number.isFinite(v)) m = Math.max(m, v)
    }
    const med = c.dist.quantile(0.5)
    const cap = 3 * c.dist.pdf(med)
    ymax = Math.max(ymax, Number.isFinite(cap) && cap > 0 ? Math.min(m, cap) : m)
  }
  return ymax * 1.1 || 1
}

function sample(dist: Distribution, lo: number, hi: number, n: number, cap: number): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n
    let y = dist.pdf(x === 0 && dist.support[0] === 0 ? 1e-9 : x)
    if (!Number.isFinite(y) || y > cap) y = cap
    pts.push([x, y])
  }
  return pts
}

export function DistChart({
  curves, xDomain, yMax, regions = [], vlines = [], bands = [], dots = [], bars, barColor = 'var(--muted)',
  height = 320, ariaLabel, overlay, xLabel, showYAxis = true,
}: {
  curves: CurveSpec[]; xDomain: [number, number]; yMax?: number
  regions?: RegionSpec[]; vlines?: VLineSpec[]; bands?: BandSpec[]; dots?: DotSpec[]
  bars?: Bin[]; barColor?: string; height?: number; ariaLabel: string
  overlay?: (s: Scales) => ReactNode; xLabel?: string; showYAxis?: boolean
}) {
  const [ref, { width }] = useSize<HTMLDivElement>()
  const clipId = useId().replace(/:/g, '')
  const w = Math.max(width, 280)
  const innerW = w - MARGIN.left - MARGIN.right
  const innerH = height - MARGIN.top - MARGIN.bottom
  const ymax = yMax ?? autoYMax(curves, xDomain)

  const x = useMemo(() => d3.scaleLinear().domain(xDomain).range([0, innerW]), [xDomain, innerW])
  const y = useMemo(() => d3.scaleLinear().domain([0, ymax]).range([innerH, 0]), [ymax, innerH])
  const line = d3.line<[number, number]>().x((d) => x(d[0])).y((d) => y(d[1]))
  const area = d3.area<[number, number]>().x((d) => x(d[0])).y0(innerH).y1((d) => y(d[1]))
  const cap = ymax * 1.4

  const paths = curves.map((c) => {
    const lo = Math.max(xDomain[0], c.dist.support[0])
    const hi = Math.min(xDomain[1], c.dist.support[1])
    return { c, pts: sample(c.dist, lo, hi, N_POINTS, cap) }
  })

  const xTicks = x.ticks(Math.max(3, Math.floor(innerW / 80)))
  const yTicks = y.ticks(4)
  const scales: Scales = { x, y, width: w, height, innerW, innerH, margin: MARGIN }
  const findCurve = (id?: string) => (id ? curves.find((c) => c.id === id) : curves[0])

  return (
    <div ref={ref} className="w-full select-none">
      <svg width={w} height={height} role="img" aria-label={ariaLabel} className="block overflow-visible">
        <defs>
          <clipPath id={`clip-${clipId}`}>
            <rect x={0} y={-MARGIN.top} width={innerW} height={innerH + MARGIN.top} />
          </clipPath>
        </defs>
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {/* grid */}
          {showYAxis && yTicks.map((t) => (
            <g key={`y${t}`} transform={`translate(0,${y(t)})`}>
              <line x2={innerW} stroke="var(--line)" strokeDasharray={t === 0 ? undefined : '2 4'} />
              <text x={-8} dy="0.32em" textAnchor="end" className="num" fontSize={10} fill="var(--muted)">{fmtShort(t, 2)}</text>
            </g>
          ))}
          <g clipPath={`url(#clip-${clipId})`}>
            {/* variance / sd bands */}
            {bands.map((b, i) => (
              <rect key={`b${i}`} x={x(Math.max(b.from, xDomain[0]))} width={Math.max(0, x(Math.min(b.to, xDomain[1])) - x(Math.max(b.from, xDomain[0])))}
                y={0} height={innerH} fill={b.color} opacity={b.opacity ?? 0.09} />
            ))}
            {/* histogram */}
            {bars?.map((b, i) => (
              <rect key={`h${i}`} x={x(b.x0) + 0.5} width={Math.max(0, x(b.x1) - x(b.x0) - 1)} y={y(Math.min(b.density, cap))}
                height={Math.max(0, innerH - y(Math.min(b.density, cap)))} fill={barColor} opacity={0.35} />
            ))}
            {/* shaded regions under a curve */}
            {regions.map((r, i) => {
              const c = findCurve(r.curveId)
              if (!c) return null
              const lo = Math.max(r.from, xDomain[0], c.dist.support[0])
              const hi = Math.min(r.to, xDomain[1])
              if (!(hi > lo)) return null
              return <path key={`r${i}`} d={area(sample(c.dist, lo, hi, 120, cap)) ?? ''} fill={r.color} opacity={r.opacity ?? 0.35} />
            })}
            {/* curves */}
            {paths.map(({ c, pts }) => (
              <g key={c.id}>
                {c.fillOpacity ? <path d={area(pts) ?? ''} fill={c.color} opacity={c.fillOpacity} /> : null}
                <path d={line(pts) ?? ''} fill="none" stroke={c.color} strokeWidth={c.width ?? 2.5} strokeDasharray={c.dashed ? '6 5' : undefined} strokeLinejoin="round" />
              </g>
            ))}
          </g>
          {/* vertical markers */}
          {vlines.filter((v) => v.x >= xDomain[0] && v.x <= xDomain[1]).map((v, i) => (
            <g key={`v${i}`} transform={`translate(${x(v.x)},0)`}>
              <line y1={-6} y2={innerH} stroke={v.color} strokeWidth={1.5} strokeDasharray={v.dashed ? '4 3' : undefined} />
              {v.label && <text y={-10} textAnchor="middle" fontSize={11} fill={v.color} className="num">{v.label}</text>}
            </g>
          ))}
          {/* dots (e.g. mode) */}
          {dots.map((d, i) => {
            const c = findCurve(d.curveId)
            if (!c || d.x < xDomain[0] || d.x > xDomain[1]) return null
            const yy = Math.min(c.dist.pdf(d.x === 0 ? 1e-9 : d.x), cap)
            return (
              <g key={`d${i}`} transform={`translate(${x(d.x)},${y(Number.isFinite(yy) ? yy : cap)})`}>
                <circle r={5} fill="var(--surface)" stroke={d.color} strokeWidth={2.5} />
                {d.label && <text y={-10} textAnchor="middle" fontSize={11} fill={d.color} className="num">{d.label}</text>}
              </g>
            )
          })}
          {/* x axis */}
          <g transform={`translate(0,${innerH})`}>
            {xTicks.map((t) => (
              <g key={`x${t}`} transform={`translate(${x(t)},0)`}>
                <line y2={5} stroke="var(--muted)" />
                <text y={18} textAnchor="middle" className="num" fontSize={10} fill="var(--muted)">{fmtShort(t, 3)}</text>
              </g>
            ))}
            {xLabel && <text x={innerW} y={30} textAnchor="end" fontSize={11} fill="var(--muted)">{xLabel}</text>}
          </g>
          {overlay?.(scales)}
        </g>
      </svg>
    </div>
  )
}
