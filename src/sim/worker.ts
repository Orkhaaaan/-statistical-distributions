/**
 * Monte Carlo worker: builds χ², t and F samples literally from Box–Muller Normals,
 * keeps running moments, a histogram, and periodically the KS statistic and Q-Q points.
 * The main thread only draws — the UI never freezes, even at 100× speed.
 */
import { boxMuller, mulberry32 } from '../math/rng'
import { RunningMoments, ksPValue, ksStatistic, qqPoints } from '../math/stats'
import { make } from '../math'
import type { InMsg, OutMsg, Recipe, StartMsg } from './protocol'

declare const self: { postMessage(msg: unknown): void; onmessage: ((e: MessageEvent<InMsg>) => void) | null }

const TICK_MS = 50
const MAX_RECIPES_PER_TICK = 3

let cfg: StartMsg | null = null
let z: () => number = () => 0
let samples = new Float64Array(0)
let n = 0
let moments = new RunningMoments()
let counts: number[] = []
let outside = 0
let timer: ReturnType<typeof setInterval> | null = null
let carry = 0
let nextId = 0
let lastKs = 0

function drawOne(): Recipe {
  const c = cfg!
  const top: number[] = []
  const bottom: number[] = []
  let value: number
  if (c.family === 'chisq') {
    let s = 0
    for (let i = 0; i < c.params[0]; i++) { const v = z(); top.push(v); s += v * v }
    value = s
  } else if (c.family === 't') {
    const num = z()
    top.push(num)
    let s = 0
    for (let i = 0; i < c.params[0]; i++) { const v = z(); bottom.push(v); s += v * v }
    value = num / Math.sqrt(s / c.params[0])
  } else {
    let u = 0, v = 0
    for (let i = 0; i < c.params[0]; i++) { const a = z(); top.push(a); u += a * a }
    for (let i = 0; i < c.params[1]; i++) { const b = z(); bottom.push(b); v += b * b }
    value = u / c.params[0] / (v / c.params[1])
  }
  return { id: nextId++, value, top: top.slice(0, 12), bottom: bottom.slice(0, 12) }
}

function produce(count: number): Recipe[] {
  const c = cfg!
  const recipes: Recipe[] = []
  const w = (c.hi - c.lo) / c.bins
  const every = Math.max(1, Math.floor(count / MAX_RECIPES_PER_TICK))
  for (let i = 0; i < count && n < c.target; i++) {
    const r = drawOne()
    samples[n++] = r.value
    moments.push(r.value)
    const b = Math.floor((r.value - c.lo) / w)
    if (b >= 0 && b < c.bins) counts[b]++
    else outside++
    if (i % every === 0 && recipes.length < MAX_RECIPES_PER_TICK) recipes.push(r)
  }
  return recipes
}

function report(recipes: Recipe[], force = false) {
  const c = cfg!
  const msg: OutMsg = { type: 'progress', n, done: n >= c.target, moments: moments.get(), counts: counts.slice(), outside, recipes }
  const now = performance.now()
  if (n >= 5 && (force || msg.done || now - lastKs > 300)) {
    lastKs = now
    const sorted = samples.slice(0, n).sort()
    const dist = make(c.family, c.params)
    const D = ksStatistic(sorted, dist.cdf)
    msg.ks = { D, p: ksPValue(D, n) }
    msg.qq = qqPoints(sorted, dist.quantile, 150)
  }
  self.postMessage(msg)
}

function tick() {
  if (!cfg) return
  carry += (cfg.rate * TICK_MS) / 1000
  const count = Math.floor(carry)
  carry -= count
  if (count === 0) return
  const recipes = produce(count)
  report(recipes)
  if (n >= cfg.target) stopTimer()
}

function stopTimer() {
  if (timer !== null) { clearInterval(timer); timer = null }
}

self.onmessage = (e: MessageEvent<InMsg>) => {
  const m = e.data
  switch (m.type) {
    case 'start':
      stopTimer()
      cfg = m
      z = boxMuller(mulberry32(m.seed))
      samples = new Float64Array(m.target)
      n = 0
      nextId = 0
      carry = 0
      moments = new RunningMoments()
      counts = new Array(m.bins).fill(0)
      outside = 0
      report([], true)
      timer = setInterval(tick, TICK_MS)
      break
    case 'pause':
      stopTimer()
      break
    case 'resume':
      if (cfg && timer === null && n < cfg.target) timer = setInterval(tick, TICK_MS)
      break
    case 'rate':
      if (cfg) cfg = { ...cfg, rate: m.rate }
      break
    case 'step':
      if (cfg) report(produce(m.count), true)
      break
    case 'stop':
      stopTimer()
      cfg = null
      break
  }
}
