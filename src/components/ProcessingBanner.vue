<script setup lang="ts">
import { computed } from 'vue'
import type { ProcessingState } from '@/lib/types'

const props = defineProps<{
  state: ProcessingState
  fileName: string
  canCancel: boolean
}>()

defineEmits<{
  cancel: []
}>()

const overallProgress = computed(() => {
  if (props.state.totalPages === 0) return 8
  if (!props.state.isProcessing) return 100
  const pageFraction =
    props.state.completedPages / Math.max(1, props.state.totalPages)
  return Math.max(8, Math.round(pageFraction * 100))
})
</script>

<template>
  <section class="processing-banner" aria-live="polite">
    <div class="processing-icon" :class="{ done: !state.isProcessing }">
      <span v-if="state.isProcessing" class="spinner" aria-hidden="true"></span>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="m5.5 12.5 4 4 9-9"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </div>

    <div class="processing-copy">
      <div class="processing-title-row">
        <strong>{{ state.message }}</strong>
        <span v-if="state.totalPages">
          {{ state.completedPages }}/{{ state.totalPages }} pages
        </span>
      </div>
      <p>
        {{ fileName }}
        <template v-if="state.isProcessing">
          · Everything stays in this browser tab.
        </template>
      </p>
      <div
        class="progress-track"
        role="progressbar"
        :aria-valuenow="overallProgress"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span :style="{ width: `${overallProgress}%` }"></span>
      </div>
    </div>

    <button
      v-if="canCancel"
      class="button button-small button-ghost cancel-button"
      type="button"
      @click="$emit('cancel')"
    >
      Cancel
    </button>
  </section>
</template>

<style scoped>
.processing-banner {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 1rem;
  width: min(1180px, calc(100% - 3rem));
  margin: 1.5rem auto 0;
  padding: 1rem 1.1rem;
  border: 1px solid rgb(24 77 64 / 12%);
  border-radius: 17px;
  background: rgb(255 253 247 / 88%);
  box-shadow: 0 10px 30px rgb(31 67 58 / 7%);
  backdrop-filter: blur(12px);
}

.processing-icon {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  background: #e4f0e9;
  color: var(--green);
}

.processing-icon.done {
  color: #267151;
}

.processing-icon svg {
  width: 21px;
  height: 21px;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgb(28 91 74 / 20%);
  border-top-color: var(--green);
  border-radius: 50%;
  animation: spin 800ms linear infinite;
}

.processing-copy {
  min-width: 0;
}

.processing-title-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.processing-title-row strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 0.86rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.processing-title-row > span {
  flex: none;
  color: var(--muted);
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
}

.processing-copy p {
  overflow: hidden;
  margin: 0.2rem 0 0.55rem;
  color: var(--muted);
  font-size: 0.69rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.progress-track {
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: #e8e4da;
}

.progress-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--green), #4f9d7b);
  transition: width 220ms ease;
}

.cancel-button {
  color: #9d4438;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .processing-banner {
    grid-template-columns: auto 1fr;
    width: calc(100% - 1.5rem);
  }

  .cancel-button {
    grid-column: 2;
    justify-self: start;
  }
}
</style>
