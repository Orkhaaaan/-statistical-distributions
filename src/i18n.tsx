/**
 * Minimal two-language system (Azerbaijani / English).
 *
 *   const { L, lang } = useLang()
 *   <p>{L('Mean', 'Orta qiymət')}</p>
 *
 * L(en, az) returns whichever matches the current language. It works for strings and JSX alike.
 * Content stored in data files uses the `Bi` shape { en, az } and is read with `pick(bi, lang)` or `useLang().T(bi)`.
 * The choice is saved in localStorage and mirrored to <html lang>.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'az' | 'en'
export interface Bi { en: string; az: string }

export function pick(b: Bi | string, lang: Lang): string {
  return typeof b === 'string' ? b : b[lang]
}

interface LangValue {
  lang: Lang
  setLang: (l: Lang) => void
  /** Choose between an English and an Azerbaijani version. */
  L: <T>(en: T, az: T) => T
  /** Read a bilingual record. */
  T: (b: Bi | string) => string
}

const Ctx = createContext<LangValue | null>(null)

function initialLang(): Lang {
  try {
    const s = localStorage.getItem('lang')
    if (s === 'az' || s === 'en') return s
  } catch { /* storage unavailable */ }
  return 'az'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem('lang', l) } catch { /* ignore */ }
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const value = useMemo<LangValue>(() => ({
    lang,
    setLang,
    L: <T,>(en: T, az: T) => (lang === 'az' ? az : en),
    T: (b: Bi | string) => pick(b, lang),
  }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLang(): LangValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useLang must be used inside <LangProvider>')
  return v
}

/** Number formatting locale: Azerbaijani uses a space as thousands separator. */
export function localeOf(lang: Lang): string {
  return lang === 'az' ? 'az-Latn-AZ' : 'en-US'
}
