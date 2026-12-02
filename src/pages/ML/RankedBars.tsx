import { motion } from 'framer-motion'
import { fmt, fmtP } from '../../lib/format'
import { useLang } from '../../i18n'
import { featureName } from './common'

export interface RankedItem { name: string; score: number; p: number }

/**
 * Horizontal bar chart ranked by score. Bars slide to their new rank (layout animation)
 * whenever the data change; the top-k bars are drawn in the signature color.
 */
export function RankedBars({ items, k, color, alpha = 0.05, scoreLabel }: { items: RankedItem[]; k: number; color: string; alpha?: number; scoreLabel: string }) {
  const sorted = [...items].sort((a, b) => b.score - a.score)
  const max = Math.max(...sorted.map((s) => s.score), 1e-9)
  const bonf = alpha / items.length
  const { L, lang } = useLang()
  return (
    <div>
      <div className="mb-2 grid grid-cols-[110px_minmax(0,1fr)_70px_84px] gap-3 text-[11px] uppercase tracking-wider text-muted">
        <span>{L('Feature', 'Əlamət')}</span><span>{L(`${scoreLabel} score`, `${scoreLabel} balı`)}</span><span className="text-right">{L('score', 'bal')}</span><span className="text-right">{L('p-value', 'p-qiymət')}</span>
      </div>
      <ol className="space-y-1.5" aria-label={L(`Features ranked by ${scoreLabel} score`, `${scoreLabel} balına görə sıralanmış əlamətlər`)}>
        {sorted.map((it, rank) => {
          const selected = rank < k
          return (
            <motion.li
              layout
              key={it.name}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="grid grid-cols-[110px_minmax(0,1fr)_70px_84px] items-center gap-3 text-sm"
              aria-label={`${rank + 1}. ${featureName(it.name, lang)}: ${L('score', 'bal')} ${fmt(it.score, 2)}, p ${fmtP(it.p)}${selected ? L(', selected', ', seçilib') : ''}`}
            >
              <span className={`truncate ${selected ? 'font-medium text-ink' : 'text-muted'}`}>{featureName(it.name, lang)}</span>
              <span className="relative h-5 rounded bg-surface-2">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded"
                  initial={false}
                  animate={{ width: `${(it.score / max) * 100}%`, opacity: selected ? 0.9 : 0.35 }}
                  transition={{ duration: 0.45 }}
                  style={{ background: selected ? color : 'var(--muted)' }}
                />
              </span>
              <span className="num text-right text-ink-2">{fmt(it.score, 1)}</span>
              <span className="num text-right" style={{ color: it.p < bonf ? color : 'var(--muted)' }} title={it.p < bonf ? L('Significant even after Bonferroni correction', 'Bonferroni düzəlişindən sonra da statistik əhəmiyyətlidir') : undefined}>
                {fmtP(it.p)}
              </span>
            </motion.li>
          )
        })}
      </ol>
      <p className="mt-2 text-xs text-muted">
        {L('Coloured p-values pass the Bonferroni threshold', 'Rəngli p-qiymətlər Bonferroni həddini keçir:')} α/m = {alpha}/{items.length} = <span className="num">{fmt(bonf, 4)}</span>.
        {L('', ' Burada m — yoxlanılan əlamətlərin sayıdır; çox test edəndə təsadüfi “tapıntıların” qarşısını almaq üçün hədd m dəfə sərtləşdirilir.')}
      </p>
    </div>
  )
}
