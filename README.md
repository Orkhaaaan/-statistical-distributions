# Normal ailəsi: χ², t və F paylanmaları bir hekayə kimi

[English](README.en.md) · **Azərbaycanca**

**Ehtimal nəzəriyyəsi və riyazi statistika** fənni üçün interaktiv veb-tətbiq.
Mövzu: *Bəzi statistik paylanmalar (Xi-kvadrat, Styudent t, Fişer F) və onların ədədi xarakteristikaları.*

Dərsliklərdə bu paylanmalar adətən bir-birindən ayrı formullar kimi verilir. Bu tətbiqdə isə hamısı **bir
tərkib hissəsindən** qurulan bir hekayədir: standart normal təsadüfi kəmiyyət Z.

- Z-ni kvadrata yüksəlt → **χ²(1)** alınır.
- k sayda müstəqil Z²-ni topla → **χ²(k)** alınır.
- Normal ədədi, sərbəstlik dərəcəsinə bölünmüş χ²-nin kökünə böl → **Styudent t(k)** alınır.
- Sərbəstlik dərəcələrinə bölünmüş iki müstəqil χ²-nin nisbətini götür → **Fişer F(d₁, d₂)** alınır.

Hər ekran əvvəlcə **bir sadə cümlə və bir canlı qrafik** göstərir. Formullar, isbatlar və xüsusi hallar
**"Riyazi izahı göstər"** düyməsinin arxasındadır. Altından xətt çəkilmiş terminlərin üzərinə gəldikdə (və ya
klaviatura ilə fokuslandıqda) gündəlik dildə yazılmış izah açılır.

Interfeys **iki dillidir**: Azərbaycan dili (əsas) və İngilis dili. Dil yuxarı sağ küncdəki **AZ / EN**
düyməsi ilə dəyişdirilir və seçim brauzerdə yadda saxlanılır.

## Necə işə salmaq olar

