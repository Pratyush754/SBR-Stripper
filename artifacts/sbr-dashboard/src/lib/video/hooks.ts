import { useState, useEffect } from 'react';

export function useVideoPlayer({ durations }: { durations: Record<string, number> }) {
  const [currentScene, setCurrentScene] = useState(0);

  useEffect(() => {
    const keys = Object.keys(durations);
    if (keys.length === 0) return;

    let timeoutId: NodeJS.Timeout;
    const playScene = (index: number) => {
      setCurrentScene(index);
      const sceneKey = keys[index];
      const duration = durations[sceneKey];
      
      timeoutId = setTimeout(() => {
        const nextIndex = (index + 1) % keys.length;
        playScene(nextIndex);
      }, duration);
    };

    playScene(0);

    return () => clearTimeout(timeoutId);
  }, [durations]);

  return { currentScene };
}
