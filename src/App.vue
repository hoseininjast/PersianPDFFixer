<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import ExportPanel from '@/components/ExportPanel.vue'
import ImageLightbox from '@/components/ImageLightbox.vue'
import PageCard from '@/components/PageCard.vue'
import ProcessingBanner from '@/components/ProcessingBanner.vue'
import UploadPanel from '@/components/UploadPanel.vue'
import { processPdf } from '@/lib/processor'
import type { PageResult, PageSource, ProcessingState } from '@/lib/types'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const version = __APP_VERSION__
const logoUrl = `${import.meta.env.BASE_URL}favicon.svg`
const fileName = ref('')
const fileSize = ref(0)
const pages = ref<PageResult[]>([])
const stage = ref<'idle' | 'processing' | 'results'>('idle')
const errorMessage = ref('')
const controller = ref<AbortController | null>(null)
const installPrompt = ref<BeforeInstallPromptEvent | null>(null)
const lightbox = ref<{ url: string; pageNumber: number } | null>(null)

const state = reactive<ProcessingState>({
  isProcessing: false,
  completedPages: 0,
  totalPages: 0,
  currentPage: 0,
  message: '',
  error: null,
})

const resultSummary = computed(() => {
  const ocrPages = pages.value.filter((page) => page.selectedSource === 'ocr').length
  return `${pages.value.length} ${pages.value.length === 1 ? 'page' : 'pages'} · ${ocrPages} using OCR`
})

const prettyFileSize = computed(() => {
  if (!fileSize.value) return ''
  if (fileSize.value < 1024 * 1024) {
    return `${Math.round(fileSize.value / 1024)} KB`
  }
  return `${(fileSize.value / (1024 * 1024)).toFixed(1)} MB`
})

async function handleFile(file: File): Promise<void> {
  controller.value?.abort()
  errorMessage.value = ''
  pages.value = []
  fileName.value = file.name
  fileSize.value = file.size
  stage.value = 'processing'
  state.isProcessing = true
  state.completedPages = 0
  state.totalPages = 0
  state.currentPage = 0
  state.message = 'Reading PDF locally'
  state.error = null

  const activeController = new AbortController()
  controller.value = activeController

  try {
    const outcome = await processPdf(
      file,
      {
        onPages: (nextPages) => {
          // The processor mutates plain page objects between callbacks. Copy
          // them into fresh objects so Vue observes every phase/progress update.
          pages.value = nextPages.map((page) => ({ ...page }))
        },
        onState: (nextState) => {
          Object.assign(state, nextState)
          if (nextState.error) errorMessage.value = nextState.error
        },
      },
      activeController.signal,
    )
    pages.value = outcome.pages
    if (outcome.pages.length > 0) stage.value = 'results'
    else stage.value = 'idle'
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'The PDF could not be processed.'
    if (pages.value.length > 0) stage.value = 'results'
    else stage.value = 'idle'
  } finally {
    if (controller.value === activeController) controller.value = null
  }
}

function cancelProcessing(): void {
  if (!controller.value) return
  state.message = 'Cancelling OCR and stopping page work…'
  controller.value.abort()
}

function setPageSource(pageNumber: number, source: PageSource): void {
  const page = pages.value.find((candidate) => candidate.pageNumber === pageNumber)
  if (!page || (source === 'ocr' && !page.ocr)) return
  page.selectedSource = source
}

function reset(): void {
  controller.value?.abort()
  pages.value = []
  fileName.value = ''
  fileSize.value = 0
  stage.value = 'idle'
  errorMessage.value = ''
  state.isProcessing = false
  state.completedPages = 0
  state.totalPages = 0
  state.currentPage = 0
  state.message = ''
  state.error = null
}

async function installApp(): Promise<void> {
  if (!installPrompt.value) return
  await installPrompt.value.prompt()
  await installPrompt.value.userChoice
  installPrompt.value = null
}

