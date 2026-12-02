import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Button, Card } from '../../components/ui'
import { fmt, fmtP } from '../../lib/format'
import { useLang, type Lang } from '../../i18n'

/** "Engineer's note": where this runs in production, and how it goes wrong. */
export function EngineerNote({ production, pitfalls }: { production: ReactNode; pitfalls: { title: string; body: ReactNode }[] }) {
  const { L } = useLang()
  return (
    <aside aria-label={L('Engineer’s note', 'Mühəndis qeydi')} className="rounded-2xl border border-dashed border-line bg-surface-2 p-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{L('Engineer’s note', 'Mühəndis qeydi')}</p>
      <p className="text-sm leading-relaxed text-ink">{production}</p>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {pitfalls.map((p) => (
          <li key={p.title} className="text-sm leading-snug text-ink-2">
            <span className="font-medium text-ink">{p.title}. </span>
            {p.body}
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function SeedButton({ seed, onChange }: { seed: number; onChange: (s: number) => void }) {
  const { L } = useLang()
  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" onClick={() => onChange(seed + 1)}>{L('New random data', 'Yeni təsadüfi məlumat')}</Button>
      <span className="num text-xs text-muted">{L('seed', 'toxum (seed)')} {seed}</span>
    </div>
  )
}

export function StatTile({ label, value, color, sub }: { label: ReactNode; value: string; color?: string; sub?: ReactNode }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <motion.div key={value} initial={{ opacity: 0.35 }} animate={{ opacity: 1 }} className="num mt-0.5 text-[15px]" style={{ color }}>
        {value}
      </motion.div>
      {sub && <div className="mt-0.5 text-[11px] text-muted">{sub}</div>}
    </div>
  )
}

/** One demo block: kicker + plain-English question + body. */
export function Demo({ id, kicker, title, lead, color, children }: { id?: string; kicker: string; title: ReactNode; lead: ReactNode; color: string; children: ReactNode }) {
  return (
    <Card className="scroll-mt-24" accent={color}>
      <div id={id}>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color }}>{kicker}</p>
        <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-ink-2">{lead}</p>
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </Card>
  )
}

export function Verdict({ significant, yes, no }: { significant: boolean; yes: ReactNode; no: ReactNode }) {
  return (
    <p className="rounded-xl px-4 py-3 text-[15px] leading-relaxed" style={{ background: 'var(--surface-2)', borderLeft: `3px solid ${significant ? 'var(--c-reject)' : 'var(--c-good)'}` }}>
      {significant ? yes : no}
    </p>
  )
}

export const pStr = (p: number) => (p < 1e-4 ? '< 0.0001' : fmtP(p))
export const f3 = (x: number) => fmt(x, 3)

/** Azerbaijani names of the synthetic features (the data generators in math/ml.ts use English names). */
const FEATURE_AZ: Record<string, string> = {
  'study hours': 'dərs saatları',
  'sleep hours': 'yuxu saatları',
  'shoe size': 'ayaqqabı ölçüsü',
  'coffee cups': 'qəhvə fincanları',
  'petal length': 'ləçək uzunluğu',
  'petal width': 'ləçək eni',
  'sepal length': 'kasa yarpağı uzunluğu',
  'stem colour': 'gövdə rəngi',
  'pot weight': 'dibçək çəkisi',
  intercept: 'sərbəst hədd',
}

/** Feature name in the UI language (quoted spam words stay as they are: they are English e-mail words). */
export function featureName(name: string, lang: Lang): string {
  return lang === 'az' ? FEATURE_AZ[name] ?? name : name
}

export function useEffectLabel() {
  const { L } = useLang()
  return (d: number) => {
    const a = Math.abs(d)
    return a < 0.2 ? L('negligible', 'cüzi') : a < 0.5 ? L('small', 'kiçik') : a < 0.8 ? L('medium', 'orta') : L('large', 'böyük')
  }
}
