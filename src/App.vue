<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check, ChevronDown, Copy, Loader2 } from 'lucide-vue-next';
import { enhanceText, isApiError } from './services/api';
import { getFilteredText } from './utils/textFilter';
import { useResponsive } from './composables/useResponsive';
import { useTurnstileSession } from './composables/useTurnstileSession';
import { toast } from './composables/useToast';
import { STYLE_IDS, type IgnoreModeId, type StyleId } from './types/index';
import AppHeader from './components/AppHeader.vue';
import AppToast from './components/AppToast.vue';
import EntryGate from './components/EntryGate.vue';
import StyleDrawer from './components/StyleDrawer.vue';
import IgnoreModeDrawer from './components/IgnoreModeDrawer.vue';
import WelcomeDialog from './components/WelcomeDialog.vue';

const { t, te } = useI18n();
const { isMobile, isMac, isWindows } = useResponsive();

// 业务状态
const inputText = ref('');
const outputText = ref('');
const isLoading = ref(false);
const selectedStyle = ref<StyleId>('enhanced');
const selectedIgnoreMode = ref<IgnoreModeId>('none');
const styleDrawerVisible = ref(false);
const ignoreDrawerVisible = ref(false);
const showWelcomeDialog = ref(false);
const justCopied = ref(false);

let copyResetTimer: ReturnType<typeof setTimeout> | undefined;

onUnmounted(() => {
  clearTimeout(copyResetTimer);
});

// 进站验证会话
const entryGateRef = ref<InstanceType<typeof EntryGate> | null>(null);
const turnstileContainer = computed<HTMLElement | null>(
  () => entryGateRef.value?.turnstileContainer ?? null
);

const { isAuthenticated, gateStatusText, gateError, requireVerification } =
  useTurnstileSession(turnstileContainer);

// 计算属性
const styleOptions = computed(() =>
  STYLE_IDS.map((id) => ({
    id,
    name: t(`styles.${id}.name`),
  }))
);

const filteredInputText = computed(() =>
  getFilteredText(inputText.value, selectedIgnoreMode.value)
);
const isFilteredInputEmpty = computed(() => filteredInputText.value.trim().length === 0);
const isDisabled = computed(
  () => isLoading.value || isFilteredInputEmpty.value || !isAuthenticated.value
);
const currentIgnoreModeName = computed(() =>
  t(`ignore.modes.${selectedIgnoreMode.value}.name`)
);

const lineStats = computed(() => {
  if (!inputText.value) return null;
  const total = inputText.value.split(/\r?\n/).length;
  const kept = filteredInputText.value ? filteredInputText.value.split(/\r?\n/).length : 0;
  return { total, kept };
});

function resolveErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    const key = `errors.${error.code}`;
    if (te(key)) {
      return t(key);
    }
  }
  return t('errors.ENHANCE_FAILED');
}

async function handleEnhance() {
  if (isDisabled.value) return;
  isLoading.value = true;
  const previousOutput = outputText.value;
  let receivedDelta = false;

  try {
    outputText.value = await enhanceText(
      filteredInputText.value,
      selectedStyle.value,
      {
        onDelta: (_chunk, accumulated) => {
          receivedDelta = true;
          outputText.value = accumulated;
        },
      }
    );
    toast.success(t('actions.submitSuccess'));
  } catch (error) {
    if (!receivedDelta) {
      outputText.value = previousOutput;
    }
    if (isApiError(error) && error.statusCode === 401) {
      await requireVerification('gate.sessionInvalid');
      return;
    }
    toast.error(resolveErrorMessage(error));
    console.error('API Error:', error);
  } finally {
    isLoading.value = false;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    void handleEnhance();
  }
}

function clearInput() {
  inputText.value = '';
  outputText.value = '';
}

async function copyToClipboard() {
  if (!outputText.value) return;
  try {
    await navigator.clipboard.writeText(outputText.value);
    justCopied.value = true;
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      justCopied.value = false;
    }, 2000);
    toast.success(t('actions.copied'));
  } catch {
    toast.error(t('actions.copyFailed'));
  }
}
</script>