function showError(message: string): void {
  errorMessage.value = message
}

function openPreview(url: string, pageNumber: number): void {
  lightbox.value = { url, pageNumber }
}

function closePreview(): void {
  lightbox.value = null
}

const onBeforeInstallPrompt = (event: Event) => {
  event.preventDefault()
  installPrompt.value = event as BeforeInstallPromptEvent
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closePreview()
}

onMounted(() => {
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.removeEventListener('keydown', onKeydown)
  controller.value?.abort()
})
</script>

<template>
  <div id="top" class="app-shell">
    <AppHeader
      :can-install="Boolean(installPrompt)"
      @install="installApp"
    />

    <main>
      <section v-if="stage === 'idle'" class="hero">
        <div class="hero-copy">
          <span class="eyebrow">
            <span class="eyebrow-line"></span>
            Private · local · offline-ready
          </span>
          <h1>
            Give broken Persian PDFs
            <em>a readable text layer.</em>
          </h1>
          <p class="hero-fa" dir="rtl" lang="fa">
            متن فارسیِ قابل کپی، بدون خروج فایل از دستگاه شما.
          </p>
          <p class="hero-description">
            Presentation-form glyphs, reversed words, and missing font maps make
            copy/paste unusable. Persian PDF Fixer repairs what it can and uses
            local OCR when it must.
          </p>
          <div class="hero-proof">
            <div>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 3 19 6v5c0 4.4-2.8 7.9-7 9.5C7.8 18.9 5 15.4 5 11V6l7-3Z"
                  fill="none"
                  stroke="currentColor"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
                <path
                  d="m9 11.6 2.1 2.1 4.2-4.4"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
              </svg>
              <span><strong>Your file stays here</strong>No server or upload</span>
            </div>
            <div>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M5 5h14v14H5z"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                />
                <path
                  d="m8 15 2.3-4 2.2 3 2-2.2L17 15"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
              </svg>
              <span><strong>Verify every page</strong>Image and text together</span>
            </div>
          </div>
        </div>

        <div class="hero-upload">
          <UploadPanel @select="handleFile" @error="showError" />
        </div>
      </section>

      <div v-if="errorMessage" class="alert-banner" role="alert">
        <span>{{ errorMessage }}</span>
        <button type="button" aria-label="Dismiss error" @click="errorMessage = ''">
          ×
        </button>
      </div>

      <template v-if="stage === 'processing' || stage === 'results'">
        <ProcessingBanner
          :state="state"
          :file-name="fileName"
          :can-cancel="state.isProcessing"
          @cancel="cancelProcessing"
        />

        <section v-if="pages.length > 0" class="results-shell">
          <div class="results-heading">
            <div>
              <span class="eyebrow">Review before export</span>
              <h1>{{ fileName }}</h1>
              <p>{{ resultSummary }} <span v-if="prettyFileSize">· {{ prettyFileSize }}</span></p>
            </div>
            <button class="button button-ghost" type="button" @click="reset">
              Choose another PDF
            </button>
          </div>

          <div class="results-grid">
            <div class="page-list">
              <PageCard
                v-for="page in pages"
                :key="page.pageNumber"
                :page="page"
                @select="setPageSource(page.pageNumber, $event)"
                @preview="openPreview"
              />
            </div>
            <ExportPanel :pages="pages" :file-name="fileName" />
          </div>
        </section>
      </template>

      <section v-if="stage === 'idle'" id="how-it-works" class="process-section">
        <div class="section-heading">
          <span class="eyebrow">A measured pipeline</span>
          <h2>Repair first. OCR only when needed.</h2>
          <p>
            Every transformation is scored against a bundled Persian word list.
            The best candidate wins, and you still make the final call.
          </p>
        </div>
        <div class="process-grid">
          <article>
            <span class="step-number">01</span>
            <div class="step-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h5"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
              </svg>
            </div>
            <h3>Extract &amp; score</h3>
            <p>
              pdf.js reads the embedded text locally. Dictionary hits and
              presentation-form signals estimate whether it is usable.
            </p>
          </article>
          <article>
            <span class="step-number">02</span>
            <div class="step-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="m4 12 4 4L20 4M4 20h9"
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
              </svg>
            </div>
            <h3>Try safe repairs</h3>
            <p>
              Unicode normalization, bidi-aware visual-order reversal, and
              Persian character normalization compete by quality score.
            </p>
          </article>
          <article>
            <span class="step-number">03</span>
            <div class="step-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M3 5h7v14H3zM14 5h7v14h-7zM10 12h4"
                  fill="none"
                  stroke="currentColor"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                />
              </svg>
            </div>
            <h3>Compare &amp; export</h3>
            <p>
              If the score stays low, the page runs through bundled Persian OCR.
              Switch sources, verify visually, then copy or download.
            </p>
          </article>
        </div>
      </section>

      <section v-if="stage === 'idle'" id="privacy" class="privacy-section">
        <div class="privacy-mark" aria-hidden="true">
          <svg viewBox="0 0 48 52">
            <path
              d="M24 4 41 11v11c0 10-6.5 18.3-17 22C13.5 40.3 7 32 7 22V11l17-7Z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            />
            <path
              d="M16.5 24.7 22 30l10-11"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
            />
          </svg>
        </div>
        <div>
          <span class="eyebrow">Privacy by architecture</span>
          <h2>The PDF never leaves your machine.</h2>
          <p>
            Parsing, repair, OCR, and export all run in your browser. There is no
            analytics, telemetry, account, remote API, or external runtime
            request.
          </p>
        </div>
        <div class="privacy-facts">
          <span>PDF.js worker bundled</span>
          <span>Persian OCR model bundled</span>
          <span>Offline PWA</span>
        </div>
      </section>

      <section v-if="stage === 'idle'" class="limitations-note">
        <strong>Honest limits:</strong>
        tables, formulas, poetry, multi-column layouts, low-quality scans, and
        handwritten text can still come out wrong. Always verify OCR pages.
      </section>
    </main>

    <footer class="site-footer">
      <div>
        <img :src="logoUrl" alt="" width="28" height="28" />
        <span>Persian PDF Fixer <small>v{{ version }}</small></span>
      </div>
      <p>Open source under MIT · Built for private local repair.</p>
      <a href="https://github.com/hoseinfordev/PersianPDFFixer">GitHub</a>
    </footer>

    <ImageLightbox
      v-if="lightbox"
      :url="lightbox.url"
      :page-number="lightbox.pageNumber"
      @close="closePreview"
    />
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
}

