import { describe, expect, it } from 'vitest'
import { ticks, years } from '../src/lib/format'
import { clean, fromLink, parseRows, sample, toLink } from '../src/lib/store'

describe('links', () => {
  it('carry the whole sheet, accents included', () => {
    const s = sample()
    s.projects[0]!.name = 'Café naïve 🚲'
    expect(fromLink(toLink(s))).toEqual(s)
    expect(toLink(s)).toMatch(/^[\w-]+$/)
  })
  it('that are broken or hostile do no harm', () => {
    expect(fromLink('%%%')).toBeNull()
    expect(clean({ projects: 'no' })).toBeNull()
    expect(clean({ rate: 1e9, projects: [{ initial: 'x', years: [{ benefit: null }] }, null] })).toEqual({
      currency: 'KES', rate: 100, projects: [{ id: 1, name: 'Project 1', initial: 0, years: [{ benefit: 0, cost: 0 }] }, { id: 2, name: 'Project 2', initial: 0, years: [] }],
    })
  })
})

it('reads rows pasted from a spreadsheet', () => {
  expect(parseRows('Year\tBenefit\tCost\n1\t26,000\t3,500\n2\t34,000\t4,700\n')).toEqual([{ benefit: 26000, cost: 3500 }, { benefit: 34000, cost: 4700 }])
  expect(parseRows('1,500,20\n2,600')).toEqual([{ benefit: 500, cost: 20 }, { benefit: 600, cost: 0 }])
  expect(parseRows('nothing here')).toEqual([])
})

it('writes years the way people say them', () => {
  expect([null, 0, 1, 2.5, 3.99, 0.08].map(years)).toEqual(['Never', 'At once', '1 year', '2 years 6 months', '4 years', '1 month'])
})

it('chooses round ticks that include zero', () => {
  expect(ticks(-90, 210)).toEqual([-100, 0, 100, 200, 300])
  expect(ticks(5, 48)).toEqual([0, 10, 20, 30, 40, 50])
  expect(ticks(0, 0)).toEqual([0, 1])
})
