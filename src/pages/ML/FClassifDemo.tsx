import { useMemo, useState } from 'react'
import { fClassif, makeClassData } from '../../math/ml'
import { MathToggle, Slider, Term, Tex } from '../../components/ui'
import { COLOR } from '../../theme'
import { useLang } from '../../i18n'
import { EngineerNote, SeedButton } from './common'
import { RankedBars } from './RankedBars'

export function FClassifDemo() {
  const { L } = useLang()
  const color = COLOR.f
  const [seed, setSeed] = useState(5)
  const [n, setN] = useState(90)
  const [sep, setSep] = useState(1)
  const [k, setK] = useState(2)
  const { X, y, names } = useMemo(() => makeClassData(seed, n, sep), [seed, n, sep])
  const r = useMemo(() => fClassif(X, y), [X, y])
  const items = names.map((name, i) => ({ name, score: r.scores[i], p: r.p[i] }))
  return (
    <div className="space-y-5">
      <h4 className="font-display text-lg font-semibold text-ink">{L('ANOVA F for feature selection (f_classif)', 'Əlamətlərin seçilməsi üçün ANOVA F (f_classif)')}</h4>
      <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
        {L(
          <>
            Three flower species, five measurements. For each measurement, <Term term="anova">ANOVA</Term> asks: do the species
            differ more <em>between</em> each other than flowers differ <em>within</em> a species? A big ratio means the feature
            separates the classes. “Stem colour” and “pot weight” carry no signal by construction.
          </>,
          <>
            Üç gül növü və beş ölçmə var. Hər ölçmə üçün <Term term="anova">ANOVA</Term> soruşur: növlər <em>bir-birindən</em>{' '}
            daha çox fərqlənir, yoxsa eyni növün <em>daxilindəki</em> güllər? Növlər arasındakı fərq növ daxilindəki fərqdən
            xeyli böyükdürsə, F nisbəti böyük olur və bu əlamət sinifləri yaxşı ayırır. “Gövdə rəngi” və “dibçək çəkisi”
            əlamətləri qəsdən elə qurulub ki, heç bir məlumat daşımırlar — onlar “küy” əlamətləridir.
          </>,
        )}
      </p>
      <div className="grid gap-5 md:grid-cols-4">
        <Slider label={L('Flowers (n)', 'Güllərin sayı (n)')} value={n} min={15} max={600} step={3} onChange={setN} color={color} />
        <Slider label={L('Class separation', 'Siniflərin ayrılma dərəcəsi')} value={sep} min={0} max={2} step={0.1} onChange={setSep} color={color} format={(v) => `${v.toFixed(1)}×`} />
        <Slider label={L('Keep top k', 'Ən yaxşı k-nı saxla')} value={k} min={1} max={5} onChange={setK} color={color} />
        <div className="flex items-end"><SeedButton seed={seed} onChange={setSeed} /></div>
      </div>
      <RankedBars items={items} k={k} color={color} scoreLabel="F" />
      <p className="text-sm text-ink-2">
        {L(
          'Set the separation to 0: now no feature carries signal, yet with 5 tests one of them will sometimes look “significant” at 5% by pure luck. That is the multiple-testing problem in miniature.',
          'Ayrılma dərəcəsini 0-a endirin: indi heç bir əlamət faydalı məlumat daşımır, amma 5 test apardığımız üçün bəzən onlardan biri 5% səviyyəsində sırf təsadüfən “statistik əhəmiyyətli” görünəcək. Bu, çoxsaylı yoxlama probleminin kiçik bir nümunəsidir.',
        )}
      </p>
      <MathToggle>
        <Tex block>{'F_j=\\frac{\\sum_c n_c(\\bar x_{cj}-\\bar x_j)^2/(C-1)}{\\sum_c\\sum_{i\\in c}(x_{ij}-\\bar x_{cj})^2/(n-C)}\\;\\overset{H_0}{\\sim}\\;F(C-1,\\,n-C)'}</Tex>
        <p>
          {L(
            <>This is scikit-learn’s <code>f_classif</code>, used by <code>SelectKBest(f_classif)</code>. Our scores match scipy’s <code>f_oneway</code> to 1e-6 in the test suite.</>,
            <>Surətdə qruplar arası, məxrəcdə qrup daxili dispersiya durur, hər biri öz sərbəstlik dərəcələrinə bölünüb. Bu, scikit-learn-ün <code>f_classif</code> funksiyasıdır və <code>SelectKBest(f_classif)</code> tərəfindən istifadə olunur. Bizim ballar testlərdə scipy-nin <code>f_oneway</code> funksiyası ilə 1e-6 dəqiqliyində üst-üstə düşür.</>,
          )}
        </p>
      </MathToggle>
      <EngineerNote
        production={L(
          'f_classif and f_regression are the default fast filters in scikit-learn pipelines for continuous features: cheap, model-free screening before training gradient boosting or neural networks on wide tabular data.',
          'f_classif və f_regression scikit-learn-də kəsilməz əlamətlər üçün standart sürətli süzgəclərdir: çoxlu sütunlu cədvəl məlumatları üzərində qradiyent bustinq və ya neyron şəbəkələri öyrətmədən əvvəl ucuz və modeldən asılı olmayan ilkin seçim aparır.',
        )}
        pitfalls={[
          { title: L('Only linear, one at a time', 'Yalnız xətti və bir-bir'), body: L('ANOVA F sees differences in means only. A feature useful through interactions or non-linear patterns can score near zero.', 'ANOVA F yalnız orta qiymətlərdəki fərqləri görür. Digər əlamətlərlə qarşılıqlı təsirdə və ya qeyri-xətti şəkildə faydalı olan əlamət sıfıra yaxın bal ala bilər.') },
          { title: L('Multiple testing', 'Çoxsaylı yoxlama problemi'), body: L('Screening 10 000 features at 5% yields about 500 false positives. Rank by score, or use Bonferroni / FDR.', '10 000 əlaməti 5% səviyyəsində yoxlamaq təxminən 500 yalançı “tapıntı” verir. Bala görə sıralayın və ya Bonferroni / FDR düzəlişi tətbiq edin.') },
          { title: L('Huge N', 'Çox böyük N'), body: L('With enough rows, trivial mean shifts give enormous F. Look at η² (share of variance explained) as an effect size.', 'Sətirlər kifayət qədər çox olduqda cüzi orta qiymət fərqləri belə nəhəng F verir. Effekt ölçüsü kimi η²-yə (izah olunan dispersiyanın payı) baxın.') },
          { title: L('Leakage', 'Məlumat sızması'), body: L('Fit the selector inside each CV fold (a Pipeline), never on the full dataset.', 'Seçicini çarpaz yoxlamanın hər hissəsinin daxilində (Pipeline ilə) öyrədin, heç vaxt bütün məlumat dəsti üzərində yox.') },
        ]}
      />
    </div>
  )
}
