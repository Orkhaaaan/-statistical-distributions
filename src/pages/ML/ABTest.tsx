import { useMemo, useState } from 'react'
import { makeABData } from '../../math/ml'
import { tTestWelch, criticalFor } from '../../math/tests'
import { mean, variance } from '../../math/stats'
import { DistChart } from '../../charts/DistChart'
import { MathToggle, Slider, Term, Tex } from '../../components/ui'
import { COLOR, REJECT } from '../../theme'
import { fmt } from '../../lib/format'
import { localeOf, useLang } from '../../i18n'
import { SeedButton, StatTile, Verdict, f3, pStr, useEffectLabel } from './common'

const SIZES = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000]

export function ABTest() {
  const { L, lang } = useLang()
  const effectLabel = useEffectLabel()
  const color = COLOR.t
  const [seed, setSeed] = useState(4)
  const [sizeIdx, setSizeIdx] = useState(1)
  const [lift, setLift] = useState(1)
  const n = SIZES[sizeIdx]
  const nStr = n.toLocaleString(localeOf(lang))
  const { a, b } = useMemo(() => makeABData(seed, n, lift / 100), [seed, n, lift])
  const r = useMemo(() => tTestWelch(b, a), [a, b])
  const se = Math.sqrt(variance(a) / n + variance(b) / n)
  const diff = mean(b) - mean(a)
  const tq = r.dist.quantile(0.975)
  const crit = criticalFor(r.dist, 0.05, 'two')
  const lim = Math.min(12, Math.max(5, Math.abs(r.statistic) + 1))
  const d = r.details.cohenD
  const sig = r.pValue < 0.05
  const effect = effectLabel(d)
  const sec = L('s', 'san')

  return (
    <div className="space-y-5">
      <h4 className="font-display text-lg font-semibold text-ink">{L('A/B test: did the new page keep visitors longer?', 'A/B testi: yeni səhifə ziyarətçiləri daha uzun saxladımı?')}</h4>
      <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
        {L(
          <>
            Half the visitors see page A, half see page B. We compare the average time on page with Welch’s t-test, which does not
            assume both groups have the same spread (<Term term="heteroscedasticity">heteroscedasticity</Term>). Push the sample size up
            and watch a tiny, unimportant difference become “significant”.
          </>,
          <>
            Ziyarətçilərin yarısı A səhifəsini, yarısı isə B səhifəsini görür. Səhifədə keçirilən orta vaxtı Uelç t-testi ilə
            müqayisə edirik. Bu test iki qrupun səpələnməsinin eyni olduğunu fərz etmir (<Term term="heteroscedasticity">heteroskedastiklik</Term>),
            ona görə real həyatda daha etibarlıdır. Seçmənin həcmini artırın və kiçik, praktikada əhəmiyyətsiz bir fərqin necə
            “statistik əhəmiyyətli” olduğunu izləyin: p-qiymət yalnız fərqin real olub-olmadığını göstərir, onun böyüklüyünü yox.
          </>,
        )}
      </p>
      <div className="grid gap-5 md:grid-cols-3">
        <Slider label={L('Visitors per variant', 'Hər variantda ziyarətçi sayı')} value={sizeIdx} min={0} max={SIZES.length - 1} onChange={setSizeIdx} color={color} format={() => nStr} />
        <Slider label={L('True lift of B', 'B-nin həqiqi üstünlüyü')} value={lift} min={0} max={10} step={0.5} onChange={setLift} color={color} format={(v) => `${v.toFixed(1)} %`} />
        <div className="flex items-end"><SeedButton seed={seed} onChange={setSeed} /></div>
      </div>
      <DistChart
        ariaLabel={L(`Welch t statistic ${fmt(r.statistic, 2)} on t distribution`, `Uelç t statistikası ${fmt(r.statistic, 2)} t paylanması üzərində`)}
        curves={[{ id: 't', dist: r.dist, color, width: 2.5, fillOpacity: 0.06 }]}
        xDomain={[-lim, lim]}
        regions={[{ from: -lim, to: crit[0], color: REJECT }, { from: crit[1], to: lim, color: REJECT }]}
        vlines={[{ x: r.statistic, color: 'var(--ink)', label: `t = ${fmt(r.statistic, 2)}` }]}
        height={220}
        xLabel={`t(${fmt(r.details.df, 1)})`}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label={L('Mean A → B', 'Orta qiymət A → B')} value={`${fmt(mean(a), 1)} → ${fmt(mean(b), 1)} ${sec}`} />
        <StatTile label={L('Welch t', 'Uelç t')} value={f3(r.statistic)} sub={`df = ${fmt(r.details.df, 1)}`} />
        <StatTile label={L('p-value', 'p-qiymət')} value={pStr(r.pValue)} color={sig ? REJECT : undefined} />
        <StatTile label={<Term term="effect size">{L('Effect size', 'Effekt ölçüsü')}</Term>} value={`d = ${fmt(d, 3)}`} sub={effect} />
      </div>
      <p className="text-sm text-ink-2">
        {L('95% confidence interval for the gain:', 'Qazanc üçün 95%-lik etibarlılıq intervalı:')}{' '}
        <span className="num">[{fmt(diff - tq * se, 2)}, {fmt(diff + tq * se, 2)}]</span> {L('seconds.', 'saniyə.')}
      </p>
      <Verdict
        significant={sig}
        yes={L(
          <>Statistically significant (p = {pStr(r.pValue)}). {Math.abs(d) < 0.2 ? <>But the effect is {effect} (Cohen’s d = {fmt(d, 3)}): visitors stay about {fmt(diff, 1)} s longer. Ask whether that is worth shipping, not only whether it is “real”.</> : <>And the effect is {effect} (d = {fmt(d, 3)}), so it probably matters in practice too.</>}</>,
          <>Statistik əhəmiyyətlidir (p = {pStr(r.pValue)}). {Math.abs(d) < 0.2 ? <>Amma effektin ölçüsü {effect} sayılır (Koen d = {fmt(d, 3)}): ziyarətçilər cəmi təxminən {fmt(diff, 1)} saniyə çox qalır. Yalnız “fərq realdırmı?” deyil, “bu, yeni səhifəni tətbiq etməyə dəyərmi?” sualını da verin.</> : <>Effektin ölçüsü də {effect} sayılır (d = {fmt(d, 3)}), ona görə çox güman ki, praktikada da əhəmiyyətlidir.</>}</>,
        )}
        no={L(
          <>Not significant (p = {pStr(r.pValue)}). With {nStr} visitors per variant the noise hides a difference of this size. That is not proof that B is useless.</>,
          <>Statistik əhəmiyyətli deyil (p = {pStr(r.pValue)}). Hər variantda {nStr} ziyarətçi olduqda təsadüfi küy bu ölçüdə fərqi gizlədir. Bu, B-nin faydasız olduğunu sübut etmir — sadəcə hələlik kifayət qədər dəlil yoxdur.</>,
        )}
      />
      <MathToggle>
        <Tex block>{'t=\\frac{\\bar x_B-\\bar x_A}{\\sqrt{s_A^2/n_A+s_B^2/n_B}},\\qquad \\nu=\\frac{\\left(s_A^2/n_A+s_B^2/n_B\\right)^2}{\\frac{(s_A^2/n_A)^2}{n_A-1}+\\frac{(s_B^2/n_B)^2}{n_B-1}}'}</Tex>
        <p>
          {L(
            <>The statistic grows like <Tex>{'\\sqrt n'}</Tex> for a fixed true difference, so with enough data any non-zero difference gives a tiny p-value. Cohen’s <Tex>{'d=(\\bar x_B-\\bar x_A)/s_{\\text{pooled}}'}</Tex> does not grow with n.</>,
            <>Həqiqi fərq sabit olduqda statistika <Tex>{'\\sqrt n'}</Tex> kimi böyüyür, ona görə məlumat kifayət qədər çox olarsa, sıfırdan fərqli istənilən fərq çox kiçik p-qiymət verir. ν — Uelç–Satterthveyt düsturu ilə tapılan sərbəstlik dərəcələridir. Koen <Tex>{'d=(\\bar x_B-\\bar x_A)/s_{\\text{birləşmiş}}'}</Tex> göstəricisi isə n artdıqca böyümür, ona görə fərqin praktik ölçüsünü göstərir.</>,
          )}
        </p>
      </MathToggle>
    </div>
  )
}
