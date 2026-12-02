import { describe, expect, it } from 'vitest'
import { check, courseProblems, parseAnswer, randomProblem } from '../problems'

describe('challenge problems', () => {
  const course = courseProblems()

  it('has 10 course problems ordered easy → hard', () => {
    expect(course).toHaveLength(10)
    const rank = { Easy: 0, Medium: 1, Hard: 2 }
    for (let i = 1; i < course.length; i++) expect(rank[course[i].level]).toBeGreaterThanOrEqual(rank[course[i - 1].level])
  })

  const seeds = Array.from({ length: 300 }, (_, i) => i * 7919 + 13)
  const all = [...course, ...seeds.map(randomProblem)]

  it('every answer is finite and accepted by its own checker', () => {
    for (const p of all) {
      expect(Number.isFinite(p.answer), `${p.id} answer`).toBe(true)
      expect(check(p, p.answer), p.id).toBe(true)
      // a value rounded to 4 significant digits is accepted too (answers written from tables)
      expect(check(p, Number(p.answer.toPrecision(4))), `${p.id} rounded`).toBe(true)
    }
  })

  it('every checker rejects clearly wrong answers', () => {
    for (const p of all) {
      expect(check(p, p.answer * 1.1 + 0.1), p.id).toBe(false)
      expect(check(p, NaN), p.id).toBe(false)
    }
  })

  it('infinite mode is reproducible by seed and covers every template', () => {
    expect(randomProblem(4242)).toEqual(randomProblem(4242))
    const templates = new Set(seeds.map((s) => randomProblem(s).template))
    expect(templates.size).toBe(11)
  })

  it('every problem text exists in both English and Azerbaijani', () => {
    const filled = (b: unknown) => typeof b === 'string' ? b.length > 0 : !!b && (b as { en: string }).en.length > 0 && (b as { az: string }).az.length > 0
    for (const p of all) {
      for (const f of [p.title, p.topic, p.statement, p.ask, p.hint, p.explain, ...p.steps]) expect(filled(f), p.id).toBe(true)
      for (const m of p.chart.marks ?? []) expect(filled(m.label), p.id).toBe(true)
    }
  })

  it('parses answers written in different styles', () => {
    expect(parseAnswer(' 2,228 ')).toBe(2.228)
    expect(parseAnswer('−1.5')).toBe(-1.5)
    expect(Number.isNaN(parseAnswer(''))).toBe(true)
  })
})
