<script setup lang="ts">
import { ref } from 'vue'
import type { Project } from '../lib/appraisal'
import { MAX_YEARS, parseRows } from '../lib/store'

const project = defineModel<Project>({ required: true })
defineProps<{ slotNumber: number; currency: string }>()
defineEmits<{ remove: [] }>()

const pasting = ref(false)
const pasted = ref('')
function usePasted() {
  const rows = parseRows(pasted.value)
  if (!rows.length) return
  project.value.years = rows
  pasting.value = false
  pasted.value = ''
}
</script>

<template>
  <section class="card editor">
    <div class="top">
      <i class="swatch" :style="{ background: `var(--series-${slotNumber})` }" />
      <input v-model="project.name" aria-label="Project name" class="name" maxlength="60" />
      <button class="quiet" :aria-label="`Remove ${project.name}`" @click="$emit('remove')">Remove</button>
    </div>
    <label class="initial">Cost to start ({{ currency }})<input v-model.number="project.initial" type="number" min="0" /></label>
    <table>
      <thead><tr><th>Year</th><th>Benefit</th><th>Running cost</th></tr></thead>
      <tbody>
        <tr v-for="(y, i) in project.years" :key="i">
          <th>{{ i + 1 }}</th>
          <td><input v-model.number="y.benefit" type="number" :aria-label="`${project.name}, benefit in year ${i + 1}`" /></td>
          <td><input v-model.number="y.cost" type="number" :aria-label="`${project.name}, running cost in year ${i + 1}`" /></td>
        </tr>
      </tbody>
    </table>
    <div class="buttons">
      <button class="quiet" :disabled="project.years.length >= MAX_YEARS" @click="project.years.push({ ...(project.years.at(-1) ?? { benefit: 0, cost: 0 }) })">Add a year</button>
      <button class="quiet" :disabled="project.years.length < 2" @click="project.years.pop()">Remove last</button>
      <button class="quiet" @click="pasting = !pasting">Paste from a spreadsheet</button>
    </div>
    <div v-if="pasting">
      <label>Rows of year, benefit, running cost<textarea v-model="pasted" rows="4" /></label>
      <button @click="usePasted">Use these</button>
    </div>
  </section>
</template>