.app-shell::before {
  position: fixed;
  inset: 0;
  z-index: -2;
  background:
    radial-gradient(circle at 10% 10%, rgb(216 170 77 / 11%), transparent 28%),
    radial-gradient(circle at 93% 12%, rgb(36 101 81 / 9%), transparent 30%),
    var(--canvas);
  content: '';
}

.app-shell::after {
  position: fixed;
  inset: 0;
  z-index: -1;
  opacity: 0.3;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.1'/%3E%3C/svg%3E");
  content: '';
  pointer-events: none;
}

main {
  width: min(1240px, calc(100% - 3rem));
  margin: 0 auto;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(390px, 0.88fr);
  align-items: center;
  gap: clamp(3rem, 6vw, 6rem);
  min-height: calc(100vh - 210px);
  padding: 3.2rem 0 4.5rem;
}

.hero-copy {
  max-width: 660px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  color: var(--gold-dark);
  font-size: 0.7rem;
  font-weight: 760;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}

.eyebrow-line {
  width: 25px;
  height: 1px;
  background: var(--gold-dark);
}

h1 {
  margin: 1.2rem 0 0;
  color: var(--ink);
  font-size: clamp(3.1rem, 6vw, 5.35rem);
  font-weight: 690;
  letter-spacing: -0.066em;
  line-height: 0.98;
}

