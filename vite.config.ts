import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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

export default defineConfig({
  plugins: [react(), tailwindcss(), arcanaAudioPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
