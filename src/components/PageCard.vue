<script setup lang="ts">
import { computed } from 'vue'
import { scoreText } from '@/lib/scoring'
import type { PageResult, PageSource } from '@/lib/types'

const props = defineProps<{
  page: PageResult
}>()

const emit = defineEmits<{
  select: [source: PageSource]
  preview: [url: string, pageNumber: number]
}>()

const activeCandidate = computed(() =>
  props.page.selectedSource === 'ocr' && props.page.ocr
    ? props.page.ocr.best
    : props.page.extracted,
)

const activeQuality = computed(() =>
  activeCandidate.value.quality.score > 0
    ? activeCandidate.value.quality
    : scoreText(activeCandidate.value.text),
)

const scorePercent = computed(() => Math.round(activeQuality.value.score * 100))
const wordPercent = computed(() =>
  Math.round(activeQuality.value.validWordRatio * 100),
)

const activeCandidates = computed(() =>
  props.page.selectedSource === 'ocr' && props.page.ocr
    ? props.page.ocr.candidates
    : props.page.extractedCandidates,
)

const showingOcr = computed(
  () => props.page.selectedSource === 'ocr' && props.page.ocr !== null,
)

function selectSource(source: PageSource): void {
  if (source === 'ocr' && !props.page.ocr) return
  emit('select', source)
}
</script>

<template>
  <article class="page-card">
    <header class="page-card-header">
      <div class="page-number">
        <span>Page</span>
        <strong>{{ page.pageNumber }}</strong>
      </div>
      <div class="page-status">
        <span v-if="page.phase === 'ocr'" class="live-status">
          <span class="mini-spinner" aria-hidden="true"></span>
          {{ page.progressLabel }} {{ Math.round(page.progress * 100) }}%
        </span>
        <span v-else-if="page.phase === 'ocr-queued'" class="live-status">
          OCR queued
        </span>
        <span v-else-if="page.phase === 'cancelled'" class="warning-status">
          Processing cancelled
        </span>
        <span v-else-if="page.error" class="warning-status">
          OCR issue
        </span>
        <span v-else class="score-pill" :class="{ weak: scorePercent < 46 }">
          Text score {{ scorePercent }}%
        </span>
      </div>
    </header>

    <div v-if="page.phase === 'ocr'" class="inline-progress">
      <span :style="{ width: `${Math.round(page.progress * 100)}%` }"></span>
    </div>

    <div class="page-layout">
      <section class="source-panel" aria-label="Original PDF page">
        <div class="panel-label">
          <span>Original page</span>
          <button
            class="text-button"
            type="button"
            @click="emit('preview', page.previewUrl, page.pageNumber)"
          >
            View full size
          </button>
        </div>
        <button
          class="page-image"
          type="button"
          :aria-label="`Open page ${page.pageNumber} preview`"
          @click="emit('preview', page.previewUrl, page.pageNumber)"
        >
          <img
            :src="page.previewUrl"
            :alt="`Rendered preview of PDF page ${page.pageNumber}`"
            loading="lazy"
          />
        </button>
      </section>

      <section class="result-panel" aria-label="Recovered text">
        <div class="result-toolbar">
          <div class="source-tabs" role="tablist" aria-label="Text source">
            <button
              type="button"
              role="tab"
              :aria-selected="page.selectedSource === 'extracted'"
              :class="{ active: page.selectedSource === 'extracted' }"
              @click="selectSource('extracted')"
            >
              Extracted
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="page.selectedSource === 'ocr'"
              :class="{ active: page.selectedSource === 'ocr' }"
              :disabled="!page.ocr"
              @click="selectSource('ocr')"
            >
              OCR
              <span v-if="!page.ocr" class="tab-lock" aria-label="Not available">
                —
              </span>
            </button>
          </div>
          <span class="quality-label">
            {{ wordPercent }}% dictionary match
          </span>
        </div>

        <div
          class="text-preview"
          dir="rtl"
          lang="fa"
          :class="{ empty: !activeCandidate.text.trim() }"
        >
          <template v-if="activeCandidate.text.trim()">
            {{ activeCandidate.text }}
          </template>
          <div v-else class="empty-text">
            <strong>No usable text found</strong>
            <span>
              {{
                page.ocr
                  ? 'OCR did not return readable Persian text for this page.'
                  : 'This page may be image-only.'
              }}
            </span>
          </div>
        </div>

        <div class="result-meta">
          <div>
            <span class="meta-label">
              {{ showingOcr ? 'OCR result' : 'Repair path' }}
            </span>
            <strong>{{ activeCandidate.label }}</strong>
          </div>
          <div v-if="showingOcr && page.ocr?.confidence != null" class="meta-score">
            <span class="meta-label">OCR engine confidence</span>
            <strong>{{ Math.round(page.ocr?.confidence ?? 0) }}%</strong>
          </div>
        </div>

        <details class="candidate-details">
          <summary>Review repair candidates</summary>
          <div class="candidate-list">
            <div
              v-for="candidate in activeCandidates"
              :key="candidate.id"
              class="candidate-row"
            >
              <span class="candidate-name">{{ candidate.label }}</span>
              <span class="candidate-score">
                {{ Math.round(candidate.quality.score * 100) }}%
              </span>
            </div>
          </div>
          <p v-if="page.error" class="page-error">{{ page.error }}</p>
          <p class="score-note">
            Scores are heuristic signals from a bundled word list, not a claim of
            accuracy.
          </p>
        </details>
      </section>
    </div>
  </article>
</template>

