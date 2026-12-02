import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { make } from '../../math'
import type { FamilyName } from '../../math/types'
import { DistChart, type CurveSpec } from '../../charts/DistChart'
import { Card, PageHeader, Tex } from '../../components/ui'
import { FAMILIES } from '../../content/families'
import { COLOR, familyName } from '../../theme'
import { useLang } from '../../i18n'
import { RELATIONS } from './relations'

const EXAMPLES: Record<FamilyName, number[]> = { normal: [0, 1], chisq: [4], t: [3], f: [5, 12] }
const ORDER: FamilyName[] = ['normal', 'chisq', 't', 'f']

export default function CheatSheet() {
  const { L, T } = useLang()
  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          kicker={L('One page', 'Bir səhifədə')}
          title={L('Everything on one sheet.', 'Hər şey bir vərəqdə.')}
          lead={L(
            'Definitions, densities, moments and when to use each distribution. The critical-value tables below are computed live, so they are as precise as the rest of the app.',
            'Hər paylanmanın tərifi, sıxlıq funksiyası, momentləri və harada istifadə olunduğu. Aşağıdakı kritik qiymət cədvəlləri brauzerdə canlı hesablanır, ona görə tətbiqin qalan hissəsi qədər dəqiqdir. İmtahandan əvvəl təkrar üçün əlverişlidir.',
          )}
        />
        <div className="no-print flex gap-2">
          <Link to="/report" className="inline-flex items-center rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2">{L('Course report', 'Kurs hesabatı')}</Link>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center rounded-lg bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-90">{L('Print / save as PDF', 'Çap et / PDF kimi saxla')}</button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {ORDER.map((f) => <FamilyCard key={f} family={f} />)}
      </div>

      <h2 className="mb-4 mt-12 text-2xl font-semibold">{L('How they are related', 'Paylanmalar bir-biri ilə necə bağlıdır')}</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {RELATIONS.map((r) => (
          <Card key={r.tex.en} className="print-avoid">
            <div className="overflow-x-auto"><Tex>{T(r.tex)}</Tex></div>
            <p className="mt-2 text-sm text-ink-2">{T(r.plain)}</p>
            <p className="mt-2 overflow-x-auto text-xs text-muted">{L('Why:', 'Səbəb:')} <Tex>{T(r.why)}</Tex></p>
          </Card>
        ))}
      </div>

      <h2 className="mb-4 mt-12 text-2xl font-semibold">{L('Cochran’s theorem: why samples produce χ², t and F', 'Koxren teoremi: seçmələr niyə χ², t və F verir')}</h2>
      <Card className="print-avoid">
        <p className="text-[15px] leading-relaxed text-ink">
          {L(
            <>Take a sample from a Normal population. Then the sample mean and the sample variance are <em>independent</em>, and the
              scaled sample variance follows a chi-square with one degree of freedom lost to estimating the mean. Every classical test
              below follows from these three facts.</>,
            <>Normal paylanmış baş məcmudan seçmə götürək. Onda seçmə ortası ilə seçmə dispersiyası bir-birindən <em>asılı deyil</em>,
              miqyaslanmış seçmə dispersiyası isə xi-kvadrat paylanmasına tabedir. Burada bir sərbəstlik dərəcəsi “itir”, çünki orta qiyməti
              məlumatların özündən qiymətləndirmişik. Aşağıdakı bütün klassik testlər bu üç faktdan çıxır: t-test ortaları, χ² dispersiyanı,
              F isə iki dispersiyanın nisbətini yoxlayır.</>,
          )}
        </p>
        <div className="mt-3 grid gap-x-8 gap-y-1 overflow-x-auto md:grid-cols-2">
          <Tex block>{'X_1,\\dots,X_n\\overset{iid}{\\sim}N(\\mu,\\sigma^2):\\quad \\bar X\\sim N\\!\\left(\\mu,\\tfrac{\\sigma^2}{n}\\right)'}</Tex>
          <Tex block>{'\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1),\\qquad \\bar X\\perp S^2'}</Tex>
          <Tex block>{'\\Rightarrow\\;\\frac{\\bar X-\\mu}{S/\\sqrt n}=\\frac{\\frac{\\bar X-\\mu}{\\sigma/\\sqrt n}}{\\sqrt{\\frac{(n-1)S^2/\\sigma^2}{n-1}}}\\sim t(n-1)'}</Tex>
          <Tex block>{'\\Rightarrow\\;\\frac{S_1^2/\\sigma_1^2}{S_2^2/\\sigma_2^2}\\sim F(n_1-1,\\,n_2-1)'}</Tex>
        </div>
      </Card>

      <h2 className="print-break mb-4 mt-12 text-2xl font-semibold">{L('Critical values', 'Kritik qiymətlər')}</h2>
      <p className="mb-4 max-w-3xl text-sm text-ink-2">
        {L(
          'Computed in your browser from the quantile functions (Newton’s method with a bisection fallback), agreeing with scipy to at least six significant digits.',
          'Bu cədvəllər kitabdakı statik cədvəllər deyil: brauzerinizdə kvantil funksiyalarından (Nyuton üsulu, ehtiyat variant kimi biseksiya) hesablanır və scipy ilə ən azı altı əhəmiyyətli rəqəmə qədər üst-üstə düşür.',
        )}
      </p>
      <div className="grid gap-5 lg:grid-cols-2">
        <TTable />
        <ChiTable />
      </div>
      <div className="mt-5"><FTable /></div>
    </div>
  )
}

