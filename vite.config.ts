import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { cloudflare } from '@cloudflare/vite-plugin';

// https://vite.dev/config/
// https://developers.cloudflare.com/workers/vite-plugin/
export default defineConfig({
  plugins: [vue(), cloudflare()],
});
