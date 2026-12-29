<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import iconUrl from '../assets/icon.jpg';
import LanguageSwitcher from './LanguageSwitcher.vue';

defineProps<{
  statusText: string;
  hasError: boolean;
}>();

const emit = defineEmits<{
  retry: [];
}>();

const { t } = useI18n();
const turnstileContainer = ref<HTMLElement | null>(null);

defineExpose({
  turnstileContainer,
});
</script>

<template>
  <main class="entry-gate">
    <div class="entry-gate-topbar">
      <LanguageSwitcher />
    </div>
    <section class="entry-card" aria-labelledby="entry-title">
      <img :src="iconUrl" alt="" width="52" height="52" class="entry-icon" />
      <h1 id="entry-title">{{ t('app.title') }}</h1>
      <p role="status">{{ statusText }}</p>
      <div ref="turnstileContainer" class="entry-widget"></div>
      <button v-if="hasError" type="button" class="entry-retry-btn" @click="emit('retry')">
        {{ t('gate.retry') }}
      </button>
    </section>
  </main>
</template>

<style scoped>
.entry-gate {
  position: relative;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: var(--space-6) var(--space-4);
  background-color: var(--color-canvas);
}

.entry-gate-topbar {
  position: absolute;
  top: var(--space-4);
  right: var(--space-6);
}

.entry-card {
  width: min(100%, 380px);
  padding: var(--space-8) var(--space-6);
  background-color: var(--color-surface);
  color: var(--color-ink);
  text-align: center;
}

.entry-icon {
  border-radius: var(--radius-md);
  object-fit: cover;
}

.entry-card h1 {
  margin: var(--space-3) 0 var(--space-2);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.entry-card p {
  margin: 0 0 var(--space-5);
  color: var(--color-ink-secondary);
  font-size: 14px;
  line-height: 1.55;
}

.entry-widget {
  display: flex;
  justify-content: center;
}

.entry-retry-btn {
  margin-top: var(--space-4);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 0 20px;
  border-radius: var(--radius-sm);
  background-color: var(--color-accent);
  color: var(--color-on-accent);
  font-size: var(--text-ui);
  font-weight: 600;
  transition: background-color var(--duration-base) var(--ease-apple);
}

.entry-retry-btn:hover {
  background-color: var(--color-accent-hover);
}

.entry-retry-btn:active {
  background-color: var(--color-accent-active);
}
</style>