function FamilyCard({ family }: { family: FamilyName }) {
  const { L, T, lang } = useLang()
  const c = FAMILIES[family]
  const dist = useMemo(() => make(family, EXAMPLES[family]), [family])
  const curves: CurveSpec[] = [{ id: 'main', dist, color: COLOR[family], width: 2.2, fillOpacity: 0.1 }]
  if (family === 't') curves.push({ id: 'n', dist: make('normal', [0, 1]), color: COLOR.normal, dashed: true, width: 1.4 })
  return (
    <Card accent={COLOR[family]} className="print-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-semibold" style={{ color: COLOR[family] }}>{familyName(family, lang)}</h3>
        <span className="num text-xs text-muted">{L('example', 'nümunə')}: {dist.label}</span>
      </div>
      <p className="mt-1 text-sm text-ink-2">{T(c.oneLiner)}</p>
      <div className="mt-2"><DistChart ariaLabel={L(`Example density ${dist.label}`, `Nümunə sıxlıq funksiyası: ${dist.label}`)} curves={curves} xDomain={dist.plotRange()} height={140} showYAxis={false} /></div>
      <dl className="mt-2 space-y-2 text-sm">
        <Row label={L('Built as', 'Necə qurulur')}><Tex>{c.birth}</Tex></Row>
        <Row label={L('Density', 'Sıxlıq')}><Tex>{c.pdf}</Tex></Row>
        <Row label={L('Mean', 'Orta qiymət')}><Tex>{T(c.formulas.mean)}</Tex></Row>
        <Row label={L('Variance', 'Dispersiya')}><Tex>{T(c.formulas.variance)}</Tex></Row>
        <Row label={L('Used for', 'Tətbiqi')}><span className="text-ink-2">{c.uses.map(T).join(' · ')}</span></Row>
      </dl>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-baseline gap-3">
      <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
      <dd className="min-w-0 overflow-x-auto">{children}</dd>
    </div>
  )
}

// ------------------------------------------------------------ live critical-value tables
const DFS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 60, 120]

function Table({ title, caption, head, rows, color }: { title: ReactNode; caption: string; head: ReactNode[]; rows: (string | number)[][]; color: string }) {
  return (
    <Card className="print-avoid" accent={color}>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mb-3 text-xs text-muted">{caption}</p>
      <div className="overflow-x-auto">
        <table className="num w-full text-right text-[12px]">
          <thead>
            <tr className="border-b border-line text-muted">
              {head.map((h, i) => <th key={i} scope="col" className={`px-2 py-1.5 font-medium ${i === 0 ? 'text-left' : ''}`}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line/60 last:border-0">
                {r.map((v, j) => j === 0
                  ? <th key={j} scope="row" className="px-2 py-1 text-left font-medium text-ink-2">{v}</th>
                  : <td key={j} className="px-2 py-1 text-ink">{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function TTable() {
  const { L } = useLang()
  const alphas = [0.2, 0.1, 0.05, 0.02, 0.01, 0.001]
  const normalRow = L('∞ (Normal)', '∞ (Normal)')
  const rows = useMemo(() => [...DFS, Infinity].map((k) => [k === Infinity ? normalRow : k, ...alphas.map((a) => {
    const d = k === Infinity ? make('normal', [0, 1]) : make('t', [k])
    return d.quantile(1 - a / 2).toFixed(3)
  })]), [normalRow]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Table color={COLOR.t} title={<>{L('Student’s t: two-sided', 'Styudent t: ikitərəfli')} <Tex>{'t^*'}</Tex></>}
      caption={L('P(|T| > t*) = α. Rows: degrees of freedom.', 'P(|T| > t*) = α. Sətirlər: sərbəstlik dərəcələri (df). Sütunlar: əhəmiyyətlilik səviyyəsi α.')}
      head={['df', ...alphas.map((a) => `α=${a}`)]} rows={rows} />
  )
}

function ChiTable() {
  const { L } = useLang()
  const ps = [0.005, 0.025, 0.05, 0.95, 0.975, 0.995]
  const rows = useMemo(() => DFS.map((k) => [k, ...ps.map((p) => {
    const q = make('chisq', [k]).quantile(p)
    return q < 0.01 ? q.toExponential(2) : q.toFixed(3)
  })]), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Table color={COLOR.chisq} title={<>{L('Chi-square quantiles', 'Xi-kvadrat kvantilləri')} <Tex>{'\\chi^2_p'}</Tex></>}
      caption={L(
        'P(χ² ≤ value) = p. Right-tail test at α uses p = 1 − α; a variance CI uses p = α/2 and 1 − α/2.',
        'P(χ² ≤ qiymət) = p. α səviyyəli sağ quyruq testində p = 1 − α götürülür; dispersiya üçün etibarlılıq intervalında isə p = α/2 və 1 − α/2.',
      )}
      head={['df', ...ps.map((p) => `p=${p}`)]} rows={rows} />
  )
}

function FTable() {
  const { L } = useLang()
  const d1s = [1, 2, 3, 4, 5, 6, 8, 10, 20]
  const d2s = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 60, 120]
  const rows = useMemo(() => d2s.map((d2) => [d2, ...d1s.map((d1) => make('f', [d1, d2]).quantile(0.95).toFixed(2))]), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Table color={COLOR.f} title={<>{L('Fisher’s F: right-tail critical values at α = 0.05', 'Fişer F: α = 0,05 üçün sağ quyruq kritik qiymətləri')}</>}
      caption={L(
        'Columns: numerator d₁. Rows: denominator d₂. Lower-tail values: F₀.₀₅(d₁, d₂) = 1 / F₀.₉₅(d₂, d₁).',
        'Sütunlar: surətin sərbəstlik dərəcələri d₁. Sətirlər: məxrəcin sərbəstlik dərəcələri d₂. Sol quyruq qiymətləri: F₀.₀₅(d₁, d₂) = 1 / F₀.₉₅(d₂, d₁).',
      )}
      head={['d₂ \\ d₁', ...d1s.map(String)]} rows={rows} />
  )
}
