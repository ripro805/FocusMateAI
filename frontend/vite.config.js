import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png', 'models/*.task', 'mediapipe/wasm/*'],
      manifest: {
        name: 'FocusMate AI - ফোকাসমেট এআই',
        short_name: 'FocusMate',
        description: 'শিক্ষার্থীদের জন্য রিয়েল-টাইম মনোযোগ ও ক্লান্তি শনাক্তকরণ এআই সহকারী',
        theme_color: '#0f172a',
        background_color: '#020617',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/app',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/icon-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,task}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024, // 6 MB for face_landmarker.task
        runtimeCaching: [
          {
            // Cache local MediaPipe tasks and wasm models CacheFirst
            urlPattern: ({ url }) => url.pathname.startsWith('/models/') || url.pathname.startsWith('/mediapipe/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'mediapipe-assets',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },
          {
            // NEVER cache API requests (tokens, telemetry, consent, coach)
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
          },
          {
            // NEVER cache WebSocket endpoints
            urlPattern: ({ url }) => url.pathname.startsWith('/ws/'),
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
    visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
      open: false,
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router/') ||
            id.includes('node_modules/react-router-dom/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/recharts/')) {
            return 'vendor-charts';
          }
          if (id.includes('node_modules/framer-motion/')) {
            return 'vendor-motion';
          }
          if (id.includes('node_modules/@mediapipe/tasks-vision/')) {
            return 'vendor-mediapipe';
          }
          if (id.includes('src/i18n/locales/')) {
            return 'i18n-locales';
          }
          if (id.includes('src/lib/gamification/') || id.includes('src/components/gamification/')) {
            return 'gamification';
          }
          if (id.includes('src/lib/audio/') || id.includes('src/components/audio/')) {
            return 'audio-engine';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  test: {
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}', '../extension/test/**/*.test.js'],
    exclude: ['**/node_modules/**', '**/e2e/**', '**/dist/**'],
  },
});
