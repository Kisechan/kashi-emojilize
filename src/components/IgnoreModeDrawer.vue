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
  <DialogRoot v-model:open="drawerVisible">
    <DialogPortal>
      <DialogOverlay class="overlay-backdrop" />
      <DialogContent
        class="apple-sheet"
        :class="{ 'apple-sheet--mobile': isMobile }"
        :aria-describedby="undefined"
      >
        <div class="sheet-header">
          <DialogTitle class="sheet-title">{{ t('ignore.drawerTitle') }}</DialogTitle>
          <DialogClose class="sheet-close" :aria-label="t('actions.close')">
            <X :size="16" :stroke-width="2" aria-hidden="true" />
          </DialogClose>
        </div>

        <div class="sheet-body">
          <RadioGroupRoot v-model="modeValue" class="option-list">
            <div
              v-for="mode in ignoreModes"
              :key="mode.id"
              class="option-card"
              :class="{ 'is-selected': selectedIgnoreMode === mode.id }"
              :data-ignore-mode="mode.id"
              @click="selectIgnoreMode(mode.id)"
            >
              <div class="option-card-header">
                <RadioGroupItem :value="mode.id" class="apple-radio" :id="`ignore-opt-${mode.id}`">
                  <RadioGroupIndicator class="apple-radio-dot" />
                </RadioGroupItem>
                <label :for="`ignore-opt-${mode.id}`" class="option-name">
                  {{ mode.name }}
                </label>
              </div>
              <p class="ignore-mode-description">{{ mode.description }}</p>

              <div class="example-box">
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
          </RadioGroupRoot>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.ignore-mode-description {
  margin: -4px 0 10px 28px;
  font-size: var(--text-caption);
  color: var(--color-ink-secondary);
}

.ignore-example-text {
  max-height: 210px;
}

.ignore-example-line {
  margin: 0;
}

.ignore-example-line.is-ignored {
  color: var(--color-error);
  opacity: 0.72;
  text-decoration: line-through;
  text-decoration-thickness: 1.25px;
  font-weight: 400;
}

.ignore-example-line.is-kept {
  color: var(--color-ink);
  font-weight: 500;
}
</style>
