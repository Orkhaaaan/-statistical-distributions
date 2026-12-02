import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { StoryStage } from './StoryStage'
import { FamilyTree } from './FamilyTree'
import { Term } from '../../components/ui'
import { COLOR } from '../../theme'
import { useLang } from '../../i18n'

interface Step { kicker: string; title: string; body: ReactNode; color: string }

function useSteps(): Step[] {
  const { L } = useLang()
  return [
    {
      kicker: L('1 · The ingredient', '1 · Tərkib hissəsi'),
      title: L('Meet Z: one random number.', 'Tanış olun: Z, bir təsadüfi ədəd.'),
      body: L(
        <>Draw a number from the <Term term="normal">bell curve</Term>. It is usually near 0 and rarely beyond ±2. Every dot that lands here is one draw. Everything on this site is cooked from this single ingredient.</>,
        <><Term term="normal">Zəng əyrisindən</Term> (standart Normal paylanmadan) bir ədəd götürün. Bu ədəd adətən 0-a yaxın olur, ±2-dən kənara isə nadir hallarda çıxır (halların təxminən 5%-ində). Ekrana düşən hər nöqtə belə bir təsadüfi ədəddir. Nöqtələr çoxaldıqca onların yığını zəng formasını alır. Bu saytdakı bütün paylanmalar yalnız bu bir “tərkib hissəsindən” hazırlanır.</>,
      ),
      color: COLOR.normal,
    },
    {
      kicker: L('2 · Square it', '2 · Kvadrata yüksəldin'),
      title: L('Square it, and a new shape is born.', 'Kvadrata yüksəldin və yeni forma yaranır.'),
      body: L(
        <>Negative values flip to positive, small ones shrink toward 0, big ones get much bigger. The dots slide to their squares and pile up against zero. This is <b style={{ color: COLOR.chisq }}>chi-square with 1 degree of freedom</b>.</>,
        <>Kvadrata yüksəltdikdə mənfi qiymətlər müsbətə çevrilir (−1,5 də, +1,5 də 2,25 olur), kiçik qiymətlər 0-a daha da yaxınlaşır (0,3² = 0,09), böyüklər isə daha da böyüyür (2² = 4). Nöqtələr öz kvadratlarına sürüşür və sıfırın yanında yığılır. Alınan paylanma <b style={{ color: COLOR.chisq }}>1 sərbəstlik dərəcəli xi-kvadrat paylanmasıdır: χ²(1)</b>.</>,
      ),
      color: COLOR.chisq,
    },
    {
      kicker: L('3 · Add them up', '3 · Toplayın'),
      title: L('Add up k squares: χ²(k).', 'k kvadratı toplayın: χ²(k).'),
      body: L(
        <>Square k independent Z’s and add them. The total measures <i>how much surprise in total</i>. As k grows the hump moves to k and turns into a bell. We use it to ask “is this data more surprising than chance?”. The number k is the <Term term="degrees of freedom">degrees of freedom</Term>.</>,
        <>k sayda <Term term="independent">müstəqil</Term> Z götürün, hər birini kvadrata yüksəldib toplayın. Bu cəm <i>ümumi “sürprizin” ölçüsüdür</i>. Hər Z²-nin orta qiyməti 1 olduğundan cəmin orta qiyməti k-dır. k artdıqca əyrinin zirvəsi k-ya doğru sürüşür və əyri getdikcə zəng formasını alır. Statistikada χ² “bu məlumatlar təsadüfdən daha təəccüblüdürmü?” sualına cavab vermək üçün istifadə olunur. k ədədi <Term term="degrees of freedom">sərbəstlik dərəcələrinin sayı</Term> adlanır.</>,
      ),
      color: COLOR.chisq,
    },
    {
      kicker: L('4 · Divide by uncertainty', '4 · Qeyri-müəyyənliyə bölün'),
      title: L('Divide Z by an estimated spread: t.', 'Z-i qiymətləndirilmiş səpələnməyə bölün: t.'),
      body: L(
        <>In real life you never know the true spread; you estimate it from data, and that estimate (√(χ²/k)) wobbles. Dividing by a wobbly number makes extreme results more likely: the tails get fatter. That is <b style={{ color: COLOR.t }}>Student’s t</b>. With more data it calms down into the Normal (dashed).</>,
        <>Real həyatda həqiqi səpələnməni (σ) heç vaxt bilmirik; onu məlumatlardan qiymətləndiririk və bu qiymətləndirmə (√(χ²/k)) özü də təsadüfi olaraq “titrəyir”. Titrəyən ədədə bölmək ekstremal nəticələri daha ehtimallı edir: əyrinin quyruqları qalınlaşır. Bu, <b style={{ color: COLOR.t }}>Styudentin t-paylanmasıdır</b>. Məlumat artdıqca (k böyüdükcə) qiymətləndirmə dəqiqləşir və t paylanması Normal paylanmaya (qırıq xətt) çevrilir.</>,
      ),
      color: COLOR.t,
    },
    {
      kicker: L('5 · Compare two spreads', '5 · İki səpələnməni müqayisə edin'),
      title: L('Divide one χ² by another: F.', 'Bir χ²-ni digərinə bölün: F.'),
      body: L(
        <>Average each χ² by its degrees of freedom and take the ratio. Near 1 means “the two spreads are about equal”; large values mean the top one is suspiciously bigger. <b style={{ color: COLOR.f }}>Fisher’s F</b> powers ANOVA and the test of every regression model.</>,
        <>Hər χ²-ni öz sərbəstlik dərəcələrinə bölün (yəni “orta sürpriz” alın) və onların nisbətini götürün. Nisbət 1-ə yaxındırsa, “iki səpələnmə təxminən eynidir”; böyük qiymətlər isə surətdəki səpələnmənin şübhəli dərəcədə böyük olduğunu göstərir. <b style={{ color: COLOR.f }}>Fişerin F-paylanması</b> dispersiya analizinin (ANOVA) və hər bir reqressiya modelinin yoxlanmasının əsasındadır.</>,
      ),
      color: COLOR.f,
    },
  ]
}

