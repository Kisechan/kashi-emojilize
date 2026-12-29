<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';
import { X } from 'lucide-vue-next';

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
}>();

const { t, tm, rt } = useI18n();

const dialogVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
});

const features = computed(() =>
  (tm('welcome.features') as unknown[]).map((item) => rt(item as string))
);
const guideSteps = computed(() =>
  (tm('welcome.guideSteps') as unknown[]).map((step) => rt(step as string))
);
</script>

<template>
  <DialogRoot v-model:open="dialogVisible">
    <DialogPortal>
      <DialogOverlay class="overlay-backdrop" />
      <DialogContent class="welcome-modal" :aria-describedby="undefined">
        <div class="welcome-header">
          <DialogTitle class="welcome-title">{{ t('welcome.greeting') }}</DialogTitle>
          <DialogClose class="welcome-close" :aria-label="t('actions.close')">
            <X :size="16" :stroke-width="2" aria-hidden="true" />
          </DialogClose>
        </div>

        <div class="welcome-body">
          <section class="welcome-section">
            <h3 class="section-title">{{ t('welcome.featuresTitle') }}</h3>
            <ul class="feature-list">
              <li v-for="(item, idx) in features" :key="idx">{{ item }}</li>
            </ul>
          </section>

          <section class="welcome-section">
            <h3 class="section-title">{{ t('welcome.guideTitle') }}</h3>
            <ol class="guide-list">
              <li v-for="(step, idx) in guideSteps" :key="idx">{{ step }}</li>
            </ol>
          </section>

          <section class="welcome-section">
            <h3 class="section-title">{{ t('welcome.aboutTitle') }}</h3>
            <p class="about-text">
              {{ t('welcome.aboutPrefix') }}
              <a href="https://github.com/Kisechan" target="_blank" rel="noopener noreferrer">
                Kisechan
              </a>
              {{ t('welcome.aboutMiddle') }}
              <a
                href="https://github.com/Kisechan/kashi-emojilize"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('welcome.aboutLinkText') }}
              </a>
              {{ t('welcome.aboutSuffix') }}
            </p>
          </section>
        </div>

        <div class="welcome-footer">
          <button type="button" class="welcome-confirm-btn" @click="dialogVisible = false">
            {{ t('welcome.confirm') }}
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style>
.welcome-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 70;
  width: min(520px, calc(100vw - 32px));
  max-height: calc(100dvh - 48px);
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-overlay);
  padding: 24px 26px;
  outline: none;
}

.welcome-modal[data-state='open'] {
  animation: modal-in var(--duration-base) var(--ease-apple);
}

.welcome-modal[data-state='closed'] {
  animation: modal-out var(--duration-fast) var(--ease-apple);
}

.welcome-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.welcome-title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.3;
  color: var(--color-ink);
  margin: 0;
}

.welcome-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-xs);
  color: var(--color-ink-secondary);
  flex-shrink: 0;
  transition: color var(--duration-fast) var(--ease-apple);
}

.welcome-close:hover {
  color: var(--color-ink);
}

.welcome-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 4px;
}

.welcome-section .section-title {
  margin: 0 0 8px;
  font-size: var(--text-ui);
  font-weight: 600;
  color: var(--color-ink);
  letter-spacing: -0.01em;
}

.welcome-section .feature-list,
.welcome-section .guide-list {
  display: grid;
  gap: 6px;
  margin: 0;
  padding-left: 18px;
}

.welcome-section li,
.welcome-section .about-text {
  color: var(--color-ink-secondary);
  font-size: 14px;
  line-height: 1.6;
}

.welcome-section .about-text a {
  color: var(--color-accent);
  font-weight: 500;
  text-decoration: none;
}

.welcome-section .about-text a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.welcome-footer {
  margin-top: 22px;
  display: flex;
  justify-content: flex-end;
}

.welcome-confirm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 20px;
  border-radius: var(--radius-sm);
  background-color: var(--color-accent);
  color: var(--color-on-accent);
  font-size: var(--text-ui);
  font-weight: 600;
  transition: background-color var(--duration-base) var(--ease-apple);
}

.welcome-confirm-btn:hover {
  background-color: var(--color-accent-hover);
}

.welcome-confirm-btn:active {
  background-color: var(--color-accent-active);
}

@media (max-width: 735px) {
  .welcome-modal {
    padding: 20px;
  }

  .welcome-confirm-btn {
    width: 100%;
  }
}
</style>
