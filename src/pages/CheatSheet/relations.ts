import type { Bi } from '../../i18n'

/** The four family relationships, shared by the cheat sheet and the course report. `why` is LaTeX per language. */
export const RELATIONS: { tex: Bi; plain: Bi; why: Bi }[] = [
  {
    tex: { en: 'T\\sim t(k)\\;\\Rightarrow\\; T^2\\sim F(1,k)', az: 'T\\sim t(k)\\;\\Rightarrow\\; T^2\\sim F(1,k)' },
    plain: {
      en: 'Square a t and you get an F with one numerator degree of freedom.',
      az: 't kəmiyyətini kvadrata yüksəltsəniz, surətində bir sərbəstlik dərəcəsi olan F paylanması alınır.',
    },
    why: {
      en: 'T^2=\\frac{Z^2/1}{V/k}\\text{ and }Z^2\\sim\\chi^2(1)',
      az: 'T^2=\\frac{Z^2/1}{V/k}\\text{ və }Z^2\\sim\\chi^2(1)',
    },
  },
  {
    tex: { en: 't(k)\\xrightarrow{\\;k\\to\\infty\\;}N(0,1)', az: 't(k)\\xrightarrow{\\;k\\to\\infty\\;}N(0,1)' },
    plain: {
      en: 'With lots of data, t forgets its doubt and becomes the Normal.',
      az: 'Məlumat çox olanda t paylanması “şübhəsini unudur” və Normal paylanmaya çevrilir.',
    },
    why: {
      en: 'V/k\\to 1\\text{ by the law of large numbers}',
      az: 'V/k\\to 1\\text{ (böyük ədədlər qanunu)}',
    },
  },
  {
    tex: { en: '\\chi^2(k)\\approx N(k,\\,2k)\\quad(k\\text{ large})', az: '\\chi^2(k)\\approx N(k,\\,2k)\\quad(k\\text{ böyük olduqda})' },
    plain: {
      en: 'A sum of many squared Normals is itself almost a bell curve.',
      az: 'Çoxlu sayda kvadrata yüksəldilmiş Normal kəmiyyətin cəmi özü də təxminən zəng əyrisi formasında olur.',
    },
    why: {
      en: '\\text{CLT: } Z_i^2 \\text{ has mean } 1,\\text{ variance } 2',
      az: '\\text{MLT: } Z_i^2 \\text{ üçün orta qiymət } 1,\\text{ dispersiya } 2',
    },
  },
  {
    tex: { en: 'd_1F(d_1,d_2)\\xrightarrow{\\;d_2\\to\\infty\\;}\\chi^2(d_1)', az: 'd_1F(d_1,d_2)\\xrightarrow{\\;d_2\\to\\infty\\;}\\chi^2(d_1)' },
    plain: {
      en: 'When the bottom chi-square is huge, the F ratio is just a scaled chi-square.',
      az: 'Məxrəcdəki xi-kvadratın sərbəstlik dərəcələri çox böyük olanda F nisbəti sadəcə miqyaslanmış xi-kvadrata çevrilir.',
    },
    why: {
      en: 'V/d_2\\to 1,\\text{ so } d_1F\\to U',
      az: 'V/d_2\\to 1,\\text{ deməli } d_1F\\to U',
    },
  },
]
