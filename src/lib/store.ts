import type { Project, Year } from './appraisal'

export interface Sheet { currency: string; rate: number; projects: Project[] }

export const MAX_PROJECTS = 4 // as many as the charts can keep apart by color
export const MAX_YEARS = 30

export const sample = (): Sheet => ({
  currency: 'KES',
  rate: 12,
  projects: [
    { id: 1, name: 'Solar panels', initial: 900_000, years: [230, 240, 250, 260, 270, 280].map((b) => ({ benefit: b * 1000, cost: 15_000 })) },
    { id: 2, name: 'New delivery van', initial: 650_000, years: [320, 330, 310, 290].map((b, i) => ({ benefit: b * 1000, cost: (60 + i * 15) * 1000 })) },
    { id: 3, name: 'Online shop', initial: 300_000, years: [40, 120, 210, 260].map((b) => ({ benefit: b * 1000, cost: 45_000 })) },
  ],
})

const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e15 ? v : 0)

/** Makes whatever was saved, shared or imported safe to use, or returns null if it isn't one of our sheets. */
export function clean(raw: unknown): Sheet | null {
  if (typeof raw !== 'object' || raw === null || !Array.isArray((raw as Sheet).projects)) return null
  const { currency, rate, projects } = raw as Sheet
  return {
    currency: typeof currency === 'string' ? currency.slice(0, 5) : 'KES',
    rate: Math.min(Math.max(number(rate), 0), 100),
    projects: projects.slice(0, MAX_PROJECTS).map((p, i) => ({
      id: i + 1,
      name: String(p?.name ?? '').slice(0, 60) || `Project ${i + 1}`,
      initial: Math.max(number(p?.initial), 0),
      years: (Array.isArray(p?.years) ? p.years : []).slice(0, MAX_YEARS).map((y) => ({ benefit: number(y?.benefit), cost: number(y?.cost) })),
    })),
  }
}

/** A sheet as text that fits in a link. The data stays in the link itself and is never sent to a server. */
export const toLink = (s: Sheet) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export function fromLink(text: string): Sheet | null {
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    return clean(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

/**
 * Reads "year, benefit, cost" rows pasted from a spreadsheet (tabs) or a CSV (commas or semicolons). Thousands commas
 * are fine except in a CSV that is split on commas. A first row of headings is skipped.
 */
export function parseRows(text: string): Year[] {
  const amount = (cell: string | undefined) => Number((cell ?? '').replace(/[^\d.-]/g, '') || 0)
  const separator = ['\t', ';'].find((s) => text.includes(s)) ?? ','
  return text.split(/\r?\n/).map((row) => row.split(separator)).filter((cells) => /^\s*\d/.test(cells[0] ?? ''))
    .map((cells) => ({ benefit: amount(cells[1]), cost: amount(cells[2]) })).slice(0, MAX_YEARS)
}

const KEY = 'invest-appraisal'
export function load(): Sheet {
  const shared = location.hash.startsWith('#s=') ? fromLink(location.hash.slice(3)) : null
  if (shared) return shared
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? sample()
  } catch {
    return sample()
  }
}
export function save(sheet: Sheet) {
  try { localStorage.setItem(KEY, JSON.stringify(sheet)) } catch { /* private window: it simply isn't kept */ }
}
