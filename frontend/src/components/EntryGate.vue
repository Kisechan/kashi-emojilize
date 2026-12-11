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
      <el-button v-if="hasError" @click="emit('retry')">
        {{ t('gate.retry') }}
      </el-button>
    </section>
  </main>
</template>
