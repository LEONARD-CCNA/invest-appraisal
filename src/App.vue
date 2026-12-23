<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import LineChart from './components/LineChart.vue'
import ProjectEditor from './components/ProjectEditor.vue'
import { appraise, bestWithin, npvOf, verdict, type Appraisal } from './lib/appraisal'
import { money, percent, years } from './lib/format'
import { load, MAX_PROJECTS, sample, save, toLink } from './lib/store'

const sheet = reactive(load())
watch(sheet, () => save(sheet), { deep: true })

// An emptied box holds '' for a moment. Treat it as zero so nothing shows NaN.
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const rate = computed(() => Math.min(Math.max(n(sheet.rate), 0), 100))
const projects = computed(() => sheet.projects.map((p) => ({ ...p, initial: n(p.initial), years: p.years.map((y) => ({ benefit: n(y.benefit), cost: n(y.cost) })) })))
const results = computed(() => projects.value.map((p) => ({ ...p, a: appraise(p, rate.value) })))
const answer = computed(() => verdict(projects.value, rate.value))

const measures: { name: string; hint: string; show: (a: Appraisal) => string; best: (a: Appraisal) => number }[] = [
  { name: 'Net present value', hint: 'What it adds in today’s money, after paying for the money it uses', show: (a) => money(a.npv, sheet.currency), best: (a) => a.npv },
  { name: 'Payback', hint: 'How long until it has earned back what it cost', show: (a) => years(a.payback), best: (a) => -(a.payback ?? Infinity) },
  { name: 'Discounted payback', hint: 'The same, counting later money as worth less', show: (a) => years(a.discountedPayback), best: (a) => -(a.discountedPayback ?? Infinity) },
  { name: 'Return on investment', hint: 'Total gain over its life, as a share of the cost. Ignores time', show: (a) => percent(a.roi), best: (a) => a.roi ?? -Infinity },
  { name: 'Internal rate of return', hint: 'The interest rate at which it would only break even', show: (a) => (a.irrUnclear ? `${percent(a.irr)} (unclear)` : percent(a.irr)), best: (a) => (a.irrUnclear ? -Infinity : (a.irr ?? -Infinity)) },
  { name: 'Profitability index', hint: 'Value earned for each shilling put in. Above 1 is a gain', show: (a) => a.profitability?.toFixed(2) ?? 'n/a', best: (a) => a.profitability ?? -Infinity },
  { name: 'Value per year', hint: 'The net present value spread evenly, for projects of different lengths', show: (a) => money(a.yearly, sheet.currency), best: (a) => a.yearly },
  { name: 'Room for error', hint: 'How far the benefits could fall before it stops being worth it', show: (a) => (a.margin === null ? 'n/a' : a.margin < 0 ? 'None' : percent(a.margin)), best: (a) => a.margin ?? -Infinity },
]
const isBest = (m: (typeof measures)[number], i: number) => {
  const scores = results.value.map((r) => m.best(r.a))
  const top = Math.max(...scores)
  return scores.length > 1 && Number.isFinite(top) && scores[i] === top && scores.filter((s) => s === top).length === 1
}

const overTime = computed(() => results.value.map((r, i) => ({ name: r.name, slot: i + 1, points: r.a.cumulative.map((y, x) => ({ x, y })) })))
const topRate = computed(() => Math.max(30, Math.ceil((rate.value * 2) / 10) * 10))
const byRate = computed(() => results.value.map((r, i) => ({ name: r.name, slot: i + 1, points: Array.from({ length: topRate.value + 1 }, (_, x) => ({ x, y: npvOf(r.a.flows, x) })) })))

const budget = ref<number | ''>('')
const choice = computed(() => (budget.value === '' ? null : bestWithin(projects.value, rate.value, budget.value)))
const nameOf = (id: number) => sheet.projects.find((p) => p.id === id)?.name

