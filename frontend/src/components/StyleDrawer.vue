<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { STYLE_IDS, type StyleId } from '../types/index';

const props = defineProps<{
  visible: boolean;
  selectedStyle: StyleId;
  isMobile: boolean;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  'update:selectedStyle': [value: StyleId];
}>();

const { t } = useI18n();

const drawerVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
});

const styleValue = computed({
  get: () => props.selectedStyle,
  set: (value: StyleId) => emit('update:selectedStyle', value),
});

const styles = computed(() =>
  STYLE_IDS.map((id) => ({
    id,
    name: t(`styles.${id}.name`),
    example: t(`styles.${id}.example`),
  }))
);

function selectStyle(styleId: StyleId) {
  emit('update:selectedStyle', styleId);
}
</script>

<template>
  <div class="style-drawer-wrapper">
    <el-drawer
      v-model="drawerVisible"
      :direction="isMobile ? 'btt' : 'rtl'"
      :size="isMobile ? '680px' : '360px'"
      :close-on-click-modal="true"
      :close-on-press-escape="true"
      :show-close="true"
      :class="{ 'drawer-mobile': isMobile }"
    >
      <template #header>
        <h2 class="drawer-title">{{ t('styles.drawerTitle') }}</h2>
      </template>
      <div class="style-list">
        <el-radio-group v-model="styleValue" class="style-radio-group">
          <div
            v-for="(style, index) in styles"
            :key="style.id"
            class="style-card"
            :class="{ 'is-selected': selectedStyle === style.id }"
            :style="{ animationDelay: `${index * 0.1}s` }"
            :data-style="style.id"
            @click="selectStyle(style.id)"
          >
            <div class="style-card-header">
              <el-radio :value="style.id" size="large">
                <span class="style-name">{{ style.name }}</span>
              </el-radio>
            </div>
            <div class="example-box">
              <div class="example-text">{{ style.example }}</div>
            </div>
          </div>
        </el-radio-group>
      </div>
    </el-drawer>
  </div>
</template>