<template>
  <EntryGate
    v-if="!isAuthenticated"
    ref="entryGateRef"
    :status-text="gateStatusText"
    :has-error="gateError"
    @retry="requireVerification()"
  />

  <div v-else class="app-container">
    <AppHeader @open-help="showWelcomeDialog = true" />

    <main class="app-main">
      <div class="workspace">
        <!-- 左侧：输入区（无卡片、无阴影、纯排版分割） -->
        <section class="pane pane--input">
          <div class="pane-toolbar">
            <div class="toolbar-left">
              <div
                class="style-tabs"
                role="radiogroup"
                :aria-label="t('editor.currentStyle')"
              >
                <button
                  v-for="style in styleOptions"
                  :key="style.id"
                  type="button"
                  role="radio"
                  :aria-checked="selectedStyle === style.id"
                  class="style-tab"
                  :class="{ 'is-active': selectedStyle === style.id }"
                  :data-style-option="style.id"
                  @click="selectedStyle = style.id"
                >
                  {{ style.name }}
                </button>
              </div>

              <button
                type="button"
                class="text-link-btn"
                data-testid="style-badge"
                @click="styleDrawerVisible = true"
              >
                {{ t('editor.styleExamples') }}
              </button>
            </div>

            <button
              type="button"
              class="ignore-trigger"
              :class="{ 'is-active': selectedIgnoreMode !== 'none' }"
              data-testid="ignore-badge"
              :title="t('editor.setIgnoreRuleTitle')"
              @click="ignoreDrawerVisible = true"
            >
              <span>{{ currentIgnoreModeName }}</span>
              <ChevronDown :size="14" :stroke-width="1.8" aria-hidden="true" />
            </button>
          </div>

          <div class="pane-body">
            <textarea
              v-model="inputText"
              class="editor-textarea"
              :placeholder="t('editor.placeholder')"
              maxlength="5000"
              spellcheck="false"
              @keydown="handleKeydown"
            />
          </div>

          <div class="pane-footer">
            <div class="footer-meta">
              <span class="char-counter">{{ inputText.length }} / 5000</span>
              <span
                v-if="selectedIgnoreMode !== 'none' && lineStats"
                class="filter-hint"
              >
                {{ t('editor.filteredLinesHint', lineStats) }}
              </span>
              <span v-else-if="isMac" class="shortcut-hint">
                ⌘ + Enter {{ t('editor.shortcutSubmit') }}
              </span>
              <span v-else-if="isWindows" class="shortcut-hint">
                Ctrl + Enter {{ t('editor.shortcutSubmit') }}
              </span>
            </div>

            <div class="footer-actions">
              <button
                v-if="inputText || outputText"
                type="button"
                class="btn-text"
                :disabled="isLoading"
                data-testid="clear-btn"
                @click="clearInput"
              >
                {{ t('actions.clear') }}
              </button>
              <button
                type="button"
                class="btn-primary"
                :disabled="isDisabled"
                data-testid="submit-btn"
                @click="handleEnhance"
              >
                <Loader2
                  v-if="isLoading"
                  class="spin-icon"
                  :size="14"
                  :stroke-width="2"
                  aria-hidden="true"
                />
                <span>{{ isLoading ? t('actions.processing') : t('actions.submit') }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 右侧：输出区 -->
        <section class="pane pane--output">
          <div class="pane-toolbar">
            <div class="output-heading">
              <span class="panel-label">{{ t('output.title') }}</span>
              <span v-if="isLoading" class="streaming-badge">
                <span class="streaming-dot" aria-hidden="true" />
                {{ t('output.streaming') }}
              </span>
            </div>

            <button
              type="button"
              class="btn-copy"
              :class="{ 'is-copied': justCopied }"
              :disabled="!outputText"
              data-testid="copy-btn"
              @click="copyToClipboard"
            >
              <Check v-if="justCopied" :size="15" :stroke-width="2.2" aria-hidden="true" />
              <Copy v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
              <span>{{ justCopied ? t('actions.copiedShort') : t('actions.copy') }}</span>
            </button>
          </div>

          <div class="pane-body pane-body--output">
            <div v-if="!outputText" class="output-empty">
              <p>{{ t('output.empty') }}</p>
            </div>
            <div v-else class="output-text" data-testid="output-text">
              {{ outputText }}
            </div>
          </div>

          <div class="pane-footer pane-footer--output">
            <span v-if="outputText" class="char-counter">
              {{ outputText.length }}
            </span>
          </div>
        </section>
      </div>
    </main>

    <footer class="app-footer">
      <div class="footer-content">
        <p>
          &copy; 2026 Kisechan ·
          <a
            href="https://github.com/Kisechan/kashi-emojilize"
            target="_blank"
            rel="noopener noreferrer"
            >GitHub</a
          >
        </p>
        <p>{{ t('app.footerBuiltWith') }}</p>
      </div>
    </footer>

    <StyleDrawer
      v-model:visible="styleDrawerVisible"
      v-model:selected-style="selectedStyle"
      :is-mobile="isMobile"
    />

    <IgnoreModeDrawer
      v-model:visible="ignoreDrawerVisible"
      v-model:selected-ignore-mode="selectedIgnoreMode"
      :is-mobile="isMobile"
    />

    <WelcomeDialog v-model:visible="showWelcomeDialog" />
  </div>

  <AppToast />
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background-color: var(--color-canvas);
}

