<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui';
import { Check, ChevronDown } from 'lucide-vue-next';
import { LOCALE_OPTIONS, setLocale, type LocaleCode } from '../i18n/index';

const { t, locale } = useI18n();

const currentLabel = computed(() => {
  const matched = LOCALE_OPTIONS.find((item) => item.code === locale.value);
  return matched ? matched.label : '简体中文';
});

function handleSelect(code: LocaleCode) {
  setLocale(code);
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <button
        type="button"
        class="language-switcher-trigger"
        :aria-label="t('app.languageLabel')"
        data-testid="language-switcher"
      >
        <span class="language-switcher-label">{{ currentLabel }}</span>
        <ChevronDown
          class="language-switcher-arrow"
          :size="14"
          :stroke-width="1.75"
          aria-hidden="true"
        />
      </button>
    </DropdownMenuTrigger>

    <DropdownMenuPortal>
      <DropdownMenuContent class="language-menu" align="end" :side-offset="6">
        <DropdownMenuItem
          v-for="option in LOCALE_OPTIONS"
          :key="option.code"
          class="language-menu-item"
          :class="{ 'is-active': locale === option.code }"
          :data-locale="option.code"
          @select="handleSelect(option.code)"
        >
          <span>{{ option.label }}</span>
          <Check
            v-if="locale === option.code"
            class="language-menu-check"
            :size="13"
            :stroke-width="2.2"
            aria-hidden="true"
          />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style scoped>
.language-switcher-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  color: var(--color-ink-secondary);
  font-size: var(--text-ui);
  font-weight: 500;
  white-space: nowrap;
  transition: color var(--duration-fast) var(--ease-apple);
}

.language-switcher-trigger:hover {
  color: var(--color-ink);
}

.language-switcher-arrow {
  color: var(--color-ink-muted);
  flex-shrink: 0;
}

@media (max-width: 735px) {
  .language-switcher-trigger {
    font-size: var(--text-caption);
  }
}
</style>

<style>
.language-menu {
  z-index: 80;
  min-width: 136px;
  padding: 4px;
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-dropdown);
  transform-origin: top right;
}

.language-menu[data-state='open'] {
  animation: popover-in var(--duration-fast) var(--ease-apple);
}

.language-menu[data-state='closed'] {
  animation: popover-out var(--duration-fast) var(--ease-apple);
}

.language-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border-radius: var(--radius-xs);
  font-size: var(--text-ui);
  font-weight: 400;
  color: var(--color-ink);
  cursor: pointer;
  outline: none;
  user-select: none;
  transition: background-color var(--duration-fast) var(--ease-apple);
}

.language-menu-item[data-highlighted] {
  background-color: var(--color-surface-subtle);
}

.language-menu-item.is-active {
  font-weight: 600;
  color: var(--color-accent);
}

.language-menu-check {
  color: var(--color-accent);
  flex-shrink: 0;
}
</style>
