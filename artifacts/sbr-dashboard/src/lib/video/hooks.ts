import { useState, useEffect, useRef, useCallback } from 'react';

interface UseVideoPlayerOptions {
  durations: Record<string, number>;
}

interface VideoPlayerState {
  currentScene: number;
  isPlaying: boolean;
  progress: number;
  totalScenes: number;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  goToScene: (index: number) => void;
}

export function useVideoPlayer({ durations }: UseVideoPlayerOptions): VideoPlayerState {
  const keys = Object.keys(durations);
  const [currentScene, setCurrentScene] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const sceneRef = useRef(currentScene);
  sceneRef.current = currentScene;

  const cancelRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const goToScene = useCallback((index: number) => {
    cancelRaf();
    elapsedRef.current = 0;
    setCurrentScene(index);
    setProgress(0);
  }, [cancelRaf]);

  const next = useCallback(() => {
    cancelRaf();
    elapsedRef.current = 0;
    setProgress(0);
    setCurrentScene(s => (s + 1) % keys.length);
  }, [cancelRaf, keys.length]);

  const prev = useCallback(() => {
    cancelRaf();
    elapsedRef.current = 0;
    setProgress(0);
    setCurrentScene(s => (s - 1 + keys.length) % keys.length);
  }, [cancelRaf, keys.length]);

  const togglePlay = useCallback(() => {
    setIsPlaying(p => !p);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      cancelRaf();
      return;
    }

    const duration = durations[keys[currentScene]];
    const startElapsed = elapsedRef.current;
    const startTime = performance.now() - startElapsed;

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const p = Math.min(elapsed / duration, 1);
      elapsedRef.current = elapsed;
      setProgress(p);

      if (p >= 1) {
        elapsedRef.current = 0;
        setCurrentScene(s => (s + 1) % keys.length);
        setProgress(0);
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return cancelRaf;
  }, [isPlaying, currentScene, durations, keys, cancelRaf]);

  return {
    currentScene,
    isPlaying,
    progress,
    totalScenes: keys.length,
    togglePlay,
    next,
    prev,
    goToScene,
  };
}