.app-main {
  flex: 1;
  padding: var(--space-8) var(--space-8) var(--space-6);
}

/* Flat Split-Pane Workspace — no cards, no outer borders, no shadows */
.workspace {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-width: 1120px;
  width: 100%;
  margin: 0 auto;
  align-items: start;
}

.pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.pane--input {
  padding-right: var(--space-8);
  border-right: 1px solid var(--color-border-subtle);
}

.pane--output {
  padding-left: var(--space-8);
}

/* Minimal Typographic Toolbar */
.pane-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 40px;
  border-bottom: 1px solid var(--color-border-subtle);
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

/* Underline Text Tabs (zero pills, zero boxes) */
.style-tabs {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  height: 40px;
}

.style-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 40px;
  font-size: var(--text-ui);
  font-weight: 500;
  color: var(--color-ink-muted);
  white-space: nowrap;
  transition: color var(--duration-fast) var(--ease-apple);
}

.style-tab:hover {
  color: var(--color-ink);
}

.style-tab.is-active {
  color: var(--color-ink);
  font-weight: 600;
}

.style-tab.is-active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1.5px;
  background-color: var(--color-ink);
}

.text-link-btn {
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-accent);
  white-space: nowrap;
  transition: opacity var(--duration-fast) var(--ease-apple);
}

.text-link-btn:hover {
  opacity: 0.78;
}

/* Flat Text Ignore Trigger */
.ignore-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  color: var(--color-ink-secondary);
  font-size: var(--text-caption);
  font-weight: 500;
  white-space: nowrap;
  transition: color var(--duration-fast) var(--ease-apple);
}

.ignore-trigger:hover {
  color: var(--color-ink);
}

.ignore-trigger.is-active {
  color: var(--color-accent);
  font-weight: 600;
}

/* Ergonomic Clamped Editor & Output Height (never stretches endlessly on tall displays) */
.pane-body {
  height: clamp(300px, 46vh, 440px);
  display: flex;
  flex-direction: column;
}

.editor-textarea {
  flex: 1;
  width: 100%;
  height: 100%;
  padding: 18px 0;
  border: none;
  outline: none;
  resize: none;
  background-color: transparent;
  color: var(--color-ink);
  font-family: var(--font-text);
  font-size: var(--text-body);
  line-height: 1.75;
}

.editor-textarea::placeholder {
  color: var(--color-ink-muted);
}

.editor-textarea:focus-visible {
  outline: none;
}

.output-heading {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.panel-label {
  font-size: var(--text-ui);
  font-weight: 600;
  color: var(--color-ink);
  letter-spacing: -0.01em;
}

.streaming-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-accent);
}

.streaming-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background-color: var(--color-accent);
  animation: pulse-dot 1.2s var(--ease-apple) infinite;
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
}

.pane-body--output {
  overflow-y: auto;
}

.output-empty {
  flex: 1;
  display: flex;
  align-items: flex-start;
  padding: 18px 0;
}

.output-empty p {
  font-size: var(--text-body);
  line-height: 1.75;
  color: var(--color-ink-muted);
}

