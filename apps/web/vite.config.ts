import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'preview' ? [viteSingleFile()] : [
    // Precaches the app itself only. API data is saved by the app, with its date.
    VitePWA({ manifest: false, injectRegister: false, registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'], maximumFileSizeToCacheInBytes: 3_000_000, navigateFallbackDenylist: [/^\/api/] } }),
  ])],
  build: mode === 'preview' ? { outDir: 'dist-preview', assetsInlineLimit: 100_000_000 } : {},
  server: { proxy: { '/api': 'http://localhost:4000' } },
  test: { environment: 'jsdom', environmentOptions: { jsdom: { url: 'http://localhost/' } } },
}));
