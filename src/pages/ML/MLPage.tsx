import { PageHeader, Swatch } from '../../components/ui'
import { COLOR } from '../../theme'
import { useLang } from '../../i18n'
import { ChiSelection } from './ChiSelection'
import { ModelCompare } from './ModelCompare'
import { ABTest } from './ABTest'
import { RegressionF, RegressionNote, RegressionT } from './Regression'
import { FClassifDemo } from './FClassifDemo'
import { Demo, EngineerNote } from './common'

export default function MLPage() {
  const { L } = useLang()
  const SECTIONS = [
    { href: '#chi2', label: L('χ²: picking features', 'χ²: əlamətlərin seçilməsi'), color: COLOR.chisq },
    { href: '#cv', label: L('t: comparing models', 't: modellərin müqayisəsi'), color: COLOR.t },
    { href: '#ftest', label: L('F: judging regressions', 'F: reqressiyanın qiymətləndirilməsi'), color: COLOR.f },
  ]
  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHeader
        kicker={L('Where AI uses this', 'Süni intellektdə harada istifadə olunur')}
        title={L(
          'The same three curves decide which features, models and launches survive.',
          'Hansı əlamətin, hansı modelin və hansı yeniliyin qalacağına eyni üç əyri qərar verir.',
        )}
        lead={L(
          'Machine learning is full of “is this difference real or just noise?” questions. χ² picks useful features, t tells you whether a new model truly beats the old one, and F judges whether a regression explains anything. Every demo below runs live on small synthetic data.',
          'Maşın öyrənməsi “bu fərq realdır, yoxsa sadəcə təsadüfi küydür?” sualları ilə doludur. χ² faydalı əlamətləri seçir, t yeni modelin köhnəsindən həqiqətən yaxşı olub-olmadığını deyir, F isə reqressiya modelinin ümumiyyətlə nəyisə izah edib-etmədiyini qiymətləndirir. Aşağıdakı bütün nümunələr kiçik süni (sintetik) məlumatlar üzərində canlı işləyir: parametrləri dəyişib nəticənin necə dəyişdiyini görə bilərsiniz.',
        )}
      />
      <nav aria-label={L('Demos', 'Nümunələr')} className="mb-8 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a key={s.href} href={s.href} onClick={(e) => { e.preventDefault(); document.querySelector(s.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-1.5 text-sm text-ink-2 hover:text-ink">
            <Swatch color={s.color} />{s.label}
          </a>
        ))}
      </nav>

      <div className="space-y-10">
        <ChiSelection />

        <ModelCompare />

        <Demo
          kicker={L('t · experiments and coefficients', 't · təcrübələr və əmsallar')}
          color={COLOR.t}
          title={L('Two more places the t-curve shows up every day', 't-əyrisinin hər gün rast gəlindiyi daha iki yer')}
          lead={L(
            'Online experiments compare two averages; regression reports a t-statistic for every coefficient. Both divide an estimate by its estimated uncertainty, which is the t recipe.',
            'Onlayn təcrübələr (A/B testləri) iki orta qiyməti müqayisə edir; reqressiya isə hər əmsal üçün t-statistika verir. Hər ikisində eyni şey edilir: qiymətləndirmə onun qiymətləndirilmiş qeyri-müəyyənliyinə bölünür. Bu, məhz t paylanmasının “resepti”dir: Normal kəmiyyət ÷ √(χ²/k).',
          )}
        >
          <ABTest />
          <div className="border-t border-line pt-5"><RegressionT /></div>
          <EngineerNote
            production={L(
              'A/B testing platforms (product experiments, ad and ranking launches) run Welch-type t-tests or their large-sample z versions on every metric, every day. Regression t-tables appear in every OLS summary.',
              'A/B test platformaları (məhsul təcrübələri, reklam və sıralama alqoritmlərinin yenilənməsi) hər gün, hər metrika üçün Uelç tipli t-testləri və ya onların böyük seçmələr üçün z-variantlarını işlədir. Reqressiya əmsallarının t-cədvəli isə istənilən OLS (ən kiçik kvadratlar) xülasəsində görünür.',
            )}
            pitfalls={[
              { title: L('Peeking', 'Tez-tez “baxmaq”'), body: L('Checking the p-value every hour and stopping when it dips below 0.05 inflates false positives far above 5%. Fix the sample size in advance or use sequential tests.', 'p-qiyməti hər saat yoxlayıb 0,05-dən aşağı düşən kimi təcrübəni dayandırmaq yalançı “uğurların” payını 5%-dən çox yuxarı qaldırır. Seçmənin həcmini əvvəlcədən müəyyən edin və ya ardıcıl (sequential) testlərdən istifadə edin.') },
              { title: L('Many metrics', 'Çoxlu metrika'), body: L('Twenty metrics at α = 0.05 give one false “win” on average. Pick one primary metric or correct with Bonferroni.', 'α = 0,05 səviyyəsində iyirmi metrika yoxlasanız, orta hesabla biri sırf təsadüfən “uğurlu” görünəcək. Bir əsas metrika seçin və ya Bonferroni düzəlişi tətbiq edin.') },
              { title: L('Huge N', 'Çox böyük N'), body: L('Big platforms detect differences of 0.1%. Report the confidence interval and decide if the effect pays for itself.', 'Böyük platformalar 0,1%-lik fərqi belə “aşkar edir”. Etibarlılıq intervalını göstərin və effektin praktikada xərcinə dəyib-dəymədiyinə qərar verin.') },
              { title: L('Effect size vs p-value', 'Effekt ölçüsü və p-qiymət'), body: L('p measures surprise, not importance. A tiny p with a negligible Cohen’s d is a real but useless difference.', 'p-qiymət əhəmiyyəti deyil, təəccübü ölçür. Çox kiçik p, amma cüzi Koen d-si — real, lakin faydasız fərq deməkdir.') },
            ]}
          />
        </Demo>

        <Demo
          id="ftest"
          kicker={L('F · regression and feature screening', 'F · reqressiya və əlamətlərin süzgəcdən keçirilməsi')}
          color={COLOR.f}
          title={L('Is the model, or the extra feature, earning its keep?', 'Model və ya əlavə əlamət öz yerini doğruldurmu?')}
          lead={L(
            'F compares two variances: what the model explains against what it leaves unexplained. That one idea powers the overall regression test, nested model comparison and ANOVA-based feature selection.',
            'F iki dispersiyanı müqayisə edir: modelin izah etdiyi dəyişkənliyi və izah etmədən qoyduğu qalığı. Bu yeganə ideya həm reqressiyanın ümumi testinin, həm iç-içə modellərin müqayisəsinin, həm də ANOVA-ya əsaslanan əlamət seçiminin əsasında durur.',
          )}
        >
          <RegressionF />
          <RegressionNote />
          <div className="border-t border-line pt-5"><FClassifDemo /></div>
        </Demo>
      </div>
    </div>
  )
}
