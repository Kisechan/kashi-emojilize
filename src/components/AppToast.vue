<script setup lang="ts">
import { ToastDescription, ToastProvider, ToastRoot, ToastViewport } from 'reka-ui';
import { AlertCircle, CheckCircle2, Info } from 'lucide-vue-next';
import { useToasts } from '../composables/useToast';

const { toasts, setToastOpen } = useToasts();
</script>

<template>
  <ToastProvider swipe-direction="up">
    <ToastRoot
      v-for="item in toasts"
      :key="item.id"
      :open="item.open"
      :duration="item.duration"
      class="apple-toast"
      :class="`apple-toast--${item.variant}`"
      @update:open="(open) => setToastOpen(item.id, open)"
    >
      <CheckCircle2
        v-if="item.variant === 'success'"
        class="apple-toast-icon"
        :size="16"
        :stroke-width="2"
        aria-hidden="true"
      />
      <AlertCircle
        v-else-if="item.variant === 'error'"
        class="apple-toast-icon"
        :size="16"
        :stroke-width="2"
        aria-hidden="true"
      />
      <Info
        v-else
        class="apple-toast-icon"
        :size="16"
        :stroke-width="2"
        aria-hidden="true"
      />
      <ToastDescription class="apple-toast-message">
        {{ item.message }}
      </ToastDescription>
    </ToastRoot>

    <ToastViewport class="apple-toast-viewport" />
  </ToastProvider>
</template>

<style scoped>
.apple-toast-viewport {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  max-width: min(420px, calc(100vw - 32px));
  list-style: none;
  outline: none;
  pointer-events: none;
}

.apple-toast {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-dropdown);
  color: var(--color-ink);
  font-size: var(--text-ui);
  font-weight: 500;
  line-height: 1.4;
}

.apple-toast[data-state='open'] {
  animation: toast-in var(--duration-base) var(--ease-apple);
}

.apple-toast[data-state='closed'] {
  animation: toast-out var(--duration-fast) var(--ease-apple);
}

.apple-toast-icon {
  flex-shrink: 0;
}

.apple-toast--success .apple-toast-icon {
  color: var(--color-success);
}

.apple-toast--error {
  border-color: rgba(215, 0, 21, 0.2);
}

.apple-toast--error .apple-toast-icon {
  color: var(--color-error);
}

.apple-toast--info .apple-toast-icon {
  color: var(--color-accent);
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(-8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes toast-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-6px) scale(0.97);
  }
}
</style>
