export interface Year { benefit: number; cost: number }
export interface Project { id: number; name: string; initial: number; years: Year[] }

export interface Appraisal {
  /** Net cash flow of each year, starting with the money spent at the start (year 0). */
  flows: number[]
  presentValues: number[]
  /** Running total of the present values. Its last entry is the NPV. */
  cumulative: number[]
  npv: number
  payback: number | null
  discountedPayback: number | null
  irr: number | null
  /** The flows change sign more than once, so there may be several IRRs, or none that mean anything. */
  irrUnclear: boolean
  roi: number | null
  /** Present value earned for each shilling invested. */
  profitability: number | null
  /** The NPV as an equal amount each year, for comparing projects that last different lengths of time. */
  yearly: number
  /** How far every benefit could fall, in percent, before the NPV reaches zero. */
  margin: number | null
}

export const netFlows = (p: Project) => [-p.initial, ...p.years.map((y) => y.benefit - y.cost)]

/** Value today of an amount received in `year`, at `rate` percent a year. */
export const presentValue = (amount: number, rate: number, year: number) => amount / (1 + rate / 100) ** year

export const npvOf = (flows: number[], rate: number) => flows.reduce((sum, f, year) => sum + presentValue(f, rate, year), 0)

const runningTotal = (values: number[]) => {
  let total = 0
  return values.map((v) => (total += v))
}

/**
 * Years until the running total turns positive for good. Money is taken to arrive evenly through a year, so a project
 * can pay back part of the way through one.
 */
export function paybackYears(flows: number[]): number | null {
  const totals = runningTotal(flows)
  if (totals.at(-1)! < -1e-9) return null
  let year = totals.length - 1
  while (year > 0 && totals[year - 1]! >= 0) year--
  return year === 0 ? 0 : year - 1 + -totals[year - 1]! / flows[year]!
}

/** The rate at which the NPV is zero, found by halving the interval that holds it. */
export function irrOf(flows: number[]): number | null {
  let low = -99
  let high = 1000
  const atLow = npvOf(flows, low)
  if (!Number.isFinite(atLow) || atLow * npvOf(flows, high) > 0 || flows.every((f) => f === 0)) return null
  for (let i = 0; i < 200 && high - low > 1e-10; i++) {
    const middle = (low + high) / 2
    if (npvOf(flows, middle) * atLow > 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export const signChanges = (flows: number[]) => {
  const signs = flows.filter((f) => f !== 0).map(Math.sign)
  return signs.filter((s, i) => i > 0 && s !== signs[i - 1]).length
}

export function appraise(project: Project, rate: number): Appraisal {
  const flows = netFlows(project)
  const presentValues = flows.map((f, year) => presentValue(f, rate, year))
  const cumulative = runningTotal(presentValues)
  const npv = cumulative.at(-1)!
  const later = flows.slice(1).reduce((a, b) => a + b, 0)
  const life = project.years.length
  const annuity = rate === 0 ? life : (1 - (1 + rate / 100) ** -life) / (rate / 100)
  const benefits = project.years.reduce((sum, y, i) => sum + presentValue(y.benefit, rate, i + 1), 0)
  const invested = project.initial > 0
  return {
    flows, presentValues, cumulative, npv,
    payback: paybackYears(flows),
    discountedPayback: paybackYears(presentValues),
    irr: irrOf(flows),
    irrUnclear: signChanges(flows) > 1,
    roi: invested ? (100 * (later - project.initial)) / project.initial : null,
    profitability: invested ? (npv + project.initial) / project.initial : null,
    yearly: life > 0 ? npv / annuity : npv,
    margin: benefits > 0 ? (100 * npv) / benefits : null,
  }
}

/**
 * With only so much to spend, the set of projects that adds the most value. Taking the best ones in turn can miss it,
 * so every combination is tried.
 */
export function bestWithin(projects: Project[], rate: number, budget: number): { ids: number[]; npv: number; spent: number } {
  const values = projects.map((p) => npvOf(netFlows(p), rate))
  let best = { ids: [] as number[], npv: 0, spent: 0 }
  for (let set = 1; set < 2 ** projects.length; set++) {
    const chosen = projects.map((_, i) => i).filter((i) => set & (1 << i))
    const spent = chosen.reduce((sum, i) => sum + projects[i]!.initial, 0)
    const npv = chosen.reduce((sum, i) => sum + values[i]!, 0)
    if (spent <= budget && npv > best.npv) best = { ids: chosen.map((i) => projects[i]!.id), npv, spent }
  }
  return best
}

/** The recommendation, in words. */
export function verdict(projects: Project[], rate: number): string {
  const ranked = projects.map((p) => ({ name: p.name, a: appraise(p, rate), life: p.years.length })).sort((x, y) => y.a.npv - x.a.npv)
  const top = ranked[0]
  if (!top) return 'Add a project to begin.'
  if (top.a.npv <= 0) return `At ${rate}% ${projects.length > 1 ? 'none of these projects earns' : `${top.name} does not earn`} back what the money costs.`
  if (ranked.length === 1) return `${top.name} is worth doing at ${rate}%: it adds value after paying for the money it uses.`
  const lives = new Set(ranked.map((r) => r.life))
  const byYear = [...ranked].sort((x, y) => y.a.yearly - x.a.yearly)[0]!
  const note = lives.size > 1 && byYear !== top ? ` They last different lengths of time, though, and ${byYear.name} adds more for each year it runs.` : ''
  return `${top.name} adds the most value at ${rate}%.${note}`
}
