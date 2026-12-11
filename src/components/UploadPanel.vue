<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  select: [file: File]
  error: [message: string]
}>()

const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const maxBytes = 125 * 1024 * 1024

function openPicker(): void {
  fileInput.value?.click()
}

function onInput(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) validateAndEmit(file)
  input.value = ''
}

function onDrop(event: DragEvent): void {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) validateAndEmit(file)
}

function validateAndEmit(file: File): void {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) {
    emit('error', 'Please choose a PDF file.')
    return
  }
  if (file.size > maxBytes) {
    emit('error', 'This PDF is larger than the 125 MB browser-safe limit.')
    return
  }
  emit('select', file)
}
</script>

<template>
  <section class="upload-card" aria-labelledby="upload-title">
    <div class="upload-card-top">
      <span class="card-kicker">Start here</span>
      <span class="privacy-chip">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M10 2.5 16 5v4.2c0 3.8-2.4 6.9-6 8.3-3.6-1.4-6-4.5-6-8.3V5l6-2.5Z"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          />
          <path
            d="m7.3 10.1 1.8 1.8 3.7-4"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
          />
        </svg>
        Never uploaded
      </span>
    </div>

    <h2 id="upload-title">Drop in a problematic PDF</h2>
    <p class="upload-intro">
      We will inspect its text layer, repair what can be repaired, and only use
      OCR when the page needs it.
    </p>

    <div
      class="drop-zone"
      :class="{ 'is-dragging': isDragging }"
      role="button"
      tabindex="0"
      @click="openPicker"
      @keydown.enter.prevent="openPicker"
      @keydown.space.prevent="openPicker"
      @dragenter.prevent="isDragging = true"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <div class="document-mark" aria-hidden="true">
        <svg viewBox="0 0 52 58">
          <path
            d="M7 3h27l12 12v40H7V3Z"
            fill="currentColor"
            opacity=".1"
          />
          <path
            d="M7 3h27l12 12v40H7V3Z"
            fill="none"
            stroke="currentColor"
            stroke-linejoin="round"
            stroke-width="2"
          />
          <path
            d="M34 3v13h12"
            fill="none"
            stroke="currentColor"
            stroke-linejoin="round"
            stroke-width="2"
          />
          <path
            d="M15 28h23M15 35h18M15 42h11"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-width="2"
          />
          <circle cx="38" cy="45" r="8" fill="#d8aa4d" />
          <path
            d="m34.8 45 2.1 2.1 4.1-4.4"
            fill="none"
            stroke="#173e34"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.8"
          />
        </svg>
      </div>
      <strong>Choose a PDF</strong>
      <span>or drag and drop it here</span>
      <small>Up to 125 MB · PDF only</small>
      <input
        ref="fileInput"
        class="visually-hidden"
        type="file"
        accept=".pdf,application/pdf"
        @change="onInput"
      />
    </div>

    <div class="assurances">
      <span>No sign-in</span>
      <span>No upload</span>
      <span>No tracking</span>
    </div>
  </section>
</template>

<style scoped>
.upload-card {
  position: relative;
  padding: 1.4rem;
  border: 1px solid rgb(18 58 49 / 11%);
  border-radius: 24px;
  background: rgb(255 253 247 / 88%);
  box-shadow:
    0 28px 70px rgb(30 64 55 / 13%),
    0 2px 6px rgb(30 64 55 / 5%);
  backdrop-filter: blur(18px);
}

.upload-card::before {
  position: absolute;
  inset: -7px;
  z-index: -1;
  border: 1px solid rgb(255 255 255 / 45%);
  border-radius: 29px;
  content: '';
}

.upload-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.card-kicker {
  color: var(--gold-dark);
  font-size: 0.72rem;
  font-weight: 760;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.privacy-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--green);
  font-size: 0.72rem;
  font-weight: 650;
}

.privacy-chip svg {
  width: 17px;
  height: 17px;
}

h2 {
  margin: 1.25rem 0 0;
  color: var(--ink);
  font-size: clamp(1.65rem, 2.5vw, 2.1rem);
  font-weight: 720;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.upload-intro {
  max-width: 34rem;
  margin: 0.7rem 0 1.3rem;
  color: var(--muted);
  font-size: 0.9rem;
  line-height: 1.7;
}

.drop-zone {
  display: flex;
  min-height: 238px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  padding: 1.8rem 1rem;
  border: 1.5px dashed rgb(26 83 69 / 28%);
  border-radius: 18px;
  background:
    radial-gradient(circle at 50% 0%, rgb(216 170 77 / 10%), transparent 42%),
    #fbf8f0;
  cursor: pointer;
  outline: none;
  transition:
    border-color 180ms ease,
    background 180ms ease,
    transform 180ms ease;
}

.drop-zone:hover,
.drop-zone:focus-visible,
.drop-zone.is-dragging {
  border-color: var(--green-light);
  background:
    radial-gradient(circle at 50% 0%, rgb(216 170 77 / 18%), transparent 46%),
    #f9f5eb;
}

.drop-zone.is-dragging {
  transform: scale(0.99);
}

.document-mark {
  width: 54px;
  color: var(--green);
}

.document-mark svg {
  display: block;
  width: 100%;
}

.drop-zone strong {
  margin-top: 0.75rem;
  color: var(--ink);
  font-size: 1rem;
}

.drop-zone > span {
  margin-top: 0.25rem;
  color: var(--muted);
  font-size: 0.84rem;
}

.drop-zone small {
  margin-top: 0.8rem;
  color: #82928c;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.assurances {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  padding-top: 1rem;
}

.assurances span {
  position: relative;
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 650;
}

.assurances span + span::before {
  position: absolute;
  top: 50%;
  left: -0.82rem;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--gold-dark);
  content: '';
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
