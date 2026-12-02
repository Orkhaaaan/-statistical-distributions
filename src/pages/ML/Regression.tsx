import { useMemo, useState } from 'react'
import { makeRegressionData, nestedF, ols } from '../../math/ml'
import { fisherF } from '../../math/fisherf'
import { DistChart } from '../../charts/DistChart'
import { MathToggle, Slider, Term, Tex } from '../../components/ui'
import { COLOR, REJECT } from '../../theme'
import { fmt } from '../../lib/format'
import { useLang } from '../../i18n'
import { EngineerNote, SeedButton, StatTile, Verdict, f3, featureName, pStr } from './common'

const TRUE_BETA = [70, 6, 2.5, 0, 0.8]

function useRegressionData() {
  const [seed, setSeed] = useState(3)
  const [n, setN] = useState(60)
  const [noise, setNoise] = useState(1)
  const data = useMemo(() => makeRegressionData(seed, n, noise), [seed, n, noise])
  return { seed, setSeed, n, setN, noise, setNoise, data }
}

function DataControls({ s, color }: { s: ReturnType<typeof useRegressionData>; color: string }) {
  const { L } = useLang()
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <Slider label={L('Students (n)', 'Tələbələrin sayı (n)')} value={s.n} min={12} max={400} onChange={s.setN} color={color} />
      <Slider label={L('Noise level', 'Küyün səviyyəsi')} value={s.noise} min={0.2} max={3} step={0.1} onChange={s.setNoise} color={color} format={(v) => `${v.toFixed(1)}×`} />
      <div className="flex items-end"><SeedButton seed={s.seed} onChange={s.setSeed} /></div>
    </div>
  )
}

