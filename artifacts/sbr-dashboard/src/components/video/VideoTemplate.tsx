import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video/hooks';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';
import { Scene6 } from './video_scenes/Scene6';

const SCENE_DURATIONS: Record<string, number> = {
  title: 5000,
  problem: 7000,
  cleaning: 10000,
  dashboard: 7000,
  metrics: 8000,
  outro: 6000,
};

const SCENE_LABELS = [
  'SYSTEM INTRO',
  'THE PROBLEM',
  'CLEANING CYCLE',
  'CONTROL PANEL',
  'KEY METRICS',
  'SYSTEM READY',
];

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

function PrevIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M6 18l8.5-6L6 6v12zm2.5-6l5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z" />
    </svg>
  );
}

export default function VideoTemplate() {
  const { currentScene, isPlaying, progress, totalScenes, togglePlay, next, prev, goToScene } =
    useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div
      className="relative w-full h-screen overflow-hidden bg-[#060d1a] flex flex-col"
      style={{ fontFamily: '"JetBrains Mono", "Courier New", monospace' }}
    >
      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-10 opacity-[0.06]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,180,216,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,180,216,0.5) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
        }}
      />

      {/* Scanline overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 opacity-[0.025] bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_3px]" />

      {/* ── TOP BAR ── */}
      <div className="relative z-20 flex items-center justify-between px-8 py-4 border-b border-[#00b4d8]/20 bg-[#060d1a]/80 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-[#00b4d8] animate-pulse" />
            <span className="w-2 h-2 rounded-full bg-[#00b4d8]/40" />
            <span className="w-2 h-2 rounded-full bg-[#00b4d8]/40" />
          </div>
          <span className="text-[#00b4d8]/60 text-sm tracking-widest">SBR_STRIPPER // UNIT_04</span>
        </div>

        <div className="text-center">
          <motion.div
            key={currentScene}
            className="text-[#00b4d8] text-sm tracking-[0.25em] font-bold"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {SCENE_LABELS[currentScene]}
          </motion.div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400/80 text-xs tracking-widest">STATUS: ONLINE</span>
          </div>
          <div className="text-[#00b4d8]/40 text-xs tracking-wider border border-[#00b4d8]/20 px-2 py-1">
            CONFIG: STD_OP
          </div>
        </div>
      </div>

      {/* ── SCENE AREA ── */}
      <div className="relative flex-1 overflow-hidden z-10">
        <AnimatePresence mode="popLayout">
          {currentScene === 0 && <Scene1 key="title" />}
          {currentScene === 1 && <Scene2 key="problem" />}
          {currentScene === 2 && <Scene3 key="cleaning" />}
          {currentScene === 3 && <Scene4 key="dashboard" />}
          {currentScene === 4 && <Scene5 key="metrics" />}
          {currentScene === 5 && <Scene6 key="outro" />}
        </AnimatePresence>

        {/* Initial play overlay */}
        {!isPlaying && currentScene === 0 && progress === 0 && (
          <motion.div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#060d1a]/70 backdrop-blur-sm cursor-pointer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={togglePlay}
          >
            <motion.div
              className="flex flex-col items-center gap-6"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <motion.div
                className="w-24 h-24 rounded-full border-2 border-[#00b4d8] flex items-center justify-center text-[#00b4d8]"
                animate={{ boxShadow: ['0 0 0px #00b4d8', '0 0 30px #00b4d880', '0 0 0px #00b4d8'] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 ml-1">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </motion.div>
              <div className="text-[#00b4d8] text-sm tracking-[0.4em] opacity-80">LAUNCH DEMO</div>
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* ── CONTROLS BAR ── */}
      <div className="relative z-20 flex-shrink-0 border-t border-[#00b4d8]/20 bg-[#060d1a]/90 backdrop-blur-sm px-8 py-4">
        {/* Progress bar */}
        <div className="w-full h-[2px] bg-[#00b4d8]/15 mb-4 relative overflow-hidden">
          <motion.div
            className="absolute left-0 top-0 h-full bg-[#00b4d8]"
            style={{ width: `${progress * 100}%` }}
          />
          {/* Glow on progress head */}
          <motion.div
            className="absolute top-[-2px] h-[6px] w-[6px] rounded-full bg-[#00b4d8]"
            style={{ left: `calc(${progress * 100}% - 3px)` }}
          />
        </div>

        <div className="flex items-center justify-between">
          {/* Scene dots */}
          <div className="flex items-center gap-2">
            {Array.from({ length: totalScenes }).map((_, i) => (
              <button
                key={i}
                onClick={() => goToScene(i)}
                className="group flex flex-col items-center gap-1 transition-all"
                title={SCENE_LABELS[i]}
              >
                <motion.div
                  className="rounded-full transition-all duration-300"
                  animate={{
                    width: i === currentScene ? 24 : 8,
                    height: 8,
                    backgroundColor: i === currentScene ? '#00b4d8' : 'rgba(0,180,216,0.25)',
                  }}
                />
              </button>
            ))}
          </div>

          {/* Center controls */}
          <div className="flex items-center gap-4">
            <button
              onClick={prev}
              className="text-[#00b4d8]/60 hover:text-[#00b4d8] transition-colors p-2 hover:bg-[#00b4d8]/10 rounded"
            >
              <PrevIcon />
            </button>

            <button
              onClick={togglePlay}
              className="w-12 h-12 rounded-full border-2 border-[#00b4d8] flex items-center justify-center text-[#00b4d8] hover:bg-[#00b4d8]/15 transition-all"
              style={{ boxShadow: isPlaying ? '0 0 16px rgba(0,180,216,0.4)' : 'none' }}
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>

            <button
              onClick={next}
              className="text-[#00b4d8]/60 hover:text-[#00b4d8] transition-colors p-2 hover:bg-[#00b4d8]/10 rounded"
            >
              <NextIcon />
            </button>
          </div>

          {/* Scene counter */}
          <div className="text-right">
            <div className="text-[#00b4d8]/40 text-xs tracking-wider">
              SCENE{' '}
              <span className="text-[#00b4d8] font-bold">{String(currentScene + 1).padStart(2, '0')}</span>
              {' '}/{' '}{String(totalScenes).padStart(2, '0')}
            </div>
            <div className="text-[#00b4d8]/30 text-[10px] tracking-widest mt-1">
              {Math.round(progress * 100)}% COMPLETE
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
