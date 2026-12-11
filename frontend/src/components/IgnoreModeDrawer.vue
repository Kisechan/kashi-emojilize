<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { IGNORE_MODE_IDS, type IgnoreModeId } from '../types/index';
import { shouldIgnoreLine } from '../utils/textFilter';

const props = defineProps<{
  visible: boolean;
  selectedIgnoreMode: IgnoreModeId;
  isMobile: boolean;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  'update:selectedIgnoreMode': [value: IgnoreModeId];
}>();

const { t, tm, rt } = useI18n();

const drawerVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
});

const modeValue = computed({
  get: () => props.selectedIgnoreMode,
  set: (value: IgnoreModeId) => emit('update:selectedIgnoreMode', value),
});

const ignoreModes = computed(() =>
  IGNORE_MODE_IDS.map((id) => ({
    id,
    name: t(`ignore.modes.${id}.name`),
    description: t(`ignore.modes.${id}.description`),
  }))
);

const exampleLines = computed(() =>
  (tm('ignore.exampleLines') as unknown[]).map((line) => rt(line as string))
);

function selectIgnoreMode(modeId: IgnoreModeId) {
  emit('update:selectedIgnoreMode', modeId);
}
</script>

<template>
  <div class="ignore-drawer-wrapper">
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
        <h2 class="drawer-title">{{ t('ignore.drawerTitle') }}</h2>
      </template>
      <div class="style-list">
        <el-radio-group v-model="modeValue" class="style-radio-group">
          <div
            v-for="(mode, index) in ignoreModes"
            :key="mode.id"
            class="style-card"
            :class="{ 'is-selected': selectedIgnoreMode === mode.id }"
            :style="{ animationDelay: `${index * 0.1}s` }"
            :data-ignore-mode="mode.id"
            @click="selectIgnoreMode(mode.id)"
          >
            <div class="style-card-header">
              <el-radio :value="mode.id" size="large">
                <span class="style-name">{{ mode.name }}</span>
              </el-radio>
            </div>
            <p class="ignore-mode-description">{{ mode.description }}</p>

            <div class="example-box ignore-example-box">
              <div class="example-text ignore-example-text">
                <p
                  v-for="(line, lineIndex) in exampleLines"
                  :key="`${mode.id}-${lineIndex}`"
                  class="ignore-example-line"
                  :class="{
                    'is-ignored': shouldIgnoreLine(lineIndex, mode.id),
                    'is-kept': !shouldIgnoreLine(lineIndex, mode.id),
                  }"
                >
                  {{ line }}
                </p>
              </div>
            </div>
          </div>
        </el-radio-group>
      </div>
    </el-drawer>
  </div>
</template>
