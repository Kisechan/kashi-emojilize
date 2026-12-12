<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ArrowDown } from '@element-plus/icons-vue';
import { LOCALE_OPTIONS, setLocale, type LocaleCode } from '../i18n/index';

const { t, locale } = useI18n();

const currentLabel = computed(() => {
  const matched = LOCALE_OPTIONS.find((item) => item.code === locale.value);
  return matched ? matched.label : '简体中文';
});

function handleCommand(command: string) {
  setLocale(command as LocaleCode);
}
</script>

<template>
  <el-dropdown
    trigger="click"
    placement="bottom-end"
    @command="handleCommand"
  >
    <button
      type="button"
      class="language-switcher-trigger"
      :aria-label="t('app.languageLabel')"
      data-testid="language-switcher"
    >
      <span class="language-switcher-globe" aria-hidden="true">🌐</span>
      <span class="language-switcher-label">{{ currentLabel }}</span>
      <el-icon class="language-switcher-arrow" :size="13">
        <ArrowDown />
      </el-icon>
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="option in LOCALE_OPTIONS"
          :key="option.code"
          :command="option.code"
          :class="{ 'is-active-locale': locale === option.code }"
          :data-locale="option.code"
        >
          <span>{{ option.label }}</span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>
