<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import iconUrl from '../assets/icon.jpg';
import LanguageSwitcher from './LanguageSwitcher.vue';

const emit = defineEmits<{
  openHelp: [];
}>();

const { t } = useI18n();
</script>

<template>
  <header class="page-header">
    <div class="header-content">
      <div class="header-brand">
        <img
          :src="iconUrl"
          :alt="t('app.logoAlt')"
          class="header-icon"
          draggable="false"
        />
        <div class="title-block">
          <h1 class="header-title">{{ t('app.title') }}</h1>
          <p class="subtitle">{{ t('app.subtitle') }}</p>
        </div>
      </div>

      <div class="header-actions">
        <button
          type="button"
          class="header-help-btn"
          data-testid="help-badge"
          :title="t('editor.helpTitle')"
          @click="emit('openHelp')"
        >
          {{ t('editor.helpButton') }}
        </button>
        <span class="header-sep" aria-hidden="true" />
        <LanguageSwitcher />
      </div>
    </div>
  </header>
</template>

<style scoped>
.page-header {
  position: sticky;
  top: 0;
  z-index: 30;
  padding: 14px var(--space-8);
  background-color: var(--color-header-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border-subtle);
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  max-width: 1120px;
  margin: 0 auto;
  width: 100%;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.header-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  object-fit: cover;
  -webkit-user-drag: none;
  flex-shrink: 0;
}

.title-block {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.header-title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--color-ink);
  line-height: 1.25;
}

.subtitle {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-ink-muted);
  line-height: 1.3;
  margin-top: 2px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.header-sep {
  width: 1px;
  height: 12px;
  background-color: var(--color-border);
}

.header-help-btn {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 4px;
  border-radius: var(--radius-xs);
  font-size: var(--text-ui);
  font-weight: 500;
  color: var(--color-ink-secondary);
  transition: color var(--duration-fast) var(--ease-apple);
  white-space: nowrap;
}

.header-help-btn:hover {
  color: var(--color-ink);
}

@media (max-width: 735px) {
  .page-header {
    padding: 10px var(--space-4);
  }

  .header-content {
    gap: 8px;
  }

  .header-brand {
    gap: 8px;
  }

  .header-icon {
    width: 32px;
    height: 32px;
  }

  .header-title {
    font-size: 16px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .subtitle {
    display: none;
  }

  .header-actions {
    gap: 6px;
  }

  .header-help-btn {
    font-size: var(--text-caption);
  }
}
</style>
