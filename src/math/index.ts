export * from './types'
export * from './special'
export * from './normal'
export * from './chisq'
export * from './studentt'
export * from './fisherf'
export * from './rng'
export * from './stats'
export * from './tests'
import { normal } from './normal'
import { chisq } from './chisq'
import { studentT } from './studentt'
import { fisherF } from './fisherf'
import type { Distribution, FamilyName } from './types'

export function make(family: FamilyName, params: number[]): Distribution {
  switch (family) {
    case 'normal': return normal(params[0] ?? 0, params[1] ?? 1)
    case 'chisq': return chisq(params[0])
    case 't': return studentT(params[0])
    case 'f': return fisherF(params[0], params[1])
  }
}
