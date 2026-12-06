import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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
      if (fs.existsSync(audioDir)) {
        tracks = fs
          .readdirSync(audioDir, { withFileTypes: true })
          .filter(
            (entry) =>
              entry.isFile() && /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(entry.name)
          )
          .map((entry) => `/audio/${encodeURIComponent(entry.name)}`)
          .sort();
      }
      return `export const AMBIENT_AUDIO_TRACKS = ${JSON.stringify(tracks)};`;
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
