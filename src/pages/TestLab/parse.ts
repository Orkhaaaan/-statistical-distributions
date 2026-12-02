/** Friendly parsers for pasted data (comma, semicolon, whitespace, tab or newline separated). Messages in AZ/EN. */
import type { Lang } from '../../i18n'

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

/**
 * @param what  bilingual description of the sample, e.g. { en: 'this sample', az: 'bu seçmə' }
 */
export function parseNumbers(text: string, what: { en: string; az: string } = { en: 'this sample', az: 'bu seçmə' }, minN = 2, lang: Lang = 'en'): Parsed<number[]> {
  const az = lang === 'az'
  const tokens = text.split(/[\s,;]+/).filter((t) => t.length > 0)
  if (tokens.length === 0) {
    return { ok: false, error: az
      ? `${capital(what.az)} boşdur. Bir neçə ədəd yapışdırın, məsələn: 4.2, 5.1, 3.9`
      : `${capital(what.en)} is empty. Paste some numbers, e.g. 4.2, 5.1, 3.9` }
  }
  const bad = tokens.filter((t) => !Number.isFinite(Number(t)))
  if (bad.length) {
    return { ok: false, error: az
      ? `${capital(what.az)} daxilindəki “${bad[0]}” ədəd deyil. Onluq kəsr üçün nöqtədən (4.2), qiymətlər arasında isə vergül, boşluq və ya yeni sətirdən istifadə edin.`
      : `“${bad[0]}” in ${what.en} is not a number. Use a dot for decimals and commas, spaces or new lines between values.` }
  }
  const xs = tokens.map(Number)
  if (xs.length < minN) {
    return { ok: false, error: az
      ? `${capital(what.az)} üçün ən azı ${minN} qiymət lazımdır (hazırda ${xs.length} var).`
      : `${capital(what.en)} needs at least ${minN} values (it has ${xs.length}).` }
  }
  return { ok: true, value: xs }
}

/** Groups for ANOVA: either one group per line (optional "Name: 1, 2, 3") or one group per column (optional header row). */
export function parseGroups(text: string, layout: 'lines' | 'columns', lang: Lang = 'en'): Parsed<{ names: string[]; groups: number[][] }> {
  const az = lang === 'az'
  const groupWord = az ? 'Qrup' : 'Group'
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0)
  if (lines.length === 0) {
    return { ok: false, error: az ? 'Hələ məlumat yoxdur. Hər sətirdə (və ya hər sütunda) bir qrup yapışdırın.' : 'No data yet. Paste one group per line (or per column).' }
  }
  const names: string[] = []
  const groups: number[][] = []
  if (layout === 'lines') {
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i]
      let name = `${groupWord} ${i + 1}`
      const m = line.match(/^([^:]+):(.*)$/)
      if (m) { name = m[1].trim(); line = m[2] }
      const r = parseNumbers(line, { en: `line ${i + 1} (${name})`, az: `${i + 1}-ci sətir (${name})` }, 2, lang)
      if (!r.ok) return r
      names.push(name)
      groups.push(r.value)
    }
  } else {
    const rows = lines.map((l) => l.split(/[,;\t]|\s+/).map((c) => c.trim()))
    let start = 0
    const header = rows[0]
    const headerIsText = header.some((c) => c !== '' && !Number.isFinite(Number(c)))
    const ncol = Math.max(...rows.map((r) => r.length))
    for (let j = 0; j < ncol; j++) { names.push(headerIsText ? header[j] || `${groupWord} ${j + 1}` : `${groupWord} ${j + 1}`); groups.push([]) }
    if (headerIsText) start = 1
    for (let i = start; i < rows.length; i++) {
      rows[i].forEach((c, j) => {
        if (c === '') return
        groups[j].push(Number(c))
      })
      const bad = rows[i].find((c) => c !== '' && !Number.isFinite(Number(c)))
      if (bad !== undefined) {
        return { ok: false, error: az ? `${i + 1}-ci sətirdəki “${bad}” ədəd deyil.` : `“${bad}” on row ${i + 1} is not a number.` }
      }
    }
  }
  if (groups.length < 2) return { ok: false, error: az ? 'ANOVA üçün ən azı 2 qrup lazımdır.' : 'ANOVA needs at least 2 groups.' }
  const small = groups.findIndex((g) => g.length < 2)
  if (small >= 0) {
    return { ok: false, error: az ? `“${names[small]}” qrupunda ən azı 2 qiymət olmalıdır.` : `${names[small]} needs at least 2 values.` }
  }
  return { ok: true, value: { names, groups } }
}

/** Contingency table: one row per line, counts separated by commas/spaces. */
export function parseTable(text: string, lang: Lang = 'en'): Parsed<number[][]> {
  const az = lang === 'az'
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0)
  if (lines.length < 2) return { ok: false, error: az ? 'Qoşma cədvəldə ən azı 2 sətir olmalıdır.' : 'A contingency table needs at least 2 rows.' }
  const rows: number[][] = []
  for (let i = 0; i < lines.length; i++) {
    const r = parseNumbers(lines[i], { en: `row ${i + 1}`, az: `${i + 1}-ci sətir` }, 2, lang)
    if (!r.ok) return r
    rows.push(r.value)
  }
  return validateTable(rows, lang)
}

export function validateTable(rows: number[][], lang: Lang = 'en'): Parsed<number[][]> {
  const az = lang === 'az'
  const c = rows[0]?.length ?? 0
  if (rows.length < 2 || c < 2) return { ok: false, error: az ? 'Cədvəldə ən azı 2 sətir və 2 sütun olmalıdır.' : 'The table needs at least 2 rows and 2 columns.' }
  if (rows.some((r) => r.length !== c)) return { ok: false, error: az ? 'Bütün sətirlərdə eyni sayda qiymət olmalıdır.' : 'Every row must have the same number of counts.' }
  if (rows.some((r) => r.some((v) => v < 0 || !Number.isInteger(v)))) {
    return { ok: false, error: az ? 'Saylar 0-dan böyük və ya bərabər tam ədədlər olmalıdır (bu, tezliklər cədvəlidir).' : 'Counts must be whole numbers ≥ 0.' }
  }
  const rowZero = rows.findIndex((r) => r.every((v) => v === 0))
  if (rowZero >= 0) {
    return { ok: false, error: az
      ? `${rowZero + 1}-ci sətirdə bütün qiymətlər sıfırdır, ona görə gözlənilən saylar da 0 olardı (sıfıra bölmək olmaz). Onu silin və ya say əlavə edin.`
      : `Row ${rowZero + 1} is all zeros, so its expected counts would be 0. Remove it or add counts.` }
  }
  for (let j = 0; j < c; j++) {
    if (rows.every((r) => r[j] === 0)) {
      return { ok: false, error: az ? `${j + 1}-ci sütunda bütün qiymətlər sıfırdır. Onu silin və ya say əlavə edin.` : `Column ${j + 1} is all zeros. Remove it or add counts.` }
    }
  }
  return { ok: true, value: rows }
}

function capital(s: string) { return s.charAt(0).toUpperCase() + s.slice(1) }
