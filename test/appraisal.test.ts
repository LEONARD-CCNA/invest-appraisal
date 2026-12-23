import { describe, expect, it } from 'vitest'
import { appraise, bestWithin, irrOf, netFlows, npvOf, paybackYears, verdict, type Project } from '../src/lib/appraisal'

const project = (initial: number, flows: number[], more: Partial<Project> = {}): Project => ({ id: 1, name: 'P', initial, years: flows.map((benefit) => ({ benefit, cost: 0 })), ...more })

describe('one project', () => {
  it('matches figures worked out by hand', () => {
    const a = appraise(project(1000, [500, 500, 500]), 10)
    // 454.55 + 413.22 + 375.66 - 1000
    expect(a.npv).toBeCloseTo(243.43, 2)
    expect(a.payback).toBe(2)
    expect(a.discountedPayback).toBeCloseTo(2 + (1000 - 867.77) / 375.66, 3)
    expect(a.roi).toBe(50)
    expect(a.irr).toBeCloseTo(23.375, 3)
    expect(a.profitability).toBeCloseTo(1.24343, 5)
    expect(a.margin).toBeCloseTo((100 * 243.43) / 1243.43, 2)
  })
  it('takes running costs off the benefits', () => {
    expect(netFlows({ id: 1, name: '', initial: 100, years: [{ benefit: 80, cost: 30 }] })).toEqual([-100, 50])
  })
  it('at 0% the NPV is simply the total', () => {
    const a = appraise(project(1000, [600, 700]), 0)
    expect([a.npv, a.yearly]).toEqual([300, 150])
  })
  it('spreads the NPV evenly over the years', () => {
    const a = appraise(project(1000, [500, 500, 500]), 10)
    expect(npvOf([0, a.yearly, a.yearly, a.yearly], 10)).toBeCloseTo(a.npv, 8)
  })
})

describe('payback', () => {
  it('can fall part of the way through a year', () => expect(paybackYears([-100, 60, 80])).toBe(1.5))
  it('is never when the money does not come back', () => expect(paybackYears([-100, 40, 40])).toBeNull())
  it('waits for a later cost to be earned back too', () => expect(paybackYears([-100, 120, -50, 60])).toBeCloseTo(2 + 30 / 60))
  it('is at once when nothing was spent', () => expect(paybackYears([0, 10])).toBe(0))
})

describe('internal rate of return', () => {
  it('is the rate where the NPV is zero', () => {
    const flows = [-5000, 1200, 1800, 2400, 900]
    expect(npvOf(flows, irrOf(flows)!)).toBeCloseTo(0, 5)
  })
  it('can be negative', () => expect(irrOf([-100, 50, 40])).toBeLessThan(0))
  it('is missing when there is none', () => {
    expect(irrOf([-100, -10])).toBeNull()
    expect(irrOf([0, 0])).toBeNull()
  })
  it('is marked unclear when the flows change sign twice', () => {
    expect(appraise(project(100, [230, -132]), 12).irrUnclear).toBe(true)
    expect(appraise(project(100, [230, 5]), 12).irrUnclear).toBe(false)
  })
})

describe('several projects', () => {
  it('picks the best set for a budget, not just the best single project', () => {
    const list = [project(100, [160], { id: 1 }), project(60, [105], { id: 2 }), project(40, [75], { id: 3 })]
    expect(bestWithin(list, 0, 100)).toEqual({ ids: [2, 3], npv: 80, spent: 100 })
    expect(bestWithin(list, 0, 30).ids).toEqual([])
  })
  it('leaves out a project that loses value even when there is money for it', () => {
    expect(bestWithin([project(10, [5], { id: 1 }), project(10, [20], { id: 2 })], 0, 100).ids).toEqual([2])
  })
  it('says which is best, and warns when lives differ', () => {
    const short = project(100, [150], { name: 'Short' })
    const long = project(100, [40, 40, 40, 40, 40], { name: 'Long' })
    expect(verdict([short, long], 5)).toContain('Long adds the most value at 5%. They last different lengths of time, though, and Short')
    expect(verdict([short], 5)).toContain('Short is worth doing')
    expect(verdict([short], 60)).toContain('does not earn back')
    expect(verdict([], 5)).toContain('Add a project')
  })
})
