/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module 'virtual:arcana-audio' {
  export const PRIMARY_AMBIENT_TRACK: string | null;
  export const AMBIENT_AUDIO_TRACKS: string[];
  export const DISABLED_AMBIENT_TRACKS: string[];
}