Kompüterdə [Node.js](https://nodejs.org) (18 və ya daha yeni) quraşdırılmalıdır.

```bash
npm install          # asılılıqları bir dəfə yükləyin
npm run dev          # tətbiqi açın: http://localhost:5173
npm test             # 264 avtomatik test (riyazi nüvə scipy ilə müqayisə, testlər, ML, tapşırıqlar)
npm run build        # ciddi tip yoxlaması + dist/ qovluğuna istehsal versiyası
python scripts/reference.py   # (istəyə görə) scipy istinad qiymətlərini yenidən yaradın; numpy + scipy lazımdır
```

## Tətbiqin bölmələri

| Ünvan | Bölmə | Nə etmək olar |
|---|---|---|
| `/` | **Hekayə** | Addım-addım sürüşdürmə hekayəsi: Z → Z² → χ² → t → F. Sonda kliklənə bilən "ailə ağacı" var: hər əlaqəyə basdıqda canlı vizual isbat oynanılır və iki əyri arasındakı fərq gözünüzün qarşısında sıfıra enir. |
| `/playground/:family` | **Oyun meydançası** | Parametr sürüşdürücüsünü hərəkət etdirdikcə sıxlıq əyrisi rəvan dəyişir. Paylanmanın "xarakteri" kartı, canlı ədədi xarakteristikalar (riyazi gözləmə, dispersiya, moda, mediana, asimmetriya, ekses) — hər birinin mənası, formulu və qrafikdə işarəsi ilə. Müqayisə rejimi və canlı p-qiymətli kritik qiymət tapıcısı. |
| `/simulate` | **Simulyasiya** | Normal ədədlər "yağış kimi" reseptdən keçir və dəqiq əyrinin altında böyüyən histoqram yaradır. Web Worker, 1×–100× sürət, toxum (seed), N, pauza/sıfırlama. Empirik və nəzəri momentlərin müqayisəsi, log–log xəta qrafiki (1/√N qanunu), Q-Q qrafiki, Kolmoqorov–Smirnov D və p. |
| `/tests` | **Fərziyyə testləri** | χ² uyğunluq meyarı, χ² müstəqillik meyarı, dispersiya üçün etibarlılıq intervalı, birseçməli / Uelç / cüt t-testləri, dispersiyalar üçün F-test, birfaktorlu ANOVA. Hər test eyni 5 animasiyalı addımdan keçir: **Sual → Statistika → Paylanma → Kritik oblast → Nəticə**. Öz məlumatlarınızı (CSV) yapışdıra bilərsiniz. |
| `/ml` | **Süni intellektdə** | χ² ilə əlamət seçimi (`SelectKBest(chi2)`), modellərin müqayisəsi üçün sadə və Nadeau–Bengio düzəlişli t-testi, A/B testi, reqressiya əmsallarının t-statistikası, reqressiyanın ümumi F-testi, iç-içə modellər üçün xüsusi F, `f_classif`. Hər bölmə "Mühəndis qeydi" ilə bitir. |
| `/challenges` | **Tapşırıqlar** | Asandan çətinə 10 məsələ: cavab yoxlanması (dözümlülük həddi ilə), ipuçları, KaTeX ilə addım-addım həllər və qrafik. Təsadüfi parametrlərlə "sonsuz rejim". İrəliləyiş brauzerdə saxlanılır. |
| `/cheatsheet`, `/report` | **Xülasə və hesabat** | Bir səhifəlik xülasə: canlı kritik qiymətlər cədvəlləri və Koxren teoremi. Çapa hazır A4 "Kurs hesabatı" (Çap → PDF kimi saxla). |

Hər paylanmanın öz rəngi bütün tətbiqdə eynidir: **Normal — boz, χ² — göy, t — firuzəyi, F — narıncı**.
Açıq və qaranlıq rejim var, sürüşdürücülər klaviatura ilə (ox düymələri) idarə olunur, əməliyyat sistemində
"hərəkəti azalt" seçilibsə animasiyalar söndürülür.

## Əsas anlayışlar qısaca

| Paylanma | Necə yaranır | Riyazi gözləmə | Dispersiya | Harada istifadə olunur |
|---|---|---|---|---|
| **χ²(k)** | Z₁² + … + Z_k² | k | 2k | Dispersiya üçün interval, uyğunluq və müstəqillik meyarları |
| **t(k)** | Z / √(V/k), V ~ χ²(k) | 0 (k > 1) | k/(k−2) (k > 2) | Dispersiya məlum olmadıqda orta qiymətin yoxlanması, reqressiya əmsalları |
| **F(d₁, d₂)** | (U/d₁) / (V/d₂) | d₂/(d₂−2) (d₂ > 2) | 2d₂²(d₁+d₂−2) / (d₁(d₂−2)²(d₂−4)) (d₂ > 4) | İki dispersiyanın müqayisəsi, ANOVA, reqressiyanın ümumi testi |

Əlavə xarakteristikalar:

- **χ²(k):** moda = max(k−2, 0), asimmetriya γ₁ = √(8/k), ekses γ₂ = 12/k. k artdıqca paylanma simmetrikləşir və normala yaxınlaşır.
- **t(k):** asimmetriya 0 (k > 3), ekses 6/(k−4) (k > 4). Quyruqları normaldan "ağırdır"; k → ∞ olduqda t(k) → N(0, 1).
- **F(d₁, d₂):** moda = ((d₁−2)/d₁)·(d₂/(d₂+2)) (d₁ > 2), asimmetriya d₂ > 6, ekses d₂ > 8 olduqda mövcuddur. Vacib əlaqələr: t(k)² ~ F(1, k) və 1/F(d₁, d₂) ~ F(d₂, d₁).

**Moment mövcud olmadıqda** tətbiq "∞" və ya "təyin olunmayıb" yazır və səbəbi sadə dillə izah edir. Məsələn,
t(1) (Koşi paylanması) üçün: *"quyruqlar o qədər ağırdır ki, orta qiymət heç vaxt sabitləşmir."*

## Arxitektura

```
scripts/reference.py        scipy.stats / scipy.special → src/math/__tests__/reference.json
src/math/                   təmiz TypeScript: DOM yoxdur, hazır statistika kitabxanası yoxdur
  special.ts                logGamma, natamam qamma P/Q, natamam beta, erf/erfc
  quantile.ts               qorunan Nyuton + biseksiya ilə kvantil həlledicisi
  normal.ts chisq.ts studentt.ts fisherf.ts   sıxlıq, paylanma funksiyası, quyruq, kvantil, momentlər
  types.ts                  Distribution interfeysi; MomentValue = sonlu | sonsuz | təyin olunmayıb (səbəbi ilə, iki dildə)
  rng.ts                    mulberry32 təsadüfi ədəd generatoru, Box–Muller, normal ədədlərdən qurulan seçmələr
  stats.ts                  seçmə momentləri, Kolmoqorov–Smirnov, Q-Q nöqtələri, histoqram
  tests.ts                  fərziyyə testləri: statistika, paylanma, p, kritik qiymətlər, effekt ölçüsü
  ml.ts                     χ² balları, f_classif, ƏKK (t və F), iç-içə F, CV t-testləri, sintetik məlumat
src/i18n.tsx                dil konteksti: useLang() → L(en, az), T({en, az}); AZ əsas dildir
src/sim/worker.ts           Monte Karlo üçün Web Worker (hesablama əsas axından kənarda gedir)
src/charts/DistChart.tsx    D3 + SVG ilə təkrar istifadə olunan sıxlıq qrafiki
src/components/ui.tsx       Tex (KaTeX), MathToggle, Term (lüğət izahı), Slider, Card…
src/content/                iki dilli lüğət və hər paylanma üçün mətnlər/formullar
src/pages/…                 Landing, Playground, SimLab, TestLab, ML, Challenges, CheatSheet/Report
```

Texnologiyalar: Vite, React 18, TypeScript (strict), Tailwind CSS v4, Framer Motion, D3, KaTeX, Vitest.
Səhifələr tələb olunduqda yüklənir, simulyasiya isə ayrıca Web Worker-də işlədiyi üçün interfeys donmur.

## Ədədi üsullar və dəqiqlik

Bütün riyazi funksiyalar sıfırdan yazılıb — heç bir hazır statistika kitabxanası istifadə olunmayıb.

| Kəmiyyət | Üsul |
|---|---|
| ln Γ(x) | Lanczos yaxınlaşması (g = 7, 9 əmsal), x < ½ üçün əks olunma düsturu |
| P(a,x), Q(a,x) | x < a+1 üçün qüvvət sırası, əks halda modifikasiya olunmuş Lentz alqoritmi ilə kəsilməz kəsr. Q birbaşa hesablanır, ona görə yuxarı quyruqlarda nisbi dəqiqlik itmir. |
| I_x(a,b) | Lentz kəsilməz kəsri və simmetriya I_x(a,b) = 1 − I_{1−x}(b,a). 1−x ayrıca dəqiq ötürülür ki, çıxma zamanı dəqiqlik itməsin. |
| erf / erfc, Φ | erfc(x) = Q(½, x²). Φ⁻¹ Acklam yaxınlaşmasından başlayır və Nyuton addımı ilə dəqiqləşdirilir. |
| Kvantillər | F(x) = p (aşağı yarı) və ya S(x) = 1−p (yuxarı yarı) üçün Nyuton üsulu; interval saxlanılır, ondan çıxan addım biseksiyaya keçir. Başlanğıc: χ² üçün Wilson–Hilferty, t üçün Cornish–Fisher. |
| Seçmələr | mulberry32 → Box–Muller → χ² = ΣZ², t = Z/√(V/k), F = (U/d₁)/(V/d₂) |
| Axın momentləri | Welford/Terriberry birkeçidli düsturları |
| KS p-qiyməti | Kolmoqorov sırası, Stephens düzəlişi ilə |

**Yoxlama.** `src/math/__tests__/reference.test.ts` hər funksiyanı yüzlərlə nöqtədə scipy ilə müqayisə edir:
χ² üçün k ∈ {1, 2, 3, 4, 5, 7.5, 10, 30, 100, 500}, t üçün k ∈ {1, …, 1000}, F üçün 15 (d₁, d₂) cütü. Sıxlıq,
paylanma funksiyası, quyruq, 10⁻⁶-dan 0.9999-a qədər kvantillər, dörd moment və mediana yoxlanılır. Keçid
meyarı: **nisbi xəta ≤ 10⁻⁶** (sıfıra yaxın qiymətlər üçün mütləq ≤ 10⁻¹²). Fərziyyə testləri və ML
statistikaları da scipy/numpy ilə yoxlanılır.

**Bir şüurlu fərq.** t(1) (Koşi) üçün scipy orta qiyməti `inf` göstərir. Tətbiq isə onu *təyin olunmayıb*
adlandırır: hər iki quyruqda E|X| = ∞ olduğundan ∫x f(x)dx inteqralı ∞ − ∞ şəklindədir. Bu istisna testdə
açıq şəkildə qeyd olunub.

## Maşın öyrənməsi ilə əlaqə

- **χ²** əlamətlərin sinif etiketləri ilə əlaqəsini ölçür — scikit-learn-də `SelectKBest(chi2)`.
- **t** iki modeli çarpaz yoxlama (CV) qatlarında müqayisə etmək üçün istifadə olunur. Sadə cüt t-test həddən
  artıq "əmin" olur, çünki qatlar eyni öyrətmə məlumatlarını bölüşür. Nadeau–Bengio (2003) düzəlişi dispersiyanı
  (1/J + n_test/n_train) qədər böyüdür. Eyni t-statistika A/B testlərində və reqressiya əmsallarında da var.
- **F** reqressiyanın ümumi testində F = (R²/p) / ((1−R²)/(n−p−1)), iç-içə modellərin müqayisəsində (bir əlamət
  əlavə edildikdə F = t²) və ANOVA əsaslı əlamət seçimində (`f_classif`) yaranır.
- "Mühəndis qeydləri" çoxlu müqayisə (Bonferroni/FDR), p-hacking, çox böyük N-də "hər şeyin əhəmiyyətli" olması
  və effekt ölçüsü ilə p-qiymətin fərqi barədə xəbərdarlıq edir.

## Ədəbiyyat

1. G. Casella, R. L. Berger. *Statistical Inference*, 2nd ed. Duxbury, 2002.
2. L. Wasserman. *All of Statistics: A Concise Course in Statistical Inference.* Springer, 2004.
3. C. Nadeau, Y. Bengio. "Inference for the Generalization Error." *Machine Learning* 52, 239–281 (2003).
4. scikit-learn sənədləri: `sklearn.feature_selection.chi2`, `f_classif`, `SelectKBest`.
5. W. H. Press et al. *Numerical Recipes*, 3rd ed., §6.1–6.4.
6. P. J. Acklam. An algorithm for computing the inverse normal cumulative distribution function (2003).
