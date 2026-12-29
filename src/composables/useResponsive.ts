import { onMounted, onUnmounted, ref } from 'vue';

export function useResponsive(mobileBreakpoint = 735) {
  const query = `(max-width: ${mobileBreakpoint}px)`;
  const isMobile = ref(
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const platform =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
          ?.platform || ua
      : '';
  const isMac = /Mac|iPhone|iPod|iPad/i.test(platform);
  const isWindows = /Win/i.test(platform);

  let mql: MediaQueryList | null = null;

  function handleChange(event: MediaQueryListEvent) {
    isMobile.value = event.matches;
  }

  onMounted(() => {
    mql = window.matchMedia(query);
    isMobile.value = mql.matches;
    mql.addEventListener('change', handleChange);
  });

  onUnmounted(() => {
    mql?.removeEventListener('change', handleChange);
  });

  return {
    isMobile,
    isMac,
    isWindows,
  };
}
