# The Normal Family: χ², t and F as a story

**English** · [Azərbaycanca](README.md)

An interactive web app for the course **Probability Theory and Mathematical Statistics**.
Topic: *Some statistical distributions (Chi-square, Student's t, Fisher's F) and their numerical characteristics.*

Most courses teach these distributions as formulas. This app tells them as a story with one ingredient, a
standard Normal number Z. Square it and you get χ²(1). Add k squares and you get χ²(k). Divide a Normal by the
square root of a scaled χ² and you get t. Take the ratio of two scaled χ²'s and you get F.

Every screen opens with one plain sentence and one live visual. Formulas, proofs and edge cases sit behind
**Show the math**, and jargon has hover/focus tooltips written in everyday words.

## Setup

```bash
npm install && npm run dev      # http://localhost:5173
npm test                        # 264 Vitest tests (math core vs scipy, tests, ML, challenges)
npm run build                   # type-check (strict) + production build into dist/
python scripts/reference.py     # optional: regenerate scipy reference values (needs numpy + scipy)
```

## What is inside

| Route | Section | What you can do |
|---|---|---|
| `/` | **Meet the family** | Scrollytelling origin story (Z → Z² → χ² → t → F), then a clickable family tree. Each relationship plays a live visual proof where the distance between the two curves shrinks to 0. |
| `/playground/:family` | **Playground** | Big morphing density (curves morph *through* intermediate df), personality card, live numerical characteristics with meaning, formula and chart markers (mean line, ±sd band, mode dot, median), compare mode, and a critical value finder with a live p-value. |
| `/simulate` | **Simulation Lab** | Normal samples "rain" through the recipe into a growing histogram under the exact curve. Web Worker, 1×–100× speed, seed, N, pause/reset. Empirical vs. theoretical moments, a log–log error plot (1/√N), Q-Q plot, Kolmogorov–Smirnov D and p. |
| `/tests` | **Test Lab** | χ² goodness of fit, χ² independence, CI for a variance, one-sample / Welch / paired t, F for variances, one-way ANOVA. Each runs the same 5 animated steps: Question → Statistic → Distribution → Rejection region → Verdict. You can paste your own CSV data. |
| `/ml` | **Where AI uses this** | χ² feature selection (SelectKBest(chi2)), naive vs. Nadeau–Bengio corrected CV t-test, A/B testing, regression coefficient t, overall regression F, nested-model partial F, f_classif. Each ends with an Engineer's note. |
| `/challenges` | **Challenges** | 10 problems (easy → hard) with tolerance-checked answers, hints, step-by-step KaTeX solutions and a chart. Infinite mode with seeded random parameters. Progress is saved in localStorage. |
| `/cheatsheet`, `/report` | **Cheat sheet & report** | One-page summary with live critical-value tables and Cochran's theorem, plus a print-ready A4 "Course report" (Print → Save as PDF). |

Signature colors are the same everywhere: Normal gray, χ² blue, t teal, F orange. The app has light and dark
modes, keyboard-accessible sliders (arrow keys), and honors `prefers-reduced-motion`. The whole interface is bilingual: Azerbaijani (default) and English, switchable with the AZ / EN toggle in the header (`src/i18n.tsx`).

## Architecture

```
scripts/reference.py        scipy.stats / scipy.special → src/math/__tests__/reference.json
src/math/                   pure TypeScript, no DOM, no stats libraries
  special.ts                logGamma, gammaP/Q, betaInc, erf/erfc
  quantile.ts               safeguarded Newton + bisection quantile solver
  normal.ts chisq.ts studentt.ts fisherf.ts   pdf, logPdf, cdf, sf, quantile, moments
  types.ts                  Distribution interface; MomentValue = finite | infinite | undefined (with a reason)
  rng.ts                    mulberry32 PRNG, Box–Muller, samplers built literally from Normals
  stats.ts                  sample/running moments, KS statistic + p-value, Q-Q points, histogram
  tests.ts                  hypothesis tests returning statistic, distribution, p, critical values, effect sizes
  ml.ts                     χ² scores, f_classif, OLS (t and F), nested F, CV t-tests, seeded synthetic data
src/sim/worker.ts           Monte Carlo Web Worker (moments, histogram, KS, Q-Q computed off the main thread)
src/charts/DistChart.tsx    reusable D3 + SVG density chart (curves, regions, bands, markers, histogram)
src/components/ui.tsx       Tex (KaTeX), MathToggle, Term (glossary tooltip), Slider, Segmented, Card…
src/content/                plain-English glossary and per-distribution text/formulas
src/pages/…                 Landing, Playground, SimLab, TestLab, ML, Challenges, CheatSheet/Report
```

Stack: Vite, React 18, TypeScript (strict), Tailwind CSS v4, Framer Motion, D3, KaTeX, Vitest.
Pages are lazy-loaded, and the simulation runs in a module Web Worker so the UI never blocks.

## Numerical methods and accuracy

