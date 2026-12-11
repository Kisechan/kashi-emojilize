<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import iconUrl from '../assets/icon.jpg';
import LanguageSwitcher from './LanguageSwitcher.vue';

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
          <h2 class="subtitle">{{ t('app.subtitle') }}</h2>
        </div>
      </div>
      <div class="header-actions">
        <LanguageSwitcher />
      </div>
    </div>
  </header>
</template>