<style scoped>
.page-card {
  overflow: hidden;
  border: 1px solid rgb(22 63 53 / 11%);
  border-radius: 20px;
  background: var(--paper);
  box-shadow: 0 12px 38px rgb(38 68 60 / 7%);
}

.page-card-header {
  display: flex;
  min-height: 60px;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.8rem 1.1rem;
  border-bottom: 1px solid var(--line);
}

.page-number {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  color: var(--muted);
  font-size: 0.73rem;
  font-weight: 640;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.page-number strong {
  color: var(--ink);
  font-size: 1.25rem;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.page-status {
  font-size: 0.7rem;
  font-weight: 650;
}

.score-pill {
  display: inline-flex;
  padding: 0.4rem 0.65rem;
  border: 1px solid rgb(40 121 91 / 13%);
  border-radius: 999px;
  background: #eef5f0;
  color: #28694f;
}

.score-pill.weak {
  border-color: rgb(172 108 35 / 16%);
  background: #fbf0dd;
  color: #946328;
}

.live-status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--green);
}

.mini-spinner {
  width: 11px;
  height: 11px;
  border: 1.5px solid rgb(28 91 74 / 20%);
  border-top-color: var(--green);
  border-radius: 50%;
  animation: spin 800ms linear infinite;
}

.warning-status {
  color: #9b5d28;
}

.inline-progress {
  height: 3px;
  overflow: hidden;
  background: #e8e3d8;
}

.inline-progress span {
  display: block;
  height: 100%;
  background: var(--gold);
  transition: width 180ms ease;
}

.page-layout {
  display: grid;
  grid-template-columns: minmax(260px, 0.82fr) minmax(0, 1.18fr);
  min-height: 450px;
}

.source-panel,
.result-panel {
  min-width: 0;
}

.source-panel {
  display: flex;
  flex-direction: column;
  padding: 1rem;
  border-right: 1px solid var(--line);
  background:
    linear-gradient(rgb(28 63 54 / 3%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(28 63 54 / 3%) 1px, transparent 1px),
    #f1eee5;
  background-size: 22px 22px;
}

.panel-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
  color: var(--muted);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.text-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--green);
  cursor: pointer;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

.page-image {
  display: grid;
  flex: 1;
  min-height: 360px;
  place-items: center;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgb(24 58 50 / 10%);
  border-radius: 12px;
  background: #dad7ce;
  cursor: zoom-in;
}

.page-image img {
  display: block;
  max-width: 100%;
  max-height: 560px;
  object-fit: contain;
  box-shadow: 0 6px 24px rgb(25 42 38 / 16%);
}

.result-panel {
  display: flex;
  flex-direction: column;
  padding: 1rem 1.1rem 1rem;
}

.result-toolbar {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.85rem;
}

.source-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: #ebe7dc;
}

.source-tabs button {
  padding: 0.35rem 0.72rem;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 0.7rem;
  font-weight: 650;
}

.source-tabs button.active {
  background: #fffdf8;
  color: var(--ink);
  box-shadow: 0 1px 4px rgb(32 55 49 / 13%);
}

.source-tabs button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.tab-lock {
  margin-left: 0.15rem;
  font-size: 0.6rem;
}

.quality-label {
  color: var(--muted);
  font-size: 0.65rem;
  font-weight: 600;
}

.text-preview {
  position: relative;
  flex: 1;
  min-height: 260px;
  max-height: 460px;
  padding: 1.25rem 1.35rem;
  overflow: auto;
  border: 1px solid rgb(23 63 52 / 9%);
  border-radius: 12px;
  background: #fffefa;
  color: #172f29;
  font-family: 'Vazirmatn Variable', sans-serif;
  font-size: clamp(0.94rem, 1.15vw, 1.02rem);
  font-weight: 410;
  line-height: 2.05;
  text-align: right;
  white-space: pre-wrap;
}

.text-preview.empty {
  display: grid;
  place-items: center;
}

.empty-text {
  display: grid;
  gap: 0.35rem;
  max-width: 23rem;
  color: var(--muted);
  text-align: center;
}

.empty-text strong {
  color: var(--ink);
  font-size: 0.9rem;
}

.empty-text span {
  font-size: 0.76rem;
  line-height: 1.7;
}

.result-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 0.9rem 0.1rem 0;
}

.result-meta > div {
  display: grid;
  gap: 0.12rem;
}

.meta-label {
  color: var(--muted);
  font-size: 0.62rem;
  font-weight: 650;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.result-meta strong {
  color: var(--ink);
  font-size: 0.74rem;
  font-weight: 620;
}

.meta-score {
  text-align: right;
}

.candidate-details {
  margin-top: 0.6rem;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 0.68rem;
}

.candidate-details summary {
  padding-top: 0.72rem;
  cursor: pointer;
  font-weight: 650;
}

.candidate-list {
  display: grid;
  gap: 0.25rem;
  margin-top: 0.55rem;
}

.candidate-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.32rem 0.55rem;
  border-radius: 6px;
  background: #f4f1e9;
}

.candidate-score {
  color: var(--green);
  font-variant-numeric: tabular-nums;
  font-weight: 680;
}

.score-note,
.page-error {
  margin: 0.55rem 0 0;
  line-height: 1.6;
}

.page-error {
  color: #974536;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 850px) {
  .page-layout {
    grid-template-columns: 1fr;
  }

  .source-panel {
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .page-image {
    min-height: 250px;
    max-height: 420px;
  }

  .page-image img {
    max-height: 410px;
  }
}

@media (max-width: 520px) {
  .result-toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.5rem;
  }

  .result-panel {
    padding: 0.85rem;
  }

  .text-preview {
    min-height: 220px;
    padding: 1rem;
  }
}
</style>
