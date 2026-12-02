/** Number formatting for tabular display. */
export function fmt(x: number, digits = 4): string {
  if (Number.isNaN(x)) return '—'
  if (x === Infinity) return '∞'
  if (x === -Infinity) return '−∞'
  const a = Math.abs(x)
  if (a !== 0 && (a < 1e-4 || a >= 1e6)) return x.toExponential(Math.max(1, digits - 2)).replace('-', '−')
  const s = x.toFixed(digits)
  return s.replace(/^-/, '−')
}

/** Short formatting with significant digits, trimming trailing zeros. */
export function fmtShort(x: number, sig = 3): string {
  if (!Number.isFinite(x)) return fmt(x)
  if (x === 0) return '0'
  const a = Math.abs(x)
  if (a < 1e-3 || a >= 1e5) return x.toExponential(sig - 1).replace('-', '−')
  return (+x.toPrecision(sig)).toString().replace(/^-/, '−')
}

export function fmtP(p: number): string {
  if (Number.isNaN(p)) return '—'
  if (p < 1e-4) return p.toExponential(2).replace('-', '−')
  return p.toFixed(4)
}
