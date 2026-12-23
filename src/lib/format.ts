export const money = (n: number, currency = '') => `${currency ? `${currency} ` : ''}${Math.round(n).toLocaleString('en-KE').replace(/^-0$/, '0')}`
export const compact = (n: number) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const percent = (n: number | null) => (n === null ? 'n/a' : `${n.toFixed(1)}%`)

export function years(n: number | null): string {
  if (n === null) return 'Never'
  let whole = Math.floor(n)
  let months = Math.round((n - whole) * 12)
  if (months === 12) [whole, months] = [whole + 1, 0]
  const part = (v: number, word: string) => (v ? `${v} ${word}${v === 1 ? '' : 's'}` : '')
  return [part(whole, 'year'), part(months, 'month')].filter(Boolean).join(' ') || 'At once'
}

/** Round tick values that cover the range and always include zero. */
export function ticks(min: number, max: number, count = 5): number[] {
  const [low, high] = [Math.min(min, 0), Math.max(max, 0)]
  if (low === high) return [0, 1]
  const rough = (high - low) / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  const first = Math.floor(low / step)
  return Array.from({ length: Math.ceil(high / step) - first + 1 }, (_, i) => (first + i) * step)
}
