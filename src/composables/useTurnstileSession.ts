import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { checkSession, isApiError, openSession } from '../services/api';
import { TURNSTILE_LOCALES, type LocaleCode } from '../i18n/index';

const DEV_BYPASS_TURNSTILE =
  import.meta.env.DEV && import.meta.env.VITE_BYPASS_TURNSTILE === 'true';

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export function useTurnstileSession(
  turnstileRef: Ref<HTMLElement | null>,
  onVerified?: () => void
) {
  const { t, locale } = useI18n();

  const isAuthenticated = ref(DEV_BYPASS_TURNSTILE);
  const gateStatusKey = ref('gate.loading');
  const gateError = ref(false);

  const gateStatusText = computed(() => t(gateStatusKey.value));

  let widgetId: string | undefined;
  let expiryTimer: ReturnType<typeof setTimeout> | undefined;
  let renderTimer: ReturnType<typeof setTimeout> | undefined;
  let scriptErrorCleanup: (() => void) | undefined;
  let scriptFailed = false;
  let disposed = false;

  function cleanupScriptListener() {
    scriptErrorCleanup?.();
    scriptErrorCleanup = undefined;
  }

  function removeWidget() {
    clearTimeout(renderTimer);
    cleanupScriptListener();
    if (widgetId !== undefined && window.turnstile) {
      window.turnstile.remove(widgetId);
      widgetId = undefined;
    }
  }

  function ensureTurnstileScript(reloadIfFailed: boolean) {
    if (window.turnstile) {
      scriptFailed = false;
      return;
    }

    let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    if (reloadIfFailed && scriptFailed) {
      script?.remove();
      script = null;
      scriptFailed = false;
    }

    if (!script) {
      script = document.createElement('script');
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onError = () => {
      scriptFailed = true;
      if (!disposed && !window.turnstile) {
        clearTimeout(renderTimer);
        showGateError('gate.widgetLoadFailed');
      }
    };
    const onLoad = () => {
      scriptFailed = false;
    };

    script.addEventListener('error', onError, { once: true });
    script.addEventListener('load', onLoad, { once: true });
    scriptErrorCleanup = () => {
      script?.removeEventListener('error', onError);
      script?.removeEventListener('load', onLoad);
    };
  }

  function showGateError(messageKey: string) {
    gateError.value = true;
    gateStatusKey.value = messageKey;
  }

  function enterSite(expiresAt?: number) {
    removeWidget();
    isAuthenticated.value = true;
    clearTimeout(expiryTimer);
    if (typeof expiresAt === 'number' && Number.isFinite(expiresAt)) {
      const remainingMs = Math.max(0, expiresAt - Date.now());
      expiryTimer = setTimeout(() => {
        void requireVerification('gate.sessionExpired');
      }, remainingMs);
    }
    onVerified?.();
  }

  async function requireVerification(statusKey = 'gate.prompt') {
    if (DEV_BYPASS_TURNSTILE) {
      isAuthenticated.value = true;
      return;
    }

    clearTimeout(expiryTimer);
    removeWidget();
    isAuthenticated.value = false;
    gateError.value = false;
    gateStatusKey.value = statusKey;
    await nextTick();

    const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
    if (!sitekey) {
      showGateError('gate.unavailable');
      return;
    }

    ensureTurnstileScript(true);

    const deadline = Date.now() + 10_000;
    const render = () => {
      if (disposed) return;
      if (!window.turnstile || !turnstileRef.value) {
        if (scriptFailed || Date.now() >= deadline) {
          scriptFailed = true;
          showGateError('gate.widgetLoadFailed');
        } else {
          renderTimer = setTimeout(render, 100);
        }
        return;
      }

      try {
        const currentLocale = locale.value as LocaleCode;
        widgetId = window.turnstile.render(turnstileRef.value, {
          sitekey,
          action: 'site-entry',
          theme: 'light',
          retry: 'auto',
          size: 'flexible',
          language: TURNSTILE_LOCALES[currentLocale] || 'auto',
          callback: async (token) => {
            gateStatusKey.value = 'gate.verifying';
            try {
              const status = await openSession(token);
              if (!disposed && status.authenticated) {
                enterSite(status.expiresAt);
              }
            } catch (error) {
              if (disposed) return;
              if (isApiError(error)) {
                const candidate = `errors.${error.code}`;
                showGateError(t(candidate) !== candidate ? candidate : 'gate.failed');
              } else {
                showGateError('gate.failed');
              }
            }
          },
          'error-callback': () => showGateError('gate.failed'),
          'expired-callback': () => showGateError('gate.expired'),
        });
      } catch {
        showGateError('gate.widgetLoadFailed');
      }
    };

    render();
  }

  // 当用户停留在验证门禁页切换语言时，以新语言重新渲染 Turnstile 小组件
  watch(locale, () => {
    if (!DEV_BYPASS_TURNSTILE && !isAuthenticated.value && !disposed) {
      void requireVerification(gateError.value ? 'gate.prompt' : gateStatusKey.value);
    }
  });

  onMounted(async () => {
    if (DEV_BYPASS_TURNSTILE) {
      onVerified?.();
      return;
    }
    const status = await checkSession().catch(() => ({ authenticated: false as const }));
    if (status.authenticated) {
      if (!disposed) enterSite(status.expiresAt);
      return;
    }
    if (!disposed) await requireVerification();
  });

  onUnmounted(() => {
    disposed = true;
    clearTimeout(expiryTimer);
    removeWidget();
  });

  return {
    isAuthenticated,
    gateStatusText,
    gateError,
    requireVerification,
  };
}
