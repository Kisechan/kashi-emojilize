import { readonly, ref } from 'vue';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  duration: number;
  open: boolean;
}

const toasts = ref<ToastItem[]>([]);
let nextId = 1;

function push(message: string, variant: ToastVariant = 'info', duration = 2600) {
  const id = nextId++;
  toasts.value = [
    ...toasts.value.slice(-2),
    { id, message, variant, duration, open: true },
  ];
}

export function dismissToast(id: number) {
  toasts.value = toasts.value.filter((item) => item.id !== id);
}

export function setToastOpen(id: number, open: boolean) {
  if (!open) {
    dismissToast(id);
  }
}

export const toast = {
  success: (message: string, duration = 2400) => push(message, 'success', duration),
  error: (message: string, duration = 4000) => push(message, 'error', duration),
  info: (message: string, duration = 2600) => push(message, 'info', duration),
};

export function useToasts() {
  return {
    toasts: readonly(toasts),
    setToastOpen,
  };
}
