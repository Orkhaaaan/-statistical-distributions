import { useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import katex from 'katex'
import { lookup } from '../content/glossary'
import type { MomentValue } from '../math/types'
import { fmt } from '../lib/format'
import { useLang } from '../i18n'

// ---------------------------------------------------------------- KaTeX
export function Tex({ children, block = false, className = '' }: { children: string; block?: boolean; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: block, throwOnError: false, strict: 'ignore' }),
    [children, block],
  )
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

// ---------------------------------------------------------------- "Show the math" toggle
export function MathToggle({ children, label, defaultOpen = false }: { children: ReactNode; label?: string; defaultOpen?: boolean }) {
  const { L } = useLang()
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"
      >
        <span className={`inline-block h-4 w-4 rounded border border-line text-center text-[11px] leading-[14px] transition-transform ${open ? 'rotate-45' : ''}`}>+</span>
        {open ? L('Hide the math', 'Riyazi izahı gizlət') : label ?? L('Show the math', 'Riyazi izahı göstər')}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-xl border border-line bg-surface-2 p-4 text-sm leading-relaxed text-ink-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------------------------------------------------------------- Jargon tooltip
export function Term({ children, term }: { children: ReactNode; term?: string }) {
  const { T } = useLang()
  const key = term ?? (typeof children === 'string' ? children : '')
  const entry = lookup(key)
  const text = entry ? T(entry) : undefined
  const [open, setOpen] = useState(false)
  const id = useId()
  if (!text) return <>{children}</>
  return (
    <span className="relative inline-block">
      <span
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="cursor-help underline decoration-dotted decoration-1 underline-offset-[3px] decoration-muted"
      >
        {children}
      </span>
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 block w-64 -translate-x-1/2 rounded-lg border border-line bg-surface px-3 py-2 text-left text-[13px] font-normal normal-case leading-snug tracking-normal text-ink-2 shadow-lg"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

// ---------------------------------------------------------------- Slider (arrow keys work natively)
export function Slider({
  label, value, min, max, step = 1, onChange, color = 'var(--ink)', format = (v: number) => String(v), hint,
}: {
  label: ReactNode; value: number; min: number; max: number; step?: number; onChange: (v: number) => void
  color?: string; format?: (v: number) => string; hint?: ReactNode
}) {
  const id = useId()
  const fill = `${((value - min) / (max - min)) * 100}%`
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink-2">{label}</label>
        <span className="num text-sm text-ink">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--thumb': color, '--fill': fill } as CSSProperties}
      />
      {hint && <p className="-mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- Segmented control
export function Segmented<T extends string>({
  options, value, onChange, label,
}: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-sm transition-colors ${value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Layout
export function PageHeader({ kicker, title, lead, color }: { kicker?: string; title: ReactNode; lead: ReactNode; color?: string }) {
  return (
    <header className="mb-10 max-w-3xl">
      {kicker && (
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: color ?? 'var(--muted)' }}>{kicker}</p>
      )}
      <h1 className="text-3xl font-semibold leading-tight text-ink md:text-[2.6rem] md:leading-[1.12]">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-2">{lead}</p>
    </header>
  )
}

export function Card({ children, className = '', title, accent }: { children: ReactNode; className?: string; title?: ReactNode; accent?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-5 ${className}`} style={accent ? { borderTop: `3px solid ${accent}` } : undefined}>
      {title && <h3 className="mb-3 text-base font-semibold text-ink">{title}</h3>}
      {children}
    </section>
  )
}

export function Button({ children, onClick, variant = 'primary', disabled, className = '', type = 'button' }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost'; disabled?: boolean; className?: string; type?: 'button' | 'submit'
}) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
  const styles = variant === 'primary' ? 'bg-ink text-bg hover:opacity-90' : 'border border-line text-ink hover:bg-surface-2'
  return <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${styles} ${className}`}>{children}</button>
}

// ---------------------------------------------------------------- Moment value rendering
export function MomentText({ m, digits = 4 }: { m: MomentValue; digits?: number }) {
  const { L, T } = useLang()
  if (m.kind === 'finite') return <span className="num">{fmt(m.value, digits)}</span>
  if (m.kind === 'infinite') return <span className="num" title={T(m.why)}>∞</span>
  return <span className="num text-muted" title={T(m.why)}>{L('undefined', 'təyin olunmayıb')}</span>
}

export function Swatch({ color, className = '' }: { color: string; className?: string }) {
  return <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full ${className}`} style={{ background: color }} />
}