.output-text {
  width: 100%;
  padding: 18px 0;
  color: var(--color-ink);
  font-family: var(--font-text);
  font-size: var(--text-body);
  line-height: 1.75;
  white-space: pre-wrap;
  word-wrap: break-word;
  word-break: break-word;
}

/* Pane Footer */
.pane-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border-subtle);
}

.pane-footer--output {
  justify-content: flex-end;
}

.footer-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-wrap: wrap;
}

.char-counter {
  font-size: var(--text-caption);
  color: var(--color-ink-muted);
  font-variant-numeric: tabular-nums;
}

.filter-hint {
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-accent);
  font-variant-numeric: tabular-nums;
}

.shortcut-hint {
  font-size: var(--text-caption);
  color: var(--color-ink-muted);
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

/* Minimal Crisp Actions */
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 20px;
  border-radius: var(--radius-sm);
  background-color: var(--color-accent);
  color: var(--color-on-accent);
  font-size: var(--text-ui);
  font-weight: 600;
  white-space: nowrap;
  transition: background-color var(--duration-base) var(--ease-apple);
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--color-accent-hover);
}

.btn-primary:active:not(:disabled) {
  background-color: var(--color-accent-active);
}

.btn-primary:disabled {
  background-color: #e5e5ea;
  color: #a1a1a6;
  cursor: not-allowed;
}

.btn-text {
  font-size: var(--text-ui);
  font-weight: 500;
  color: var(--color-ink-secondary);
  white-space: nowrap;
  transition: color var(--duration-fast) var(--ease-apple);
}

.btn-text:hover:not(:disabled) {
  color: var(--color-ink);
}

.btn-text:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-copy {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  color: var(--color-accent);
  font-size: var(--text-ui);
  font-weight: 500;
  white-space: nowrap;
  transition: opacity var(--duration-fast) var(--ease-apple),
    color var(--duration-fast) var(--ease-apple);
}

.btn-copy:hover:not(:disabled) {
  opacity: 0.78;
}

.btn-copy.is-copied {
  color: var(--color-success);
}

.btn-copy:disabled {
  color: var(--color-ink-muted);
  opacity: 0.45;
  cursor: not-allowed;
}

.spin-icon {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Global Footer */
.app-footer {
  padding: var(--space-4) var(--space-8) var(--space-6);
  border-top: 1px solid var(--color-border-subtle);
}

.footer-content {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.footer-content p {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-ink-muted);
}

.footer-content a {
  color: var(--color-ink-secondary);
  text-decoration: none;
  transition: color var(--duration-fast) var(--ease-apple);
}

.footer-content a:hover {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Responsive Breakpoints */
@media (max-width: 1069px) {
  .app-main {
    padding: var(--space-6) var(--space-5) var(--space-5);
  }

  .pane--input {
    padding-right: var(--space-5);
  }

  .pane--output {
    padding-left: var(--space-5);
  }

  .app-footer {
    padding: var(--space-4) var(--space-5) var(--space-5);
  }
}

@media (max-width: 834px) {
  .workspace {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .pane--input {
    padding-right: 0;
    border-right: none;
  }

  .pane--output {
    padding-left: 0;
  }

  .pane-body {
    height: auto;
    min-height: 180px;
    max-height: 36dvh;
  }

  .editor-textarea {
    min-height: 180px;
  }

  .pane-body--output {
    min-height: 130px;
    max-height: 44dvh;
  }
}

@media (max-width: 735px) {
  .app-main {
    padding: var(--space-3) var(--space-4) var(--space-5);
  }

  .pane-toolbar {
    height: auto;
    min-height: 38px;
    padding: 4px 0;
    flex-wrap: wrap;
    row-gap: 4px;
  }

  .toolbar-left {
    gap: 12px;
  }

  .style-tabs {
    gap: 14px;
    height: 34px;
  }

  .style-tab {
    height: 34px;
  }

  .editor-textarea,
  .output-text,
  .output-empty {
    padding: 14px 0;
    font-size: 16px;
  }

  .shortcut-hint {
    display: none;
  }

  .btn-primary {
    height: 36px;
    padding: 0 20px;
  }

  .app-footer {
    padding: var(--space-3) var(--space-4) var(--space-5);
  }

  .footer-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>
