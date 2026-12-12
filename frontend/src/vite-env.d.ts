/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WORKER_API_BASE_URL?: string
  readonly VITE_TURNSTILE_SITE_KEY?: string
  readonly VITE_BYPASS_TURNSTILE?: string
  readonly VITE_MOCK_API?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Cloudflare Turnstile 全局类型
declare interface Window {
  turnstile: {
    render(
      container: HTMLElement | string,
      params: {
        sitekey: string
        action?: string
        retry?: 'auto' | 'never'
        language?: string
        callback?: (token: string) => void
        'error-callback'?: () => void
        'expired-callback'?: () => void
        theme?: 'light' | 'dark' | 'auto'
        size?: 'normal' | 'compact' | 'flexible'
      }
    ): string
    reset(widgetId?: string): void
    remove(widgetId: string): void
  }
}
