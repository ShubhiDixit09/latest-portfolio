import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', 'night.html', 'plate.html', 'line.html'] } },
});
