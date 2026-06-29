import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video/hooks';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';
import { Scene6 } from './video_scenes/Scene6';

const SCENE_DURATIONS = { 
  title: 4000, 
  problem: 6000, 
  solution: 8000, 
  dashboard: 7000, 
  metrics: 8000,
  outro: 5000
};

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0a1628] font-mono" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none z-50 opacity-10"
           style={{ 
             backgroundImage: `
               linear-gradient(rgba(0, 180, 216, 0.2) 1px, transparent 1px),
               linear-gradient(90deg, rgba(0, 180, 216, 0.2) 1px, transparent 1px)
             `,
             backgroundSize: '40px 40px'
           }} 
      />
      
      {/* Scanline overlay */}
      <div className="absolute inset-0 pointer-events-none z-50 opacity-[0.03] bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px]" />

      {/* Persistent Corner Elements */}
      <div className="absolute top-8 left-8 z-40 text-[#00b4d8] text-[1.2vw] opacity-70">
        SYS.REC // {(currentScene + 1).toString().padStart(2, '0')}
      </div>
      
      <div className="absolute bottom-8 right-8 z-40 text-[#00b4d8] text-[1.2vw] opacity-70">
        STATUS: ONLINE
      </div>

      <AnimatePresence mode="popLayout">
        {currentScene === 0 && <Scene1 key="title" />}
        {currentScene === 1 && <Scene2 key="problem" />}
        {currentScene === 2 && <Scene3 key="solution" />}
        {currentScene === 3 && <Scene4 key="dashboard" />}
        {currentScene === 4 && <Scene5 key="metrics" />}
        {currentScene === 5 && <Scene6 key="outro" />}
      </AnimatePresence>
    </div>
  );
}
