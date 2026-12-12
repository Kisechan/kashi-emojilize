import { createApp } from 'vue';
import './styles/design-tokens.css';
import './style.css';
import App from './App.vue';
import { i18n, syncDocumentMeta, type LocaleCode } from './i18n/index';

syncDocumentMeta(i18n.global.locale.value as LocaleCode);

const app = createApp(App);
app.use(i18n);
app.mount('#app');