h1 em {
  display: block;
  color: var(--green);
  font-style: normal;
  font-weight: 520;
}

.hero-fa {
  margin: 1.5rem 0 0;
  color: #335d52;
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  font-weight: 510;
  line-height: 1.9;
  text-align: left;
}

.hero-description {
  max-width: 620px;
  margin: 1.25rem 0 0;
  color: var(--muted);
  font-size: 0.96rem;
  line-height: 1.8;
}

.hero-proof {
  display: flex;
  flex-wrap: wrap;
  gap: 1.4rem;
  margin-top: 2rem;
  padding-top: 1.3rem;
  border-top: 1px solid var(--line);
}

.hero-proof > div {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.hero-proof svg {
  width: 24px;
  height: 24px;
  color: var(--green);
}

.hero-proof span {
  display: grid;
  color: var(--muted);
  font-size: 0.66rem;
  line-height: 1.4;
}

.hero-proof strong {
  color: var(--ink);
  font-size: 0.75rem;
}

.hero-upload {
  position: relative;
}

.hero-upload::before {
  position: absolute;
  top: -3rem;
  right: -2rem;
  width: 170px;
  height: 170px;
  border: 1px solid rgb(39 91 76 / 11%);
  border-radius: 50%;
  content: '';
}

.hero-upload::after {
  position: absolute;
  right: 1.8rem;
  bottom: -4.5rem;
  width: 120px;
  height: 180px;
  background: repeating-linear-gradient(
    0deg,
    rgb(35 82 68 / 7%) 0 1px,
    transparent 1px 13px
  );
  content: '';
  transform: rotate(8deg);
}

.alert-banner {
  display: flex;
  width: min(1180px, calc(100% - 3rem));
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin: 1rem auto;
  padding: 0.8rem 1rem;
  border: 1px solid rgb(166 72 57 / 20%);
  border-radius: 12px;
  background: #fff3ef;
  color: #8f4035;
  font-size: 0.76rem;
  line-height: 1.55;
}

.alert-banner button {
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  font-size: 1.2rem;
  line-height: 1;
}

.results-shell {
  width: min(1180px, calc(100% - 3rem));
  margin: 0 auto;
  padding: 2.4rem 0 4rem;
}

.results-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  margin-bottom: 1.3rem;
}

.results-heading h1 {
  overflow: hidden;
  max-width: 750px;
  margin-top: 0.55rem;
  font-size: clamp(1.9rem, 3.6vw, 3rem);
  font-weight: 650;
  letter-spacing: -0.045em;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.results-heading p {
  margin: 0.55rem 0 0;
  color: var(--muted);
  font-size: 0.75rem;
}

.results-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 268px;
  align-items: start;
  gap: 1.25rem;
}

.page-list {
  display: grid;
  gap: 1.15rem;
  min-width: 0;
}

.process-section {
  padding: 5.5rem 0;
  border-top: 1px solid var(--line);
}

.section-heading {
  max-width: 590px;
}

.section-heading h2,
.privacy-section h2 {
  margin: 0.85rem 0 0;
  color: var(--ink);
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 650;
  letter-spacing: -0.055em;
  line-height: 1.08;
}

.section-heading p {
  margin: 1rem 0 0;
  color: var(--muted);
  font-size: 0.9rem;
  line-height: 1.75;
}

.process-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-top: 2.5rem;
}

.process-grid article {
  position: relative;
  min-height: 245px;
  padding: 1.4rem;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: rgb(255 253 247 / 70%);
}

.step-number {
  position: absolute;
  top: 1rem;
  right: 1.2rem;
  color: rgb(27 72 60 / 11%);
  font-size: 3.2rem;
  font-weight: 740;
  letter-spacing: -0.07em;
}

.step-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 12px;
  background: #eaf0e9;
  color: var(--green);
}

