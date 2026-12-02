import { useMemo, useState } from 'react'
import { chi2Scores, makeCountData } from '../../math/ml'
import { COLOR } from '../../theme'
import { MathToggle, Slider, Term, Tex } from '../../components/ui'
import { useLang } from '../../i18n'
import { Demo, EngineerNote, SeedButton } from './common'
import { RankedBars } from './RankedBars'

export function ChiSelection() {
  const { L } = useLang()
  const [seed, setSeed] = useState(7)
  const [n, setN] = useState(150)
  const [k, setK] = useState(3)
  const color = COLOR.chisq
  const { X, y, names } = useMemo(() => makeCountData(seed, n), [seed, n])
  const res = useMemo(() => chi2Scores(X, y), [X, y])
  const items = names.map((name, i) => ({ name, score: res.scores[i], p: res.p[i] }))
  const spam = y.filter((v) => v === 1).length

  return (
    <Demo
      id="chi2"
      kicker={L('χ² · feature selection', 'χ² · əlamətlərin seçilməsi')}
      color={color}
      title={L('Which words actually tell spam from normal mail?', 'Hansı sözlər spamı adi məktubdan həqiqətən ayırır?')}
      lead={L(
        <>
          For every word we count how often it appears in spam and in normal mail, and compare that with what we would expect
          if the word had nothing to do with spam. Big gaps make a big χ² score. Keep the top k words, drop the rest. This is
          exactly what <code className="num text-[13px]">SelectKBest(chi2, k)</code> does in scikit-learn.
        </>,
        <>
          Hər söz üçün onun spam məktublarda və adi məktublarda neçə dəfə işləndiyini sayırıq. Sonra bunu, söz spamla heç bir
          əlaqəsi olmasaydı gözləyəcəyimiz say ilə müqayisə edirik. Müşahidə ilə gözlənti arasındakı fərq nə qədər böyükdürsə,
          χ² balı da bir o qədər böyük olur: bu söz sinfi (spam/adi) “xəbər verir”. Ən yüksək ballı k sözü saxlayırıq, qalanlarını
          atırıq. scikit-learn kitabxanasında <code className="num text-[13px]">SelectKBest(chi2, k)</code> məhz bunu edir.
        </>,
      )}
    >
      <div className="grid gap-5 md:grid-cols-3">
        <Slider label={L('Emails in the dataset', 'Məlumat dəstindəki məktubların sayı')} value={n} min={40} max={1000} step={10} onChange={setN} color={color} />
        <Slider label={L('Keep the top k words', 'Ən yaxşı k sözü saxla')} value={k} min={1} max={8} onChange={setK} color={color} />
        <div className="flex items-end"><SeedButton seed={seed} onChange={setSeed} /></div>
      </div>
      <p className="text-xs text-muted">
        {L(
          <><span className="num">{n}</span> emails, <span className="num">{spam}</span> spam. Each email is a row of word counts.</>,
          <><span className="num">{n}</span> məktub, onlardan <span className="num">{spam}</span>-i spamdır. Hər məktub sözlərin say cədvəlində bir sətirdir.</>,
        )}
      </p>
      <RankedBars items={items} k={k} color={color} scoreLabel="χ²" />
      <p className="text-sm leading-relaxed text-ink-2">
        {L(
          <>
            Notice “the”: it is common everywhere, so it tells you nothing and sinks to the bottom. Words like “free” and “meeting”
            lean strongly one way and rise to the top. Each score is compared with a χ² curve with{' '}
            <Term term="degrees of freedom">{res.df} degree of freedom</Term> (number of classes − 1) to get its p-value.
          </>,
          <>
            İngiliscə “the” artiklinə diqqət edin: o, hər iki növ məktubda eyni dərəcədə çox işlənir, ona görə heç nə xəbər vermir
            və siyahının sonuna düşür. “free” (pulsuz) və “meeting” (görüş) kimi sözlər isə açıq-aydın bir tərəfə meyillidir:
            birincisi spamda, ikincisi adi işgüzar məktublarda çox rast gəlinir. Buna görə onlar yuxarı qalxır. Hər bal{' '}
            <Term term="degrees of freedom">{res.df} sərbəstlik dərəcəli</Term> (siniflərin sayı − 1) χ² əyrisi ilə müqayisə edilir
            və beləcə onun p-qiyməti tapılır.
          </>,
        )}
      </p>
      <MathToggle>
        <p>
          {L(
            <>For feature <Tex>{'j'}</Tex> and class <Tex>{'c'}</Tex>, the observed value is the total count of the word in that class and the expected value assumes the word is spread in proportion to class sizes:</>,
            <><Tex>{'j'}</Tex> əlaməti və <Tex>{'c'}</Tex> sinfi üçün müşahidə olunan qiymət sözün həmin sinifdəki ümumi sayıdır; gözlənilən qiymət isə sözün siniflər arasında onların ölçüsünə mütənasib paylandığını fərz edir:</>,
          )}
        </p>
        <Tex block>{'O_{cj}=\\sum_{i:\\,y_i=c} x_{ij},\\qquad E_{cj}=\\frac{n_c}{n}\\sum_{i} x_{ij},\\qquad \\chi^2_j=\\sum_{c}\\frac{(O_{cj}-E_{cj})^2}{E_{cj}}\\;\\overset{H_0}{\\approx}\\;\\chi^2(C-1)'}</Tex>
        <p className="mt-2">
          {L(
            <>This is the Pearson statistic applied to a 2-row “class × (word occurrences)” table. scikit-learn’s <code>chi2</code> computes exactly this, which is why it needs non-negative features (counts, frequencies, TF-IDF). Our scores match the sklearn definition to 1e-6 in the test suite.</>,
            <>Bu, “sinif × (sözün rast gəlmə sayı)” cədvəlinə tətbiq olunmuş Pirson statistikasıdır. scikit-learn-ün <code>chi2</code> funksiyası məhz bunu hesablayır; buna görə də əlamətlər mənfi olmamalıdır (saylar, tezliklər, TF-IDF). Bizim hesabladığımız ballar testlərdə sklearn tərifi ilə 1e-6 dəqiqliyində üst-üstə düşür.</>,
          )}
        </p>
      </MathToggle>
      <EngineerNote
        production={L(
          'Used as a fast, model-free filter in text classification pipelines (bag-of-words, TF-IDF) to cut vocabularies from 100 000 words to a few thousand before training, and in genomics and click-log feature screening.',
          'Mətn təsnifatı sistemlərində (bag-of-words, TF-IDF) sürətli və modeldən asılı olmayan süzgəc kimi istifadə olunur: öyrətmədən əvvəl lüğəti 100 000 sözdən bir neçə minə endirir. Genomikada və kliklərin jurnallarında əlamətlərin ilkin seçilməsində də tətbiq edilir.',
        )}
        pitfalls={[
          { title: L('Multiple testing', 'Çoxsaylı yoxlama problemi'), body: L('Screening m features at α = 0.05 gives about 0.05·m false hits by luck. Use Bonferroni (α/m) or false-discovery-rate control.', 'm əlaməti α = 0,05 səviyyəsində yoxlasanız, təxminən 0,05·m əlamət sırf təsadüfən “əhəmiyyətli” çıxacaq. Bonferroni düzəlişindən (α/m) və ya yalançı kəşflərin payına (FDR) nəzarətdən istifadə edin.') },
          { title: L('Huge N', 'Çox böyük N'), body: L('With millions of documents every word becomes “significant”. Rank by score or effect size, not by p < 0.05.', 'Milyonlarla sənəd olduqda demək olar ki, hər söz “statistik əhəmiyyətli” olur. Əlamətləri p < 0,05 şərtinə görə deyil, bala və ya effekt ölçüsünə görə sıralayın.') },
          { title: L('Counts only', 'Yalnız saylar'), body: L('χ² assumes non-negative, count-like features and enough expected counts (roughly ≥ 5). Rare words give unstable scores.', 'χ² mənfi olmayan, say tipli əlamətlər və kifayət qədər böyük gözlənilən saylar (təxminən ≥ 5) tələb edir. Nadir sözlər qeyri-sabit ballar verir.') },
          { title: L('Leakage', 'Məlumat sızması'), body: L('Select features inside each cross-validation fold. Selecting on all data first makes CV scores look better than reality.', 'Əlamətləri çarpaz yoxlamanın hər hissəsinin (fold) daxilində seçin. Əvvəlcə bütün məlumat üzərində seçim etsəniz, çarpaz yoxlamanın nəticələri reallıqdan yaxşı görünəcək.') },
        ]}
      />
    </Demo>
  )
}