/** t-statistics of regression coefficients. */
export function RegressionT() {
  const { L, lang } = useLang()
  const color = COLOR.t
  const s = useRegressionData()
  const r = useMemo(() => ols(s.data.X, s.data.y), [s.data])
  const names = ['intercept', ...s.data.names]
  return (
    <div className="space-y-5">
      <h4 className="font-display text-lg font-semibold text-ink">{L('Regression: which inputs really matter?', 'Reqressiya: hansı amillər həqiqətən təsir edir?')}</h4>
      <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
        {L(
          <>
            We predict an exam score from four (standardised) inputs. Every fitted coefficient comes with a t-statistic: the
            coefficient divided by its uncertainty. Shoe size truly has no effect (its true coefficient is 0), so it should usually
            look insignificant. Coffee has a small real effect that only shows up with enough students.
          </>,
          <>
            İmtahan balını dörd (standartlaşdırılmış) amilə görə proqnozlaşdırırıq: dərs saatları, yuxu saatları, ayaqqabı ölçüsü
            və qəhvə fincanları. Hesablanmış hər əmsalın yanında onun t-statistikası durur: əmsal öz qeyri-müəyyənliyinə (standart
            xətasına) bölünür. t böyükdürsə, əmsal “sıfırdan inamla fərqlənir”. Ayaqqabı ölçüsünün imtahana həqiqətən heç bir
            təsiri yoxdur (həqiqi əmsalı 0-dır), ona görə adətən əhəmiyyətsiz görünməlidir. Qəhvənin isə kiçik, amma real təsiri
            var və bu təsir yalnız tələbələrin sayı kifayət qədər çox olduqda üzə çıxır.
          </>,
        )}
      </p>
      <DataControls s={s} color={color} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
              <th className="py-2 font-medium">{L('Input', 'Amil')}</th>
              <th className="py-2 text-right font-medium">{L('True β', 'Həqiqi β')}</th>
              <th className="py-2 text-right font-medium">{L('Estimated β', 'Qiymətləndirilmiş β')}</th>
              <th className="py-2 text-right font-medium">{L('Std. error', 'Standart xəta')}</th>
              <th className="py-2 text-right font-medium">t = β / SE</th>
              <th className="py-2 text-right font-medium"><Term term="p-value">{L('p-value', 'p-qiymət')}</Term></th>
            </tr>
          </thead>
          <tbody>
            {names.map((name, i) => {
              const sig = r.pT[i] < 0.05
              return (
                <tr key={name} className="border-b border-line last:border-0">
                  <td className="py-2 text-ink">{featureName(name, lang)}</td>
                  <td className="num py-2 text-right text-muted">{fmt(TRUE_BETA[i], 1)}</td>
                  <td className="num py-2 text-right">{fmt(r.beta[i], 3)}</td>
                  <td className="num py-2 text-right text-ink-2">{fmt(r.se[i], 3)}</td>
                  <td className="num py-2 text-right" style={{ color: sig ? color : undefined }}>{fmt(r.t[i], 2)}</td>
                  <td className="num py-2 text-right" style={{ color: sig ? REJECT : 'var(--muted)' }}>{pStr(r.pT[i])}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        {L(
          <>Each t is compared with t(n − p − 1) = t({r.dfResid}). Coloured rows: p &lt; 0.05.</>,
          <>Hər t statistikası t(n − p − 1) = t({r.dfResid}) paylanması ilə müqayisə olunur (n — müşahidələrin, p — amillərin sayı). Rəngli qiymətlər: p &lt; 0,05.</>,
        )}
      </p>
      <MathToggle>
        <Tex block>{'\\hat\\beta=(X^\\top X)^{-1}X^\\top y,\\quad \\widehat{\\operatorname{SE}}(\\hat\\beta_j)=\\sqrt{\\hat\\sigma^2\\,[(X^\\top X)^{-1}]_{jj}},\\quad \\hat\\sigma^2=\\frac{\\text{SSE}}{n-p-1},\\quad t_j=\\frac{\\hat\\beta_j}{\\widehat{\\operatorname{SE}}(\\hat\\beta_j)}\\sim t(n-p-1)'}</Tex>
        <p>
          {L(
            <>Why t and not Normal? Because <Tex>{'\\hat\\sigma^2'}</Tex> is estimated: <Tex>{'(n-p-1)\\hat\\sigma^2/\\sigma^2\\sim\\chi^2(n-p-1)'}</Tex>, independent of <Tex>{'\\hat\\beta'}</Tex>, which is exactly the Normal ÷ √(χ²/k) recipe for t. These numbers match statsmodels / numpy to 1e-6 in the test suite.</>,
            <>Niyə Normal deyil, məhz t? Çünki xətaların dispersiyası <Tex>{'\\hat\\sigma^2'}</Tex> məlum deyil, məlumatlardan qiymətləndirilir: <Tex>{'(n-p-1)\\hat\\sigma^2/\\sigma^2\\sim\\chi^2(n-p-1)'}</Tex> və bu kəmiyyət <Tex>{'\\hat\\beta'}</Tex>-dan asılı deyil. Bu isə t paylanmasının “Normal ÷ √(χ²/k)” reseptinin özüdür. SSE — qalıq kvadratlar cəmidir. Buradakı ədədlər testlərdə statsmodels / numpy ilə 1e-6 dəqiqliyində üst-üstə düşür.</>,
          )}
        </p>
      </MathToggle>
    </div>
  )
}

/** Overall F-test and nested model comparison. */
export function RegressionF() {
  const { L, lang } = useLang()
  const color = COLOR.f
  const s = useRegressionData()
  const p = s.data.names.length
  const full = useMemo(() => ols(s.data.X, s.data.y), [s.data])
  const fDist = useMemo(() => fisherF(p, full.dfResid), [p, full.dfResid])
  const crit = fDist.quantile(0.95)
  const hi = Math.max(5, crit * 2)
  const offChart = full.F > hi

  // nested comparison
  const [base, setBase] = useState<boolean[]>([true, true, false, false])
  const [cand, setCand] = useState(3)
  const baseIdx = base.map((b, i) => (b && i !== cand ? i : -1)).filter((i) => i >= 0)
  const fullIdx = [...baseIdx, cand].sort((a, b) => a - b)
  const reduced = useMemo(() => ols(s.data.X.map((row) => baseIdx.map((i) => row[i])), s.data.y), [s.data, baseIdx.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const bigger = useMemo(() => ols(s.data.X.map((row) => fullIdx.map((i) => row[i])), s.data.y), [s.data, fullIdx.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const nf = nestedF(reduced, bigger)
  const nDist = useMemo(() => fisherF(nf.q, nf.df2), [nf.q, nf.df2])
  const nCrit = nDist.quantile(0.95)
  const nHi = Math.max(5, nCrit * 2)
  const worth = nf.p < 0.05
  const candName = featureName(s.data.names[cand], lang)

  return (
    <div className="space-y-5">
      <h4 className="font-display text-lg font-semibold text-ink">{L('Does the model explain anything at all?', 'Model ümumiyyətlə nəyisə izah edirmi?')}</h4>
      <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
        {L(
          'The overall F-test asks: is this model better than just predicting the average for everyone? It compares the variance the model explains (per input) with the variance left over (per remaining degree of freedom).',
          'Ümumi F-testi soruşur: bu model hər kəs üçün sadəcə orta balı proqnozlaşdırmaqdan daha yaxşıdırmı? Test modelin izah etdiyi dispersiyanı (bir amilə düşən) izah olunmadan qalan dispersiya ilə (qalan bir sərbəstlik dərəcəsinə düşən) müqayisə edir. Nisbət 1-ə yaxındırsa, model küydən yaxşı deyil; çox böyükdürsə, model həqiqətən nəyisə izah edir.',
        )}
      </p>
      <DataControls s={s} color={color} />
      <DistChart
        ariaLabel={L(`Overall F statistic ${fmt(full.F, 2)} on F(${p}, ${full.dfResid})`, `Ümumi F statistikası ${fmt(full.F, 2)}, F(${p}, ${full.dfResid}) paylanması üzərində`)}
        curves={[{ id: 'f', dist: fDist, color, width: 2.5, fillOpacity: 0.06 }]}
        xDomain={[0, hi]}
        regions={[{ from: crit, to: hi, color: REJECT }]}
        vlines={[{ x: crit, color: REJECT, dashed: true, label: `${L('5% cut-off', '5% həddi')} ${fmt(crit, 2)}` }, ...(offChart ? [] : [{ x: full.F, color: 'var(--ink)', label: `F = ${fmt(full.F, 2)}` }])]}
        height={220}
        xLabel={`F(${p}, ${full.dfResid})`}
        overlay={offChart ? (sc) => (
          <g transform={`translate(${sc.innerW - 4},${sc.innerH * 0.35})`}>
            <text textAnchor="end" fontSize={12} fill="var(--ink)" className="num">F = {fmt(full.F, 2)} →</text>
            <text y={16} textAnchor="end" fontSize={11} fill="var(--muted)">{L('far beyond the chart, deep in the tail', 'qrafikdən çox kənarda, quyruğun lap dərinliyində')}</text>
          </g>
        ) : undefined}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label={<Term term="r-squared">R²</Term>} value={fmt(full.r2, 3)} sub={`${L('adjusted', 'düzəldilmiş')} ${fmt(full.adjR2, 3)}`} />
        <StatTile label={L('F statistic', 'F statistikası')} value={f3(full.F)} sub={`df = (${p}, ${full.dfResid})`} />
        <StatTile label={L('p-value', 'p-qiymət')} value={pStr(full.pF)} color={full.pF < 0.05 ? REJECT : undefined} />
        <StatTile label={L('Verdict', 'Nəticə')} value={full.pF < 0.05 ? L('Model helps', 'Model faydalıdır') : L('No evidence', 'Dəlil yoxdur')} color={full.pF < 0.05 ? REJECT : 'var(--c-good)'} />
      </div>
      <MathToggle>
        <Tex block>{'F=\\frac{R^2/p}{(1-R^2)/(n-p-1)}=\\frac{(\\text{SST}-\\text{SSE})/p}{\\text{SSE}/(n-p-1)}\\;\\overset{H_0:\\,\\beta_1=\\dots=\\beta_p=0}{\\sim}\\;F(p,\\,n-p-1)'}</Tex>
        <p>
          {L(
            'Under H₀ the explained and residual sums of squares are independent χ² variables (scaled by σ²) with p and n − p − 1 degrees of freedom. Their ratio, each divided by its df, is F by definition.',
            'Burada SST — ümumi kvadratlar cəmi, SSE — qalıq (izah olunmayan) kvadratlar cəmidir. Sıfır fərziyyə H₀ (bütün əmsallar sıfırdır) doğru olduqda izah olunan və qalıq kvadratlar cəmləri (σ²-yə bölünmüş halda) uyğun olaraq p və n − p − 1 sərbəstlik dərəcəli müstəqil χ² kəmiyyətləridir. Hər biri öz sərbəstlik dərəcəsinə bölünüb bir-birinə nisbət alınanda, tərifə görə F paylanması alınır.',
          )}
        </p>
      </MathToggle>

      <div className="border-t border-line pt-5">
        <h4 className="font-display text-lg font-semibold text-ink">{L('Is adding this feature worth it?', 'Bu əlaməti əlavə etməyə dəyərmi?')}</h4>
        <p className="mt-1 max-w-3xl text-[15px] leading-relaxed text-ink-2">
          {L(
            'Pick the inputs already in the model, then a candidate to add. The partial F-test asks whether the drop in leftover error is bigger than what adding a useless input would give by chance.',
            'Əvvəlcə modeldə artıq olan amilləri, sonra əlavə etmək istədiyiniz namizədi seçin. Xüsusi (partial) F-testi soruşur: qalıq xətanın azalması faydasız bir amil əlavə etdikdə təsadüfən alınacaq azalmadan böyükdürmü? Unutmayın: istənilən amil, hətta tamamilə faydasız olanı da, xətanı bir az azaldır — sual azalmanın küydən böyük olub-olmamasıdır.',
          )}
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink-2">{L('Base model includes', 'Əsas modelə daxildir')}</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {s.data.names.map((name, i) => (
                <label key={name} className={`inline-flex items-center gap-2 text-sm ${i === cand ? 'text-muted' : 'text-ink'}`}>
                  <input type="checkbox" disabled={i === cand} checked={base[i] && i !== cand} onChange={(e) => setBase(base.map((b, j) => (j === i ? e.target.checked : b)))} style={{ accentColor: color }} />
                  {featureName(name, lang)}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm">
            <span className="mb-2 block font-medium text-ink-2">{L('Candidate to add', 'Əlavə ediləcək namizəd')}</span>
            <select value={cand} onChange={(e) => setCand(Number(e.target.value))} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-ink">
              {s.data.names.map((name, i) => <option key={name} value={i}>{featureName(name, lang)}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4">
          <DistChart
            ariaLabel={L(`Partial F ${fmt(nf.F, 2)} on F(${nf.q}, ${nf.df2})`, `Xüsusi F ${fmt(nf.F, 2)}, F(${nf.q}, ${nf.df2}) paylanması üzərində`)}
            curves={[{ id: 'f', dist: nDist, color, width: 2.5, fillOpacity: 0.06 }]}
            xDomain={[0, nHi]}
            regions={[{ from: nCrit, to: nHi, color: REJECT }]}
            vlines={[{ x: nCrit, color: REJECT, dashed: true, label: `${L('cut-off', 'hədd')} ${fmt(nCrit, 2)}` }, ...(nf.F <= nHi ? [{ x: nf.F, color: 'var(--ink)', label: `F = ${fmt(nf.F, 2)}` }] : [])]}
            height={200}
            xLabel={`F(${nf.q}, ${nf.df2})`}
            overlay={nf.F > nHi ? (sc) => <text x={sc.innerW - 4} y={sc.innerH * 0.35} textAnchor="end" fontSize={12} fill="var(--ink)" className="num">F = {fmt(nf.F, 1)} →</text> : undefined}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile label={L('SSE before → after', 'SSE əvvəl → sonra')} value={`${fmt(reduced.sse, 0)} → ${fmt(bigger.sse, 0)}`} />
          <StatTile label={L('R² before → after', 'R² əvvəl → sonra')} value={`${fmt(reduced.r2, 3)} → ${fmt(bigger.r2, 3)}`} />
          <StatTile label={L('Partial F', 'Xüsusi F')} value={f3(nf.F)} sub={`df = (${nf.q}, ${nf.df2})`} />
          <StatTile label={L('p-value', 'p-qiymət')} value={pStr(nf.p)} color={worth ? REJECT : undefined} />
        </div>
        <div className="mt-3">
          <Verdict
            significant={worth}
            yes={L(
              <>Adding <b>{candName}</b> reduces the error more than chance would (p = {pStr(nf.p)}). Worth keeping.</>,
              <><b>{candName}</b> amilini əlavə etmək xətanı təsadüfən gözləniləndən daha çox azaldır (p = {pStr(nf.p)}). Onu modeldə saxlamağa dəyər.</>,
            )}
            no={L(
              <>Adding <b>{candName}</b> barely helps (p = {pStr(nf.p)}). R² always goes up a little when you add an input, even a useless one; the F-test tells you whether the rise is more than noise.</>,
              <><b>{candName}</b> amilini əlavə etmək demək olar ki, kömək etmir (p = {pStr(nf.p)}). Yeni amil əlavə edəndə R² həmişə bir az artır, hətta amil tamamilə faydasız olsa belə; F-testi bu artımın küydən böyük olub-olmadığını göstərir.</>,
            )}
          />
        </div>
        <MathToggle>
          <Tex block>{L(
            'F=\\frac{(\\text{SSE}_{\\text{reduced}}-\\text{SSE}_{\\text{full}})/q}{\\text{SSE}_{\\text{full}}/(n-p_{\\text{full}}-1)}\\sim F(q,\\,n-p_{\\text{full}}-1)',
            'F=\\frac{(\\text{SSE}_{\\text{kiçik}}-\\text{SSE}_{\\text{tam}})/q}{\\text{SSE}_{\\text{tam}}/(n-p_{\\text{tam}}-1)}\\sim F(q,\\,n-p_{\\text{tam}}-1)',
          )}</Tex>
          <p>
            {L(
              <>With one added input (q = 1) this F equals the square of that coefficient’s t-statistic in the bigger model: the family relation <Tex>{'t^2(k)=F(1,k)'}</Tex> in action.</>,
              <>Burada q — əlavə olunan amillərin sayıdır. Bir amil əlavə olunduqda (q = 1) bu F böyük modeldə həmin əmsalın t-statistikasının kvadratına bərabərdir. Bu, “ailə” əlaqəsinin <Tex>{'t^2(k)=F(1,k)'}</Tex> praktikada özünü göstərməsidir.</>,
            )}
          </p>
        </MathToggle>
      </div>
    </div>
  )
}

export function RegressionNote() {
  const { L } = useLang()
  return (
    <EngineerNote
      production={L(
        'The regression F-test and coefficient t-tests are printed by every statistics package (statsmodels OLS summary, R’s lm). In ML they drive feature screening for linear and GLM models, causal-inference reports, and the diagnostics of forecasting models.',
        'Reqressiyanın F-testini və əmsalların t-testlərini hər statistik paket çap edir (statsmodels-in OLS xülasəsi, R-də lm). Maşın öyrənməsində onlar xətti və GLM modelləri üçün əlamətlərin seçilməsində, səbəb-nəticə təhlili hesabatlarında və proqnoz modellərinin diaqnostikasında istifadə olunur.',
      )}
      pitfalls={[
        { title: L('Huge N', 'Çox böyük N'), body: L('With a million rows every coefficient is “significant”. Judge inputs by their effect size and by validation error, not only by p.', 'Milyon sətir olduqda hər əmsal “statistik əhəmiyyətli” olur. Amilləri yalnız p-yə görə deyil, effekt ölçüsünə və yoxlama dəstindəki xətaya görə qiymətləndirin.') },
        { title: L('Stepwise p-hacking', 'Addım-addım p-hacking'), body: L('Adding and dropping features until every p < 0.05 invalidates those p-values. Decide the model up front or validate on held-out data.', 'Bütün p-lər 0,05-dən kiçik olana qədər əlamət əlavə edib-çıxarmaq həmin p-qiymətləri etibarsız edir. Modeli əvvəlcədən müəyyən edin və ya ayrıca saxlanılmış məlumat üzərində yoxlayın.') },
        { title: L('Assumptions', 'Fərziyyələr'), body: L('The t and F results assume independent, roughly Normal errors with constant variance. Use robust (sandwich) standard errors if spreads differ.', 't və F nəticələri xətaların müstəqil, təxminən Normal paylanmış və sabit dispersiyalı olduğunu fərz edir. Səpələnmə fərqlidirsə, dayanıqlı (“sendviç”) standart xətalardan istifadə edin.') },
        { title: L('Correlated inputs', 'Korrelyasiyalı amillər'), body: L('When inputs are strongly correlated, individual t-tests can all be insignificant while the overall F is huge.', 'Amillər bir-biri ilə güclü korrelyasiyalı olduqda ayrı-ayrı t-testlərin hamısı əhəmiyyətsiz çıxa bilər, halbuki ümumi F çox böyük olur.') },
      ]}
    />
  )
}
