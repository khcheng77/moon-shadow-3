import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // 相對路徑：部署到 GitHub Pages 子路徑（/moon-shadow-3/）也能載入
  server: { host: true }, // 允許同網段手機連線測試
  build: { target: 'es2022', chunkSizeWarningLimit: 700 }, // three.js 本身約 550 kB
});
