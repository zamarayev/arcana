import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const PRIMARY_AMBIENT_TRACK_FILE = 'reiki.mp3';
const DISABLED_AMBIENT_TRACK_FILES = new Set(['app_music3.mp3']);

function arcanaAudioPlugin(): Plugin {
  const virtualModuleId = 'virtual:arcana-audio';
  const resolvedVirtualModuleId = `\0${virtualModuleId}`;

  return {
    name: 'arcana-audio-discovery',
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId;
      return null;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return null;
      const audioDir = path.resolve(process.cwd(), 'public/audio');
      let tracks: string[] = [];
      let disabledTracks: string[] = [];
      if (fs.existsSync(audioDir)) {
        const audioFiles = fs
          .readdirSync(audioDir, { withFileTypes: true })
          .filter(
            (entry) =>
              entry.isFile() && /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(entry.name)
          )
          .map((entry) => entry.name)
          .sort();

        disabledTracks = audioFiles
          .filter((name) => DISABLED_AMBIENT_TRACK_FILES.has(name))
          .map((name) => `/audio/${encodeURIComponent(name)}`);

        const activeFiles = audioFiles.filter((name) => !DISABLED_AMBIENT_TRACK_FILES.has(name));
        activeFiles.sort((a, b) => {
          if (a === PRIMARY_AMBIENT_TRACK_FILE) return -1;
          if (b === PRIMARY_AMBIENT_TRACK_FILE) return 1;
          return a.localeCompare(b);
        });

        tracks = activeFiles.map((name) => `/audio/${encodeURIComponent(name)}`);
      }
      const primaryTrack = tracks[0] ?? null;
      return [
        `export const PRIMARY_AMBIENT_TRACK = ${JSON.stringify(primaryTrack)};`,
        `export const AMBIENT_AUDIO_TRACKS = ${JSON.stringify(tracks)};`,
        `export const DISABLED_AMBIENT_TRACKS = ${JSON.stringify(disabledTracks)};`,
      ].join('\n');
    },
  };
}

/**
 * After verifying zero runtime fetch('/assets/aistudio/...') calls exist, strip
 * bundled-duplicate .json and .md copies from dist/assets/aistudio/ while
 * preserving the 15 unreferenced screenshots untouched (NEEDS_OWNER_DECISION).
 */
function arcanaPruneDistAistudioDuplicatesPlugin(): Plugin {
  return {
    name: 'arcana-prune-dist-aistudio-duplicates',
    apply: 'build',
    closeBundle() {
      const targetDir = path.resolve(process.cwd(), 'dist/assets/aistudio');
      if (!fs.existsSync(targetDir)) return;
      for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        if (/\.(json|md)$/i.test(entry.name)) {
          fs.unlinkSync(path.join(targetDir, entry.name));
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    arcanaAudioPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      includeAssets: [
        'arcana-icon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: [
          'index.html',
          'manifest.webmanifest',
          'assets/*.{js,css,woff2}',
        ],
        globIgnores: [
          'assets/aistudio/**',
          'assets/*.webp',
          'backgrounds/**',
          'audio/**',
          'sw.js',
          'workbox-*.js',
        ],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/assets/') && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'arcana-card-art-v1',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/backgrounds/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'arcana-backgrounds-v1',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
    arcanaPruneDistAistudioDuplicatesPlugin(),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    watch: {
      ignored: [
        '**/src/assets/images/**',
        '**/public/assets/aistudio/**',
        '**/docs/**',
        '**/dist/**',
        '**/.aistudio/**',
      ],
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
