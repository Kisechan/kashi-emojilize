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
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupRoot,
} from 'reka-ui';
import { X } from 'lucide-vue-next';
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
  <DialogRoot v-model:open="drawerVisible">
    <DialogPortal>
      <DialogOverlay class="overlay-backdrop" />
      <DialogContent
        class="apple-sheet"
        :class="{ 'apple-sheet--mobile': isMobile }"
        :aria-describedby="undefined"
      >
        <div class="sheet-header">
          <DialogTitle class="sheet-title">{{ t('styles.drawerTitle') }}</DialogTitle>
          <DialogClose class="sheet-close" :aria-label="t('actions.close')">
            <X :size="16" :stroke-width="2" aria-hidden="true" />
          </DialogClose>
        </div>

        <div class="sheet-body">
          <RadioGroupRoot v-model="styleValue" class="option-list">
            <div
              v-for="style in styles"
              :key="style.id"
              class="option-card"
              :class="{ 'is-selected': selectedStyle === style.id }"
              :data-style="style.id"
              @click="selectStyle(style.id)"
            >
              <div class="option-card-header">
                <RadioGroupItem :value="style.id" class="apple-radio" :id="`style-opt-${style.id}`">
                  <RadioGroupIndicator class="apple-radio-dot" />
                </RadioGroupItem>
                <label :for="`style-opt-${style.id}`" class="option-name">
                  {{ style.name }}
                </label>
              </div>
              <div class="example-box">
                <div class="example-text">{{ style.example }}</div>
              </div>
            </div>
          </RadioGroupRoot>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style>
.apple-sheet {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 70;
  width: min(400px, 100vw);
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  border-left: 1px solid var(--color-border);
  box-shadow: var(--shadow-overlay);
  outline: none;
}

.apple-sheet[data-state='open'] {
  animation: sheet-in-right var(--duration-slow) var(--ease-apple);
}

.apple-sheet[data-state='closed'] {
  animation: sheet-out-right var(--duration-base) var(--ease-apple);
}

.apple-sheet--mobile {
  top: auto;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  max-height: 82dvh;
  border-left: none;
  border-top: 1px solid var(--color-border);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.apple-sheet--mobile[data-state='open'] {
  animation: sheet-in-bottom var(--duration-slow) var(--ease-apple);
}

.apple-sheet--mobile[data-state='closed'] {
  animation: sheet-out-bottom var(--duration-base) var(--ease-apple);
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px;
  border-bottom: 1px solid var(--color-border-subtle);
  flex-shrink: 0;
}

.sheet-title {
  font-family: var(--font-display);
  font-size: var(--text-title);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--color-ink);
  margin: 0;
}

.sheet-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-xs);
  color: var(--color-ink-secondary);
  transition: color var(--duration-fast) var(--ease-apple);
}

.sheet-close:hover {
  color: var(--color-ink);
}

.sheet-body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px 22px 24px;
}

.option-list {
  display: flex;
  flex-direction: column;
}

.option-card {
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border-subtle);
  cursor: pointer;
}

.option-card:last-child {
  border-bottom: none;
}

.option-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.apple-radio {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border-strong);
  background-color: var(--color-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: border-color var(--duration-fast) var(--ease-apple),
    background-color var(--duration-fast) var(--ease-apple);
}

.apple-radio[data-state='checked'] {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
}

.apple-radio-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-on-accent);
}

.option-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-ink);
  cursor: pointer;
}

.option-card.is-selected .option-name {
  color: var(--color-accent);
}

.example-box {
  padding: 10px 12px;
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-sm);
}

.example-text {
  font-size: var(--text-ui);
  color: var(--color-ink);
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 180px;
  overflow-y: auto;
}
</style>
