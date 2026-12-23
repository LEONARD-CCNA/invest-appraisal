<script setup lang="ts">
import { computed, ref } from 'vue'
import { compact, money, ticks } from '../lib/format'

export interface Series { name: string; slot: number; points: { x: number; y: number }[] }
const props = defineProps<{ title: string; note: string; xLabel: string; xUnit?: string; series: Series[]; currency: string }>()

const W = 640
const H = 300
const pad = { left: 56, right: 18, top: 12, bottom: 38 }

const all = computed(() => props.series.flatMap((s) => s.points))
const xs = computed(() => [...new Set(all.value.map((p) => p.x))].sort((a, b) => a - b))
const yTicks = computed(() => ticks(Math.min(...all.value.map((p) => p.y)), Math.max(...all.value.map((p) => p.y))))
const xMax = computed(() => xs.value.at(-1) || 1)
const xTicks = computed(() => ticks(0, xMax.value, 6).filter((t) => t <= xMax.value && Number.isInteger(t)))
const x = (v: number) => pad.left + (v / xMax.value) * (W - pad.left - pad.right)
const y = (v: number) => {
  const [lo, hi] = [yTicks.value[0]!, yTicks.value.at(-1)!]
  return H - pad.bottom - ((v - lo) / (hi - lo)) * (H - pad.top - pad.bottom)
}
const path = (s: Series) => s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join('')

const at = ref<number | null>(null)
function move(e: PointerEvent) {
  const box = (e.currentTarget as SVGElement).getBoundingClientRect()
  const pointer = ((e.clientX - box.left) / box.width) * W
  at.value = xs.value.reduce((best, v) => (Math.abs(x(v) - pointer) < Math.abs(x(best) - pointer) ? v : best), xs.value[0]!)
}
function step(by: number) {
  const i = at.value === null ? -1 : xs.value.indexOf(at.value)
  at.value = xs.value[Math.min(Math.max(i + by, 0), xs.value.length - 1)]!
}
const readings = computed(() => (at.value === null ? [] : props.series.flatMap((s) => {
  const point = s.points.find((p) => p.x === at.value)
  return point ? [{ ...s, y: point.y }] : []
})))
</script>

<template>
  <figure class="chart">
    <figcaption><strong>{{ title }}</strong><span>{{ note }}</span></figcaption>
    <ul v-if="series.length > 1" class="legend">
      <li v-for="s in series" :key="s.slot"><i :style="{ background: `var(--series-${s.slot})` }" />{{ s.name }}</li>
    </ul>
    <div class="plot">
      <svg :viewBox="`0 0 ${W} ${H}`" tabindex="0" role="img" :aria-label="`${title}. Use the arrow keys to read values.`"
        @pointermove="move" @pointerleave="at = null" @blur="at = null" @keydown.right.prevent="step(1)" @keydown.left.prevent="step(-1)">
        <g v-for="t in yTicks" :key="`y${t}`">
          <line :x1="pad.left" :x2="W - pad.right" :y1="y(t)" :y2="y(t)" :class="t === 0 ? 'zero' : 'grid'" />
          <text :x="pad.left - 8" :y="y(t) + 4" text-anchor="end">{{ compact(t) }}</text>
        </g>
        <text v-for="t in xTicks" :key="`x${t}`" :x="x(t)" :y="H - pad.bottom + 18" text-anchor="middle">{{ t }}{{ xUnit }}</text>
        <text :x="(W + pad.left - pad.right) / 2" :y="H - 3" text-anchor="middle">{{ xLabel }}</text>
        <line v-if="at !== null" :x1="x(at)" :x2="x(at)" :y1="pad.top" :y2="H - pad.bottom" class="cross" />
        <path v-for="s in series" :key="s.slot" :d="path(s)" :style="{ stroke: `var(--series-${s.slot})` }" class="line" />
        <circle v-for="r in readings" :key="r.slot" :cx="x(at!)" :cy="y(r.y)" r="5" :style="{ fill: `var(--series-${r.slot})` }" class="dot" />
      </svg>
      <div v-if="at !== null" class="tip" role="status" :style="x(at) > W / 2 ? { right: `${100 - (100 * x(at)) / W + 2}%` } : { left: `${(100 * x(at)) / W + 2}%` }">
        <strong>{{ xLabel }} {{ at }}{{ xUnit }}</strong>
        <span v-for="r in readings" :key="r.slot"><i :style="{ background: `var(--series-${r.slot})` }" />{{ r.name }} <b>{{ money(r.y, currency) }}</b></span>
      </div>
    </div>
  </figure>
</template>
