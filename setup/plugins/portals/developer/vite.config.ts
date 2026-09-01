import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  root: __dirname,
  publicDir: 'public',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@platform/theme/styles': path.resolve(__dirname, '../../themes/theme_dashboard/src/styles/index.css'),
      '@platform/theme': path.resolve(__dirname, '../../themes/theme_dashboard/index.ts'),
      '@platform/orchestrator': path.resolve(__dirname, '../../../orchestrator/src/index.ts'),
    },
  },
});
