import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 支援 GitHub Pages 子路徑部署（可透過環境變數 VITE_BASE_PATH 調整）
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