| Quantity | Method |
|---|---|
| ln Γ(x) | Lanczos approximation (g = 7, 9 coefficients) with the reflection formula for x < ½ |
| P(a,x), Q(a,x) | Power series for x < a+1, otherwise a continued fraction by the modified Lentz algorithm. Q is computed directly, so upper tails keep relative precision. |
| I_x(a,b) | Continued fraction (Lentz) with the symmetry I_x(a,b) = 1 − I_{1−x}(b,a). The caller passes an exactly computed 1−x to avoid cancellation (used by t and F). |
| erf / erfc, Φ | erfc(x) = Q(½, x²). Φ⁻¹ starts from Acklam's rational approximation, then gets Newton refinement. |
| χ² cdf / sf | P(k/2, x/2) / Q(k/2, x/2) |
| t cdf | ½·I_{k/(k+x²)}(k/2, ½) for the tail, by symmetry |
| F cdf / sf | I_{d₁x/(d₁x+d₂)}(d₁/2, d₂/2) and its exact complement |
| Quantiles | Newton–Raphson on F(x) = p (lower half) or S(x) = 1−p (upper half). A bracket is kept, and any step that leaves it falls back to bisection (geometric bisection on positive supports). Starting points: Wilson–Hilferty for χ², Cornish–Fisher for t, and the exact Cauchy/t(2) formulas for k = 1, 2. |
| Median | Solved numerically as quantile(½) |
| Sampling | mulberry32 → Box–Muller → χ² = ΣZ², t = Z/√(V/k), F = (U/d₁)/(V/d₂) |
| Running moments | Welford/Terriberry one-pass updates for mean, M₂, M₃, M₄ |
| KS p-value | Kolmogorov limiting series with Stephens' correction (√n + 0.12 + 0.11/√n)·D |

**Verification.** `src/math/__tests__/reference.test.ts` compares every function against scipy over hundreds of
points. The Normal is tested with 3 parameter sets, χ² with k ∈ {1, 2, 3, 4, 5, 7.5, 10, 30, 100, 500},
t with k ∈ {1, 2, 3, 4, 5, 6, 9, 10, 30, 100, 1000}, and F with 15 (d₁, d₂) pairs including (1,1), (1,2), (2,1)
and (2,2). Each case checks pdf, cdf, sf, ppf at p from 10⁻⁶ to 0.9999, mean, variance, skewness, excess
kurtosis and median, plus logGamma, P(a,x) and I_x(a,b) directly. The pass criterion is a **relative error ≤ 10⁻⁶**
(or absolute ≤ 10⁻¹² for values near 0), which is stricter than an absolute 10⁻⁶ on probabilities.
The hypothesis tests (one-sample, Welch, paired, χ² GOF and independence, ANOVA, F for variances, variance CI)
and the ML statistics (OLS β, R², overall F, coefficient t and p, sklearn-style χ² and f_classif) are also
checked against scipy/numpy.

**One deliberate deviation.** For t(1) (Cauchy), scipy reports the mean as `inf`. The app reports it as
*undefined*: E|X| = ∞ in both tails, so ∫x f(x)dx has the form ∞ − ∞. The test documents this exception
explicitly. Every other existence convention matches scipy. For example, t's variance is ∞ for 1 < k ≤ 2, the
kurtosis is ∞ for 2 < k ≤ 4, and F's skewness is undefined for d₂ ≤ 6.

## Numerical characteristics implemented

- **χ²(k):** E = k, Var = 2k, Mode = max(k−2, 0), γ₁ = √(8/k), γ₂ = 12/k
- **t(k):** E = 0 (k > 1), Var = k/(k−2) (k > 2), γ₁ = 0 (k > 3), γ₂ = 6/(k−4) (k > 4)
- **F(d₁, d₂):** E = d₂/(d₂−2) (d₂ > 2), Var = 2d₂²(d₁+d₂−2) / (d₁(d₂−2)²(d₂−4)) (d₂ > 4),
  Mode = ((d₁−2)/d₁)·(d₂/(d₂+2)) (d₁ > 2), skewness (d₂ > 6), excess kurtosis (d₂ > 8)

When a moment does not exist, the UI shows "∞" or "undefined" with a plain explanation, such as
"the tails are so heavy the average never settles."

## Connections to machine learning

- **χ²** scores count features against class labels, as in `SelectKBest(chi2)` in scikit-learn.
- **t** is used to compare two models on cross-validation folds. The naive paired t-test is overconfident
  because the folds share training data. The corrected resampled t-test of Nadeau & Bengio (2003) inflates the
  variance by (1/J + n_test/n_train). The same t-statistic appears in A/B tests and as the t-value of each
  regression coefficient.
- **F** appears in the overall regression test F = (R²/p) / ((1−R²)/(n−p−1)), in nested model comparison
  (partial F, where F = t² when one feature is added), and in ANOVA-based feature scoring (`f_classif`).
- The Engineer's notes cover multiple testing (Bonferroni/FDR), p-hacking and peeking, how a huge N makes
  everything "significant", and effect size vs. p-value.

## References

1. G. Casella, R. L. Berger. *Statistical Inference*, 2nd ed. Duxbury, 2002.
2. L. Wasserman. *All of Statistics: A Concise Course in Statistical Inference.* Springer, 2004.
3. C. Nadeau, Y. Bengio. "Inference for the Generalization Error." *Machine Learning* 52, 239–281 (2003).
4. scikit-learn documentation: `sklearn.feature_selection.chi2`, `f_classif`, `SelectKBest`; model evaluation.
5. W. H. Press et al. *Numerical Recipes*, 3rd ed., §6.1–6.4 (gamma, incomplete gamma/beta, Lentz's method).
6. P. J. Acklam. An algorithm for computing the inverse normal cumulative distribution function (2003).
