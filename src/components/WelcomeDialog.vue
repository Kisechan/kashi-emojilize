<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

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
  <el-dialog
    v-model="dialogVisible"
    width="min(600px, calc(100vw - 32px))"
    :aria-label="t('welcome.ariaLabel')"
    align-center
    class="welcome-dialog"
  >
    <div class="welcome-content">
      <section class="welcome-section">
        <h2>{{ t('welcome.greeting') }}</h2>
      </section>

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
            <strong>Kisechan</strong>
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

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="dialogVisible = false">
          {{ t('welcome.confirm') }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>