export default function Landing() {
  const { L } = useLang()
  const STEPS = useSteps()
  const [step, setStep] = useState(0)
  const refs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div>
      {/* ---------------- hero */}
      <section className="mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-center px-5 py-16">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          {L('Some statistical distributions and their numerical characteristics', 'Bəzi statistik paylanmalar və onların ədədi xarakteristikaları')}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="max-w-4xl text-5xl font-semibold leading-[1.04] md:text-7xl">
          {L('Three famous distributions.', 'Üç məşhur paylanma.')}<br />
          <span className="text-muted">{L('One ingredient.', 'Bir tərkib hissəsi.')}</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-2">
          {L(<>
            <span style={{ color: COLOR.chisq }} className="font-medium">Chi-square</span>,{' '}
            <span style={{ color: COLOR.t }} className="font-medium">Student’s t</span> and{' '}
            <span style={{ color: COLOR.f }} className="font-medium">Fisher’s F</span> look scary as formulas. As a story they are simple:
            take a random bell-curve number, then square it, add it up, divide it. Scroll down to watch them being born.
          </>, <>
            <span style={{ color: COLOR.chisq }} className="font-medium">Xi-kvadrat</span>,{' '}
            <span style={{ color: COLOR.t }} className="font-medium">Styudent t</span> və{' '}
            <span style={{ color: COLOR.f }} className="font-medium">Fişer F</span> paylanmaları düstur kimi qorxulu görünür. Hekayə kimi isə çox sadədir:
            zəng əyrisindən bir təsadüfi ədəd götürün, sonra onu kvadrata yüksəldin, toplayın və bölün. Onların necə yarandığını görmək üçün aşağı sürüşdürün.
          </>)}
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-10 flex flex-wrap items-center gap-4">
          <a href="#story" onClick={(e) => { e.preventDefault(); document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' }) }}
            className="rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-bg hover:opacity-90">{L('Start the story', 'Hekayəyə başla')}</a>
          <Link to="/playground/chisq" className="rounded-lg border border-line px-5 py-2.5 text-sm font-medium hover:bg-surface-2">{L('Skip to the playground', 'Birbaşa oyun meydançasına keç')}</Link>
        </motion.div>
      </section>

      {/* ---------------- scrollytelling */}
      <section id="story" aria-label={L('Origin story', 'Yaranma hekayəsi')} className="mx-auto max-w-7xl px-5">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="sticky top-14 z-10 -mx-5 bg-bg px-5 py-4 lg:order-2 lg:top-24 lg:mx-0 lg:h-[calc(100vh-8rem)] lg:bg-transparent lg:px-0 lg:py-0">
            <div className="flex h-full flex-col justify-center">
              <StoryStage step={step} />
              <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
                {STEPS.map((s, i) => (
                  <span key={i} className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === step ? 28 : 8, background: i === step ? s.color : 'var(--line)' }} />
                ))}
              </div>
            </div>
          </div>
          <div className="lg:order-1">
            {STEPS.map((s, i) => (
              <div key={i} ref={(el) => { refs.current[i] = el }} data-step={i} className="flex min-h-[85vh] items-center py-10">
                <motion.div
                  animate={{ opacity: step === i ? 1 : 0.25 }}
                  transition={{ duration: 0.4 }}
                  className="rounded-2xl border border-line bg-surface p-6 lg:border-0 lg:bg-transparent lg:p-0"
                >
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: s.color }}>{s.kicker}</p>
                  <h2 className="text-3xl font-semibold leading-tight md:text-4xl">{s.title}</h2>
                  <p className="mt-4 text-lg leading-relaxed text-ink-2">{s.body}</p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- family tree */}
      <section aria-labelledby="tree" className="mx-auto max-w-7xl px-5 py-24">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">{L('6 · The family tree', '6 · Ailə ağacı')}</p>
        <h2 id="tree" className="max-w-3xl text-3xl font-semibold leading-tight md:text-4xl">
          {L('They are all relatives, and they turn into each other.', 'Onların hamısı qohumdur və bir-birinə çevrilir.')}
        </h2>
        <p className="mb-10 mt-4 max-w-2xl text-lg text-ink-2">
          {L('Each dashed arrow is a theorem. Click it and watch the proof happen: the gap between the two curves shrinks to zero in front of you.',
            'Hər qırıq xətt bir teoremdir. Onun üzərinə klikləyin və isbatın gözünüz qarşısında necə baş verdiyini izləyin: iki əyri arasındakı fərq sıfıra qədər kiçilir. Aşağıdakı zolaq bu fərqin (iki paylanma funksiyası arasındakı ən böyük məsafənin) ədədi qiymətini göstərir.')}
        </p>
        <FamilyTree />
      </section>

      {/* ---------------- next */}
      <section className="mx-auto max-w-7xl px-5 pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { to: '/playground/chisq', t: L('Play with the shapes', 'Formalarla oynayın'), d: L('Drag the degrees of freedom and watch every number update: mean, variance, skewness, kurtosis.', 'Sərbəstlik dərəcələrini dəyişin və bütün ədədi xarakteristikaların necə yeniləndiyinə baxın: orta qiymət, dispersiya, asimmetriya, ekssess.') },
            { to: '/simulate', t: L('Build them yourself', 'Özünüz qurun'), d: L('Rain Normal numbers through the recipe and watch the histogram grow into the exact curve.', 'Normal ədədləri reseptdən keçirin və histoqramın dəqiq nəzəri əyriyə necə çevrildiyini izləyin.') },
            { to: '/tests', t: L('Use them to decide', 'Qərar vermək üçün istifadə edin'), d: L('Is the die fair? Is model B better? Five animated steps from question to verdict.', 'Zər ədalətlidirmi? B modeli daha yaxşıdırmı? Sualdan nəticəyə qədər beş animasiyalı addım.') },
          ].map((c) => (
            <Link key={c.to} to={c.to} className="group rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-ink">
              <h3 className="text-lg font-semibold">{c.t} <span className="inline-block transition-transform group-hover:translate-x-1">→</span></h3>
              <p className="mt-2 text-sm text-ink-2">{c.d}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
