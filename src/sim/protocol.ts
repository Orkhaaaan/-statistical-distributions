import type { SampleMoments } from '../math/stats'

export type SimFamily = 'chisq' | 't' | 'f'

export interface StartMsg {
  type: 'start'
  family: SimFamily
  params: number[]
  seed: number
  target: number
  /** samples per second */
  rate: number
  /** histogram range and bins (decided by the main thread so the chart and counts agree) */
  lo: number
  hi: number
  bins: number
}
export type InMsg =
  | StartMsg
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'rate'; rate: number }
  | { type: 'step'; count: number }
  | { type: 'stop' }

/** How one sample was cooked from Normals — used for the "rain" animation. */
export interface Recipe { id: number; value: number; top: number[]; bottom: number[] }

export interface Progress {
  type: 'progress'
  n: number
  done: boolean
  moments: SampleMoments
  counts: number[]
  outside: number
  recipes: Recipe[]
  ks?: { D: number; p: number }
  qq?: [number, number][]
}
export type OutMsg = Progress
