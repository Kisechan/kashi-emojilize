import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { checkSession, isApiError, openSession } from '../services/api';
import { TURNSTILE_LOCALES, type LocaleCode } from '../i18n/index';

const SESSION_STORAGE_KEY = 'kashi-verification-session';
const DEV_BYPASS_TURNSTILE =
  import.meta.env.DEV && import.meta.env.VITE_BYPASS_TURNSTILE === 'true';

export function useTurnstileSession(
  turnstileRef: Ref<HTMLElement | null>,
  onVerified?: () => void
) {
  const { t, locale } = useI18n();

  const session = ref(DEV_BYPASS_TURNSTILE ? 'local-dev-session' : '');
  const gateStatusKey = ref('gate.loading');
  const gateError = ref(false);

  const gateStatusText = computed(() => t(gateStatusKey.value));

  let widgetId: string | undefined;
  let expiryTimer: ReturnType<typeof setTimeout> | undefined;
  let renderTimer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  function removeWidget() {
    clearTimeout(renderTimer);
    if (widgetId !== undefined && window.turnstile) {
      window.turnstile.remove(widgetId);
      widgetId = undefined;
    }
  }

  function showGateError(messageKey: string) {
    gateError.value = true;
    gateStatusKey.value = messageKey;
  }

  function enterSite(value: string) {
    removeWidget();
    sessionStorage.setItem(SESSION_STORAGE_KEY, value);
    session.value = value;
    clearTimeout(expiryTimer);
    const remainingMs = Math.max(0, Number(value.split('.')[0]) - Date.now());
    expiryTimer = setTimeout(() => {
      void requireVerification('gate.sessionExpired');
    }, remainingMs);
    onVerified?.();
  }

  async function requireVerification(statusKey = 'gate.prompt') {
    if (DEV_BYPASS_TURNSTILE) {
      session.value = 'local-dev-session';
      return;
    }

    clearTimeout(expiryTimer);
    removeWidget();
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    session.value = '';
    gateError.value = false;
    gateStatusKey.value = statusKey;
    await nextTick();

    const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
    if (!sitekey) {
      showGateError('gate.unavailable');
      return;
    }

    const deadline = Date.now() + 10_000;
    const render = () => {
      if (disposed) return;
      if (!window.turnstile || !turnstileRef.value) {
        if (Date.now() >= deadline) {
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
          retry: 'never',
          size: 'flexible',
          language: TURNSTILE_LOCALES[currentLocale] || 'auto',
          callback: async (token) => {
            gateStatusKey.value = 'gate.verifying';
            try {
              const verifiedSession = await openSession(token);
              if (!disposed) enterSite(verifiedSession);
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
    if (!DEV_BYPASS_TURNSTILE && !session.value && !disposed) {
      void requireVerification(gateError.value ? 'gate.prompt' : gateStatusKey.value);
    }
  });

  onMounted(async () => {
    if (DEV_BYPASS_TURNSTILE) {
      onVerified?.();
      return;
    }
    const cached = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (cached && (await checkSession(cached).catch(() => false))) {
      if (!disposed) enterSite(cached);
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
    session,
    gateStatusText,
    gateError,
    requireVerification,
  };
}
