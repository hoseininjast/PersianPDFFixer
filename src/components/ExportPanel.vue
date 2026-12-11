<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  buildDocx,
  buildMarkdown,
  buildPlainText,
  downloadBlob,
  safeBaseName,
  selectedPageText,
} from '@/lib/exporter'
import type { PageResult } from '@/lib/types'

const props = defineProps<{
  pages: readonly PageResult[]
  fileName: string
}>()

const copied = ref(false)
const copyError = ref('')
const isBuildingDocx = ref(false)
const exportError = ref('')

const plainText = computed(() => buildPlainText(props.pages))
const wordCount = computed(() => {
  const words = props.pages
    .flatMap((page) => selectedPageText(page).match(/[\p{L}\p{N}]+/gu) ?? [])
    .length
  return new Intl.NumberFormat('en').format(words)
})

const ocrPageCount = computed(
  () => props.pages.filter((page) => page.selectedSource === 'ocr').length,
)

async function copyAll(): Promise<void> {
  copyError.value = ''
  copied.value = false
  try {
    await navigator.clipboard.writeText(plainText.value)
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = plainText.value
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.append(textarea)
    textarea.select()
    const okay = document.execCommand('copy')
    textarea.remove()
    if (okay) {
      copied.value = true
      window.setTimeout(() => {
        copied.value = false
      }, 1800)
    } else {
      copyError.value = 'Clipboard access was blocked. Select the page text to copy it.'
    }
  }
}

function downloadText(): void {
  const base = safeBaseName(props.fileName)
  downloadBlob(
    new Blob([plainText.value], { type: 'text/plain;charset=utf-8' }),
    `${base}-fixed.txt`,
  )
}

function downloadMarkdown(): void {
  const base = safeBaseName(props.fileName)
  downloadBlob(
    new Blob([buildMarkdown(props.pages, props.fileName)], {
      type: 'text/markdown;charset=utf-8',
    }),
    `${base}-fixed.md`,
  )
}

async function downloadDocx(): Promise<void> {
  isBuildingDocx.value = true
  exportError.value = ''
  try {
    const blob = await buildDocx(props.pages, props.fileName)
    downloadBlob(blob, `${safeBaseName(props.fileName)}-fixed.docx`)
  } catch (error) {
    exportError.value =
      error instanceof Error ? error.message : 'Could not build the Word file.'
  } finally {
    isBuildingDocx.value = false
  }
}
</script>

<template>
  <aside class="export-panel" aria-labelledby="export-heading">
    <div class="export-topline">
      <span class="export-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.6"
          />
        </svg>
      </span>
      <div>
        <h2 id="export-heading">Take your text</h2>
        <p>All pages are combined in page order.</p>
      </div>
    </div>

    <div class="export-stats">
      <div>
        <strong>{{ pages.length }}</strong>
        <span>pages</span>
      </div>
      <div>
        <strong>{{ wordCount }}</strong>
        <span>words</span>
      </div>
      <div>
        <strong>{{ ocrPageCount }}</strong>
        <span>using OCR</span>
      </div>
    </div>

    <button class="button button-primary copy-button" type="button" @click="copyAll">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect
          x="6.5"
          y="5.5"
          width="9"
          height="11"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
        />
        <path
          d="M4.5 13.5h-1v-10h9v1"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.4"
        />
      </svg>
      {{ copied ? 'Copied to clipboard' : 'Copy all text' }}
    </button>
    <p v-if="copyError" class="export-error">{{ copyError }}</p>

    <div class="download-grid">
      <button type="button" class="download-button" @click="downloadText">
        <span>.TXT</span>
        Plain text
      </button>
      <button type="button" class="download-button" @click="downloadMarkdown">
        <span>.MD</span>
        Markdown
      </button>
      <button
        type="button"
        class="download-button"
        :disabled="isBuildingDocx"
        @click="downloadDocx"
      >
        <span>.DOCX</span>
        {{ isBuildingDocx ? 'Building…' : 'Word document' }}
      </button>
    </div>

    <p v-if="exportError" class="export-error">{{ exportError }}</p>
    <p class="export-note">
      Review each page before exporting. OCR can misread names, numbers, and
      specialized terms.
    </p>
  </aside>
</template>

<style scoped>
.export-panel {
  position: sticky;
  top: 1.25rem;
  padding: 1.2rem;
  border: 1px solid rgb(27 62 54 / 11%);
  border-radius: 19px;
  background: var(--paper);
  box-shadow: 0 15px 42px rgb(32 65 57 / 8%);
}

.export-topline {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
}

.export-icon {
  display: grid;
  width: 39px;
  height: 39px;
  flex: none;
  place-items: center;
  border-radius: 12px;
  background: var(--green);
  color: #f7f2e7;
}

.export-icon svg {
  width: 20px;
  height: 20px;
}

h2 {
  margin: 0;
  color: var(--ink);
  font-size: 1.05rem;
  letter-spacing: -0.025em;
}

.export-topline p {
  margin: 0.25rem 0 0;
  color: var(--muted);
  font-size: 0.68rem;
  line-height: 1.5;
}

.export-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 1.15rem 0;
  padding: 0.8rem 0.2rem;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.export-stats div {
  display: grid;
  gap: 0.1rem;
  text-align: center;
}

.export-stats div + div {
  border-left: 1px solid var(--line);
}

.export-stats strong {
  color: var(--ink);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.export-stats span {
  color: var(--muted);
  font-size: 0.6rem;
  font-weight: 620;
}

.copy-button {
  width: 100%;
  justify-content: center;
}

.copy-button svg {
  width: 17px;
  height: 17px;
}

.download-grid {
  display: grid;
  gap: 0.5rem;
  margin-top: 0.65rem;
}

.download-button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  padding: 0.68rem 0.7rem;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fffdf8;
  color: var(--ink);
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 620;
  text-align: left;
  transition:
    border-color 160ms ease,
    transform 160ms ease;
}

.download-button:hover:not(:disabled) {
  border-color: rgb(32 103 82 / 28%);
  transform: translateY(-1px);
}

.download-button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.download-button span {
  display: grid;
  width: 42px;
  height: 29px;
  flex: none;
  place-items: center;
  border-radius: 6px;
  background: #edf2ec;
  color: var(--green);
  font-size: 0.59rem;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.export-note {
  margin: 1rem 0 0;
  color: #7a8984;
  font-size: 0.62rem;
  line-height: 1.65;
}

.export-error {
  margin: 0.55rem 0 0;
  color: #a0473c;
  font-size: 0.65rem;
  line-height: 1.55;
}

@media (max-width: 980px) {
  .export-panel {
    position: static;
  }

  .download-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .download-button {
    flex-direction: column;
    justify-content: center;
    gap: 0.35rem;
    text-align: center;
  }
}

@media (max-width: 520px) {
  .download-grid {
    grid-template-columns: 1fr;
  }

  .download-button {
    flex-direction: row;
    justify-content: flex-start;
    text-align: left;
  }
}
</style>
