import { createApp } from 'vue';
import {
  ElButton,
  ElConfigProvider,
  ElDialog,
  ElDrawer,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElEmpty,
  ElFooter,
  ElIcon,
  ElInput,
  ElMain,
  ElRadio,
  ElRadioGroup,
} from 'element-plus';
import 'element-plus/es/components/base/style/css';
import 'element-plus/es/components/button/style/css';
import 'element-plus/es/components/config-provider/style/css';
import 'element-plus/es/components/dialog/style/css';
import 'element-plus/es/components/drawer/style/css';
import 'element-plus/es/components/dropdown/style/css';
import 'element-plus/es/components/dropdown-item/style/css';
import 'element-plus/es/components/dropdown-menu/style/css';
import 'element-plus/es/components/empty/style/css';
import 'element-plus/es/components/footer/style/css';
import 'element-plus/es/components/icon/style/css';
import 'element-plus/es/components/input/style/css';
import 'element-plus/es/components/main/style/css';
import 'element-plus/es/components/message/style/css';
import 'element-plus/es/components/radio/style/css';
import 'element-plus/es/components/radio-group/style/css';
import './styles/design-tokens.css';
import './style.css';
import App from './App.vue';
import { i18n, syncDocumentMeta, type LocaleCode } from './i18n/index';

syncDocumentMeta(i18n.global.locale.value as LocaleCode);

const app = createApp(App);
app.use(i18n);

for (const component of [
  ElButton,
  ElConfigProvider,
  ElDialog,
  ElDrawer,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElEmpty,
  ElFooter,
  ElIcon,
  ElInput,
  ElMain,
  ElRadio,
  ElRadioGroup,
]) {
  app.use(component);
}

app.mount('#app');
