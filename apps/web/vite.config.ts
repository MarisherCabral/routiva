import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
  build: mode === 'preview' ? { outDir: 'dist-preview', assetsInlineLimit: 100_000_000 } : {},
  server: { proxy: { '/api': 'http://localhost:4000' } },
  test: { environment: 'jsdom', environmentOptions: { jsdom: { url: 'http://localhost/' } } },
}));