.step-icon svg {
  width: 22px;
  height: 22px;
}

.process-grid h3 {
  margin: 1.7rem 0 0;
  color: var(--ink);
  font-size: 1rem;
  letter-spacing: -0.025em;
}

.process-grid p {
  margin: 0.6rem 0 0;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.75;
}

.privacy-section {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(220px, 0.55fr);
  align-items: center;
  gap: 2rem;
  padding: 2.3rem;
  border-radius: 22px;
  background: var(--green);
  color: #f6f0e4;
  box-shadow: 0 20px 60px rgb(22 60 50 / 17%);
}

.privacy-mark {
  display: grid;
  width: 78px;
  height: 78px;
  place-items: center;
  border-radius: 50%;
  background: rgb(255 255 255 / 8%);
  color: var(--gold);
}

.privacy-mark svg {
  width: 41px;
}

.privacy-section .eyebrow {
  color: #e3c67f;
}

.privacy-section h2 {
  margin-top: 0.6rem;
  color: #fffaf0;
  font-size: clamp(1.65rem, 3vw, 2.6rem);
}

.privacy-section p {
  max-width: 580px;
  margin: 0.8rem 0 0;
  color: rgb(240 244 237 / 69%);
  font-size: 0.8rem;
  line-height: 1.75;
}

.privacy-facts {
  display: grid;
  gap: 0.55rem;
}

.privacy-facts span {
  padding: 0.58rem 0.75rem;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
  background: rgb(255 255 255 / 5%);
  color: rgb(255 250 240 / 82%);
  font-size: 0.66rem;
  font-weight: 620;
}

.limitations-note {
  margin: 1.2rem 0 4rem;
  padding: 1rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  color: var(--muted);
  font-size: 0.72rem;
  line-height: 1.7;
}

.limitations-note strong {
  color: var(--ink);
}

.site-footer {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 1rem;
  width: min(1240px, calc(100% - 3rem));
  margin: 0 auto;
  padding: 1.5rem 0 2rem;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 0.65rem;
}

.site-footer > div {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.site-footer img {
  border-radius: 8px;
}

.site-footer span {
  color: var(--ink);
  font-weight: 650;
}

.site-footer small {
  color: var(--muted);
  font-weight: 500;
}

.site-footer p {
  margin: 0;
}

.site-footer a {
  justify-self: end;
  color: var(--green);
  font-weight: 650;
  text-decoration: none;
}

@media (max-width: 980px) {
  .hero {
    grid-template-columns: 1fr;
    min-height: auto;
    padding-top: 2.4rem;
  }

  .hero-copy {
    max-width: 760px;
  }

  .hero-upload {
    width: min(620px, 100%);
  }

  .results-grid {
    grid-template-columns: 1fr;
  }

  .privacy-section {
    grid-template-columns: auto 1fr;
  }

  .privacy-facts {
    grid-column: 1 / -1;
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 760px) {
  main,
  .results-shell,
  .site-footer {
    width: calc(100% - 1.5rem);
  }

  .hero {
    padding-top: 1.5rem;
  }

  .hero-proof {
    display: grid;
    gap: 0.8rem;
  }

  .results-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 1rem;
  }

  .results-heading h1 {
    max-width: 100%;
    white-space: normal;
  }

  .process-grid {
    grid-template-columns: 1fr;
  }

  .privacy-section {
    grid-template-columns: 1fr;
    padding: 1.5rem;
  }

  .privacy-mark {
    width: 60px;
    height: 60px;
  }

  .privacy-facts {
    grid-column: auto;
    grid-template-columns: 1fr;
  }

  .site-footer {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .site-footer > div {
    justify-content: center;
  }

  .site-footer a {
    justify-self: center;
  }
}

@media (max-width: 460px) {
  h1 {
    font-size: clamp(2.65rem, 14vw, 3.6rem);
  }
}
</style>
