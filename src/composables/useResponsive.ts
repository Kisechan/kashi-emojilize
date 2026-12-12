import { onMounted, onUnmounted, ref } from 'vue';

export function useResponsive(mobileBreakpoint = 480) {
  const isMobile = ref(
    typeof window !== 'undefined' ? window.innerWidth <= mobileBreakpoint : false
  );

  const platform =
    typeof navigator !== 'undefined' ? navigator.platform : '';
  const isMac = /Mac|iPhone|iPod|iPad/i.test(platform);
  const isWindows = /Win/i.test(platform);

  function updateScreenSize() {
    isMobile.value = window.innerWidth <= mobileBreakpoint;
  }

  onMounted(() => {
    updateScreenSize();
    window.addEventListener('resize', updateScreenSize);
  });

  onUnmounted(() => {
    window.removeEventListener('resize', updateScreenSize);
  });

  return {
    isMobile,
    isMac,
    isWindows,
  };
}
