<script setup lang="ts">
defineProps<{
  url: string
  pageNumber: number
}>()

defineEmits<{
  close: []
}>()
</script>

<template>
  <div
    class="lightbox"
    role="dialog"
    aria-modal="true"
    :aria-label="`PDF page ${pageNumber}`"
    tabindex="-1"
    @click.self="$emit('close')"
    @keydown.esc="$emit('close')"
  >
    <div class="lightbox-bar">
      <span>Page {{ pageNumber }}</span>
      <button type="button" aria-label="Close preview" @click="$emit('close')">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="m5 5 10 10M15 5 5 15"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-width="1.7"
          />
        </svg>
      </button>
    </div>
    <img :src="url" :alt="`Full-size PDF page ${pageNumber}`" />
  </div>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  padding: 1.5rem;
  background: rgb(13 31 26 / 88%);
  backdrop-filter: blur(9px);
}

.lightbox-bar {
  display: flex;
  width: min(900px, 100%);
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.65rem;
  color: #f8f3e9;
  font-size: 0.75rem;
  font-weight: 650;
}

.lightbox-bar button {
  display: grid;
  width: 35px;
  height: 35px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 19%);
  border-radius: 50%;
  background: rgb(255 255 255 / 8%);
  color: white;
  cursor: pointer;
}

.lightbox-bar svg {
  width: 18px;
  height: 18px;
}

.lightbox img {
  display: block;
  max-width: min(900px, 100%);
  max-height: calc(100vh - 7rem);
  border-radius: 4px;
  background: white;
  box-shadow: 0 25px 80px rgb(0 0 0 / 45%);
}
</style>
