<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ElMessage } from 'element-plus';
import { ELEMENT_LOCALES, type LocaleCode } from './i18n/index';
import { enhanceText, isApiError } from './services/api';
import { getFilteredText } from './utils/textFilter';
import { useResponsive } from './composables/useResponsive';
import { useTurnstileSession } from './composables/useTurnstileSession';
import type { IgnoreModeId, StyleId } from './types/index';
import AppHeader from './components/AppHeader.vue';
import EntryGate from './components/EntryGate.vue';
import StyleDrawer from './components/StyleDrawer.vue';
import IgnoreModeDrawer from './components/IgnoreModeDrawer.vue';
import WelcomeDialog from './components/WelcomeDialog.vue';

const { t, locale, te } = useI18n();
const { isMobile, isMac, isWindows } = useResponsive();

const elementLocale = computed(() => ELEMENT_LOCALES[locale.value as LocaleCode]);

// 业务状态
const inputText = ref('');
const outputText = ref('');
const isLoading = ref(false);
const selectedStyle = ref<StyleId>('enhanced');
const selectedIgnoreMode = ref<IgnoreModeId>('none');
const styleDrawerVisible = ref(false);
const ignoreDrawerVisible = ref(false);
const showWelcomeDialog = ref(false);

// 进站验证会话
const entryGateRef = ref<InstanceType<typeof EntryGate> | null>(null);
const turnstileContainer = computed<HTMLElement | null>(
  () => entryGateRef.value?.turnstileContainer ?? null
);

const { isAuthenticated, gateStatusText, gateError, requireVerification } = useTurnstileSession(
  turnstileContainer,
  () => {
    if (!localStorage.getItem('kashi-emojilize-visited')) {
      showWelcomeDialog.value = true;
      localStorage.setItem('kashi-emojilize-visited', 'true');
    }
  }
);

// 计算属性
const filteredInputText = computed(() =>
  getFilteredText(inputText.value, selectedIgnoreMode.value)
);
const isFilteredInputEmpty = computed(() => filteredInputText.value.trim().length === 0);
const isDisabled = computed(
  () => isLoading.value || isFilteredInputEmpty.value || !isAuthenticated.value
);
const currentStyleName = computed(() => t(`styles.${selectedStyle.value}.name`));
const currentIgnoreModeName = computed(() =>
  t(`ignore.modes.${selectedIgnoreMode.value}.name`)
);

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
    ElMessage.success(t('actions.submitSuccess'));
  } catch (error) {
    if (!receivedDelta) {
      outputText.value = previousOutput;
    }
    if (isApiError(error) && error.statusCode === 401) {
      await requireVerification('gate.sessionInvalid');
      return;
    }
    ElMessage.error(resolveErrorMessage(error));
    console.error('API Error:', error);
  } finally {
    isLoading.value = false;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    void handleEnhance();
  }
}

function clearInput() {
  inputText.value = '';
  outputText.value = '';
}

async function copyToClipboard() {
  try {
    await navigator.clipboard.writeText(outputText.value);
    ElMessage.success(t('actions.copied'));
  } catch {
    ElMessage.error(t('actions.copyFailed'));
  }
}
</script>

<template>
  <el-config-provider :locale="elementLocale">
    <EntryGate
      v-if="!isAuthenticated"
      ref="entryGateRef"
      :status-text="gateStatusText"
      :has-error="gateError"
      @retry="requireVerification()"
    />

    <div v-else class="app-container">
      <AppHeader />

      <el-main class="app-main">
        <div class="content-wrapper">
          <!-- 左侧：输入框 -->
          <div class="input-section">
            <div class="style-indicator-row">
              <div class="style-indicator">
                <span class="style-indicator-label">{{ t('editor.currentStyle') }}</span>
                <button
                  type="button"
                  class="setting-tag setting-tag--style"
                  data-testid="style-badge"
                  @click="styleDrawerVisible = true"
                >
                  <span>{{ currentStyleName }}</span>
                </button>
              </div>
              <button
                type="button"
                class="setting-tag setting-tag--ignore"
                :class="{ 'is-active': selectedIgnoreMode !== 'none' }"
                data-testid="ignore-badge"
                :title="t('editor.setIgnoreRuleTitle')"
                @click="ignoreDrawerVisible = true"
              >
                {{ currentIgnoreModeName }}
              </button>
              <button
                type="button"
                class="setting-link help-badge"
                data-testid="help-badge"
                :title="t('editor.helpTitle')"
                @click="showWelcomeDialog = true"
              >
                {{ t('editor.helpButton') }}
              </button>
            </div>

            <el-input
              v-model="inputText"
              type="textarea"
              :rows="12"
              :placeholder="t('editor.placeholder')"
              maxlength="5000"
              show-word-limit
              :autosize="{ minRows: 16, maxRows: 24 }"
              @keydown="handleKeydown"
            />

            <p class="hint">
              <template v-if="isMac">
                <kbd>⌘</kbd>+<kbd>Enter</kbd> {{ t('editor.shortcutSubmit') }} |
                {{ t('editor.maxChars') }}
              </template>
              <template v-else-if="isWindows">
                <kbd>Ctrl</kbd>+<kbd>Enter</kbd> {{ t('editor.shortcutSubmit') }} |
                {{ t('editor.maxChars') }}
              </template>
              <template v-else>{{ t('editor.maxChars') }}</template>
            </p>
          </div>

          <!-- 中间：按钮组 -->
          <div class="button-section">
            <el-button
              type="success"
              size="large"
              :loading="isLoading"
              :disabled="isDisabled"
              data-testid="submit-btn"
              @click="handleEnhance"
            >
              {{ isLoading ? t('actions.processing') : t('actions.submit') }}
            </el-button>
            <el-button
              type="default"
              size="large"
              :disabled="isLoading"
              data-testid="clear-btn"
              @click="clearInput"
            >
              {{ t('actions.clear') }}
            </el-button>
            <el-button
              v-if="outputText"
              type="warning"
              size="large"
              data-testid="copy-btn"
              @click="copyToClipboard"
            >
              {{ t('actions.copy') }}
            </el-button>
          </div>

          <!-- 右侧：输出框 -->
          <div class="output-section">
            <div class="output-container">
              <el-empty
                v-if="!outputText"
                :description="t('output.empty')"
                :image-size="80"
              />
              <div v-else class="output-text" data-testid="output-text">
                {{ outputText }}
              </div>
            </div>
          </div>
        </div>
      </el-main>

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

      <el-footer class="app-footer">
        <div class="footer-content">
          <p>
            &copy; 2026 Kisechan |
            <a
              href="https://github.com/Kisechan/kashi-emojilize"
              target="_blank"
              rel="noopener noreferrer"
              >GitHub</a
            >
          </p>
          <p>{{ t('app.footerBuiltWith') }}</p>
        </div>
      </el-footer>

      <WelcomeDialog v-model:visible="showWelcomeDialog" />
    </div>
  </el-config-provider>
</template>
