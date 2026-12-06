import { useCallback, useEffect, useRef, useState } from 'react';
import { AMBIENT_AUDIO_TRACKS, PRIMARY_AMBIENT_TRACK } from 'virtual:arcana-audio';

interface UseAmbientAudioOptions {
  soundEnabled: boolean;
  onPersistSoundEnabled: (enabled: boolean) => void;
}

export function useAmbientAudio({
  soundEnabled,
  onPersistSoundEnabled,
}: UseAmbientAudioOptions) {
  const trackUrl = PRIMARY_AMBIENT_TRACK ?? AMBIENT_AUDIO_TRACKS[0] ?? null;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const ensureAudio = useCallback((): HTMLAudioElement | null => {
    if (!trackUrl || typeof Audio === 'undefined') return null;
    if (!audioRef.current) {
      const audio = new Audio(trackUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.32;
      audio.addEventListener('play', () => setIsPlaying(true));
      audio.addEventListener('pause', () => setIsPlaying(false));
      audio.addEventListener('ended', () => setIsPlaying(false));
      audioRef.current = audio;
    }
    return audioRef.current;
  }, [trackUrl]);

  const startPlaybackSync = useCallback((): boolean => {
    const audio = ensureAudio();
    if (!audio) return false;
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
      } else {
        setIsPlaying(true);
      }
      return true;
    } catch {
      setIsPlaying(false);
      return false;
    }
  }, [ensureAudio]);

  // If user previously enabled sound, wait for the first explicit tap/keypress
  // anywhere (required by iOS Safari & Android Chrome autoplay policies).
  useEffect(() => {
    if (!soundEnabled || isPlaying || !trackUrl) return;

    const handleFirstGesture = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-sound-toggle="true"]')) {
        return;
      }
      startPlaybackSync();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true, capture: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true, capture: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      window.removeEventListener('keydown', handleFirstGesture, { capture: true });
    };
  }, [soundEnabled, isPlaying, trackUrl, startPlaybackSync]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  const toggleSound = useCallback(() => {
    const currentlyActive = trackUrl ? isPlaying : soundEnabled;

    if (currentlyActive) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      onPersistSoundEnabled(false);
      return;
    }

    onPersistSoundEnabled(true);
    if (trackUrl) {
      startPlaybackSync();
    }
  }, [trackUrl, isPlaying, soundEnabled, onPersistSoundEnabled, startPlaybackSync]);

  return {
    isSoundOn: trackUrl ? isPlaying : soundEnabled,
    hasAudioTrack: Boolean(trackUrl),
    toggleSound,
  };
}
