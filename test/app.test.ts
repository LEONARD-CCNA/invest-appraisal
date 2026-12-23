import { mount } from '@vue/test-utils'
import { beforeEach, expect, it } from 'vitest'
import App from '../src/App.vue'

beforeEach(() => { localStorage.clear(); location.hash = '' })

it('compares the example projects', () => {
  const app = mount(App)
  expect(app.get('.verdict').text()).toMatch(/adds the most value at 12%/)
  expect(app.findAll('.compare tbody tr')).toHaveLength(8)
  expect(app.findAll('svg .line')).toHaveLength(6)
})

it('follows a change straight away and remembers it', async () => {
  const app = mount(App)
  await app.get('input[max="100"]').setValue('60')
  expect(app.get('.verdict').text()).toBe('At 60% none of these projects earns back what the money costs.')
  expect(mount(App).get('.verdict').text()).toContain('At 60%')
})

it('survives an emptied box and having no projects', async () => {
  const app = mount(App)
  await app.get('.initial input').setValue('')
  expect(app.text()).not.toContain('NaN')
  for (const b of app.findAll('button').filter((x) => x.text() === 'Remove')) await b.trigger('click')
  expect(app.get('.verdict').text()).toBe('Add a project to begin.')
  await app.get('.add').trigger('click')
  expect(app.findAll('.editor')).toHaveLength(1)
})

it('fits projects to a budget', async () => {
  const app = mount(App)
  await app.get('.budget input').setValue('950000')
  expect(app.get('.budget p').text()).toMatch(/^Do .+ That spends KES [\d,]+ and adds KES [\d,]+\.$/)
})