function add() {
  const id = Math.max(0, ...sheet.projects.map((p) => p.id)) + 1
  sheet.projects.push({ id, name: `Project ${id}`, initial: 100_000, years: Array.from({ length: 5 }, () => ({ benefit: 30_000, cost: 0 })) })
}
const shared = ref('')
async function share() {
  const url = `${location.origin}${location.pathname}#s=${toLink(sheet)}`
  try {
    await navigator.clipboard.writeText(url)
    shared.value = 'Link copied. It holds all the figures, so share it only with people who may see them.'
  } catch {
    shared.value = url
  }
}
function reset() {
  Object.assign(sheet, sample())
  history.replaceState(null, '', location.pathname)
}
</script>

<template>
  <main>
    <header>
      <h1>Investment appraisal</h1>
      <div class="buttons">
        <button class="quiet" @click="share">Copy a link to this</button>
        <button class="quiet" @click="reset">Start from the example</button>
      </div>
    </header>
    <p v-if="shared" class="shared" role="status">{{ shared }}</p>

    <p class="verdict" role="status">{{ answer }}</p>
    <div class="settings">
      <label>Cost of money, % a year<input v-model.number="sheet.rate" type="number" min="0" max="100" step="0.5" /></label>
      <label>Currency<input v-model="sheet.currency" maxlength="5" /></label>
    </div>

    <section v-if="results.length" class="card">
      <table class="compare">
        <thead><tr><th><span class="sr">Measure</span></th><th v-for="(r, i) in results" :key="r.id"><i class="swatch" :style="{ background: `var(--series-${i + 1})` }" />{{ r.name }}</th></tr></thead>
        <tbody>
          <tr v-for="m in measures" :key="m.name">
            <th>{{ m.name }}<small>{{ m.hint }}</small></th>
            <td v-for="(r, i) in results" :key="r.id" :class="{ best: isBest(m, i) }">{{ m.show(r.a) }}<span v-if="isBest(m, i)" class="tag">best</span></td>
          </tr>
        </tbody>
      </table>
    </section>

    <div v-if="results.length" class="charts">
      <LineChart class="card" title="When each project pays for itself" note="Running total in today’s money. It has paid back where the line crosses zero." x-label="Year" :series="overTime" :currency="sheet.currency" />
      <LineChart class="card" title="What if money costs more?" note="Net present value at each interest rate. Where two lines cross, the better project changes." x-label="Rate" x-unit="%" :series="byRate" :currency="sheet.currency" />
    </div>

    <section v-if="results.length > 1" class="card budget">
      <label>If you can only spend ({{ sheet.currency }})<input v-model.number="budget" type="number" min="0" placeholder="Your budget" /></label>
      <p v-if="choice" role="status">
        <template v-if="choice.ids.length">Do <strong>{{ choice.ids.map(nameOf).join(' and ') }}</strong>. That spends {{ money(choice.spent, sheet.currency) }} and adds {{ money(choice.npv, sheet.currency) }}.</template>
        <template v-else>Nothing worth doing fits that budget.</template>
      </p>
    </section>

    <h2>The projects</h2>
    <div class="editors">
      <ProjectEditor v-for="(p, i) in sheet.projects" :key="p.id" v-model="sheet.projects[i]!" :slot-number="i + 1" :currency="sheet.currency" @remove="sheet.projects.splice(i, 1)" />
      <button v-if="sheet.projects.length < MAX_PROJECTS" class="add" @click="add">Add a project</button>
    </div>

    <details v-if="results.length" class="card">
      <summary>Show the working</summary>
      <table v-for="r in results" :key="r.id">
        <caption>{{ r.name }} at {{ rate }}%</caption>
        <thead><tr><th>Year</th><th>Net cash flow</th><th>Factor</th><th>In today’s money</th><th>Running total</th></tr></thead>
        <tbody><tr v-for="(f, y) in r.a.flows" :key="y"><th>{{ y }}</th><td>{{ money(f) }}</td><td>{{ (1 / (1 + rate / 100) ** y).toFixed(4) }}</td><td>{{ money(r.a.presentValues[y]!) }}</td><td>{{ money(r.a.cumulative[y]!) }}</td></tr></tbody>
      </table>
    </details>
  </main>
</template>
