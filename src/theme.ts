import type { FamilyName } from './math/types'

/** One fixed signature color per distribution, used everywhere (CSS variables switch with dark mode). */
export const COLOR: Record<FamilyName, string> = {
  normal: 'var(--c-normal)',
  chisq: 'var(--c-chisq)',
  t: 'var(--c-t)',
  f: 'var(--c-f)',
}

export const FAMILY_NAME: Record<FamilyName, string> = {
  normal: 'Normal',
  chisq: 'Chi-square',
  t: "Student's t",
  f: "Fisher's F",
}

export const FAMILY_SYMBOL: Record<FamilyName, string> = {
  normal: 'Z',
  chisq: 'χ²',
  t: 't',
  f: 'F',
}

export const REJECT = 'var(--c-reject)'

export const FAMILY_NAME_AZ: Record<FamilyName, string> = {
  normal: 'Normal',
  chisq: 'Xi-kvadrat',
  t: 'Styudent t',
  f: 'Fişer F',
}

/** Distribution name in the current UI language. */
export function familyName(f: FamilyName, lang: 'az' | 'en'): string {
  return lang === 'az' ? FAMILY_NAME_AZ[f] : FAMILY_NAME[f]
}
