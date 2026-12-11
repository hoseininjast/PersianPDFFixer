<script setup lang="ts">
defineProps<{
  canInstall: boolean
}>()

defineEmits<{
  install: []
}>()

const logoUrl = `${import.meta.env.BASE_URL}favicon.svg`
</script>

<template>
  <header class="site-header">
    <a class="brand" href="#top" aria-label="Persian PDF Fixer home">
      <img :src="logoUrl" alt="" width="42" height="42" />
      <span class="brand-copy">
        <strong>Persian PDF Fixer</strong>
        <small>Local text recovery</small>
      </span>
    </a>

    <nav class="main-nav" aria-label="Primary navigation">
      <a href="#how-it-works">How it works</a>
      <a href="#privacy">Privacy</a>
    </nav>

    <div class="header-actions">
      <span class="offline-pill">
        <span class="status-dot" aria-hidden="true"></span>
        Runs offline
      </span>
      <button
        v-if="canInstall"
        class="button button-small button-ghost"
        type="button"
        @click="$emit('install')"
      >
        Install app
      </button>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: relative;
  z-index: 20;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 2rem;
  width: min(1240px, calc(100% - 3rem));
  margin: 0 auto;
  padding: 1.25rem 0;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  width: fit-content;
  color: var(--ink);
  text-decoration: none;
}

.brand img {
  border-radius: 13px;
  box-shadow: 0 7px 18px rgb(17 53 45 / 18%);
}

.brand-copy {
  display: grid;
  line-height: 1.12;
}

.brand-copy strong {
  font-size: 0.96rem;
  letter-spacing: -0.02em;
}

.brand-copy small {
  margin-top: 0.28rem;
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 580;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.main-nav {
  display: flex;
  align-items: center;
  gap: 1.75rem;
}

.main-nav a {
  color: var(--muted);
  font-size: 0.84rem;
  font-weight: 620;
  text-decoration: none;
  transition: color 160ms ease;
}

.main-nav a:hover {
  color: var(--ink);
}

.header-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.8rem;
}

.offline-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.48rem 0.7rem;
  border: 1px solid rgb(27 86 70 / 14%);
  border-radius: 999px;
  background: rgb(255 255 255 / 52%);
  color: var(--green);
  font-size: 0.72rem;
  font-weight: 680;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #2a9b69;
  box-shadow: 0 0 0 4px rgb(42 155 105 / 12%);
}

@media (max-width: 900px) {
  .site-header {
    grid-template-columns: 1fr auto;
  }

  .main-nav {
    display: none;
  }
}

@media (max-width: 560px) {
  .site-header {
    width: min(100% - 1.5rem, 1240px);
  }

  .offline-pill,
  .brand-copy small {
    display: none;
  }
}
</style>
