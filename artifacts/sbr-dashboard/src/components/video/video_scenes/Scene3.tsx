import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';

const PARTICLES = [
  { angle: 0,   dist: 28, r: 2.5, duration: 0.55, delay: 0.00, color: '#f59e0b' },
  { angle: 45,  dist: 22, r: 1.8, duration: 0.48, delay: 0.08, color: '#00b4d8' },
  { angle: 90,  dist: 30, r: 2.0, duration: 0.60, delay: 0.16, color: '#f59e0b' },
  { angle: 135, dist: 20, r: 1.5, duration: 0.45, delay: 0.24, color: '#00b4d8' },
  { angle: 180, dist: 26, r: 2.2, duration: 0.52, delay: 0.10, color: '#fbbf24' },
  { angle: 225, dist: 18, r: 1.6, duration: 0.42, delay: 0.18, color: '#00b4d8' },
  { angle: 270, dist: 32, r: 2.8, duration: 0.65, delay: 0.06, color: '#f59e0b' },
  { angle: 315, dist: 24, r: 1.9, duration: 0.50, delay: 0.22, color: '#00b4d8' },
  { angle: 22,  dist: 15, r: 1.2, duration: 0.38, delay: 0.30, color: '#fbbf24' },
  { angle: 200, dist: 19, r: 1.4, duration: 0.44, delay: 0.35, color: '#00b4d8' },
];

const NOZZLE_ANGLES = [0, 60, 120, 180, 240, 300];

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 900),
      setTimeout(() => setPhase(3), 1700),
      setTimeout(() => setPhase(4), 6000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const nozzlePoints = useMemo(() =>
    NOZZLE_ANGLES.map(angle => {
      const rad = (angle * Math.PI) / 180;
      return {
        x1: Math.cos(rad) * 9,
        y1: Math.sin(rad) * 9,
        x2: Math.cos(rad) * 17,
        y2: Math.sin(rad) * 17,
      };
    }),
    []
  );

  const particleVectors = useMemo(() =>
    PARTICLES.map(p => {
      const rad = (p.angle * Math.PI) / 180;
      return { dx: Math.cos(rad) * p.dist, dy: Math.sin(rad) * p.dist };
    }),
    []
  );

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#060d1a]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.6 }}
      style={{ fontFamily: '"JetBrains Mono", "Courier New", monospace' }}
    >
      {/* Title block */}
      <motion.div
        className="text-center mb-6 z-10"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : -16 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-[2.2vw] font-bold text-[#00b4d8] tracking-widest">
          INITIATING CLEANING CYCLE
        </div>
        <div className="text-[1.1vw] text-[#00b4d8]/50 tracking-[0.2em] mt-1">
          COL-A1 // UNIT-04 // ARM-01
        </div>
      </motion.div>

      {/* ── MAIN SVG ── */}
      <div className="relative" style={{ width: '42vw', height: '54vh' }}>
        <svg
          viewBox="0 0 440 520"
          className="w-full h-full overflow-visible"
          style={{ filter: 'drop-shadow(0 0 18px rgba(0,180,216,0.15))' }}
        >
          <defs>
            <linearGradient id="sc3-wall" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f2744" />
              <stop offset="60%" stopColor="#1e3a5f" />
              <stop offset="100%" stopColor="#0f2744" />
            </linearGradient>
            <linearGradient id="sc3-latex-l" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id="sc3-latex-r" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id="sc3-arm-shaft" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e3a5f" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e3a5f" />
            </linearGradient>
            <linearGradient id="sc3-carriage" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e4976" />
              <stop offset="100%" stopColor="#0f2744" />
            </linearGradient>
            <radialGradient id="sc3-scrubber-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <filter id="sc3-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="sc3-glow-strong" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="sc3-column-clip">
              <rect x="50" y="32" width="300" height="446" />
            </clipPath>
          </defs>

          {/* ── COLUMN BODY ── */}
          <motion.g
            initial={{ opacity: 0, scaleY: 0 }}
            animate={{ opacity: phase >= 1 ? 1 : 0, scaleY: phase >= 1 ? 1 : 0 }}
            style={{ transformOrigin: '200px 32px' }}
            transition={{ duration: 0.7, ease: 'circOut' }}
          >
            {/* Left structural wall */}
            <rect x="18" y="32" width="34" height="446" fill="url(#sc3-wall)" stroke="#00b4d8" strokeWidth="1" />
            {/* Right structural wall */}
            <rect x="348" y="32" width="34" height="446" fill="url(#sc3-wall)" stroke="#00b4d8" strokeWidth="1" />
            {/* Column floor */}
            <rect x="18" y="474" width="364" height="12" fill="#0f2744" stroke="#00b4d8" strokeWidth="1" />

            {/* Interior cavity */}
            <rect x="52" y="32" width="296" height="442" fill="#04090f" />

            {/* Wall bolts - decorative */}
            {[80, 160, 240, 320, 400].map(y => (
              <g key={y}>
                <circle cx="28" cy={y} r="3" fill="#334155" stroke="#475569" strokeWidth="0.5" />
                <circle cx="372" cy={y} r="3" fill="#334155" stroke="#475569" strokeWidth="0.5" />
              </g>
            ))}

            {/* Column top cap */}
            <rect x="10" y="22" width="380" height="16" fill="#0f2744" stroke="#00b4d8" strokeWidth="1.5" />
            {/* Top cap detail lines */}
            <line x1="60" y1="22" x2="60" y2="38" stroke="#00b4d8" strokeWidth="0.5" opacity="0.4" />
            <line x1="340" y1="22" x2="340" y2="38" stroke="#00b4d8" strokeWidth="0.5" opacity="0.4" />

            {/* ── LATEX BUILDUP ── */}
            {/* Left latex layer */}
            <rect x="52" y="32" width="38" height="442" fill="url(#sc3-latex-l)" />
            {/* Right latex layer */}
            <rect x="310" y="32" width="38" height="442" fill="url(#sc3-latex-r)" />

            {/* Texture lines on latex */}
            {[60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450].map(y => (
              <g key={y}>
                <line x1="52" y1={y} x2="90" y2={y} stroke="#d97706" strokeWidth="0.5" opacity="0.3" />
                <line x1="310" y1={y} x2="348" y2={y} stroke="#d97706" strokeWidth="0.5" opacity="0.3" />
              </g>
            ))}

            {/* ── CLEANING REVEAL (dark overlay expanding from top) ── */}
            <motion.rect
              x="52" y="32" width="38" height="0"
              fill="#04090f"
              animate={{ height: phase >= 3 ? 370 : 0 }}
              transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05 }}
            />
            <motion.rect
              x="310" y="32" width="38" height="0"
              fill="#04090f"
              animate={{ height: phase >= 3 ? 370 : 0 }}
              transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05 }}
            />

            {/* Clean wall reveal shimmer */}
            <motion.rect
              x="52" y="32" width="296" height="3"
              fill="#00b4d8" opacity="0.3"
              animate={{ y: phase >= 3 ? [32, 400] : 32 }}
              transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05 }}
            />
          </motion.g>

          {/* ── DEPTH RULER (right side) ── */}
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 2 ? 0.7 : 0 }}
            transition={{ duration: 0.4 }}
          >
            <rect x="393" y="32" width="3" height="442" fill="#0f2744" />
            {[0, 25, 50, 75, 100].map((pct, i) => {
              const y = 32 + (442 * i) / 4;
              return (
                <g key={pct}>
                  <line x1="390" y1={y} x2="396" y2={y} stroke="#00b4d8" strokeWidth="1" />
                  <text x="402" y={y + 4} fill="#00b4d8" fontSize="9" opacity="0.6">{pct}%</text>
                </g>
              );
            })}
            {/* Depth fill bar */}
            <motion.rect
              x="393" y="32" width="3" height="0"
              fill="#00b4d8"
              animate={{ height: phase >= 3 ? 370 : 0 }}
              transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05 }}
            />
          </motion.g>

          {/* ── RAIL / MOUNTING SYSTEM ── */}
          <motion.g
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : -20 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            {/* Mounting flange top bar */}
            <rect x="8" y="12" width="384" height="14" fill="#1e3a5f" stroke="#00b4d8" strokeWidth="1.5" rx="1" />
            {/* Rail track indicator lines */}
            <line x1="80" y1="15" x2="160" y2="15" stroke="#00b4d8" strokeWidth="0.8" strokeDasharray="6,4" opacity="0.5" />
            <line x1="200" y1="15" x2="320" y2="15" stroke="#00b4d8" strokeWidth="0.8" strokeDasharray="6,4" opacity="0.5" />
            {/* Shaft guide track */}
            <rect x="193" y="12" width="14" height="20" fill="#334155" stroke="#00b4d8" strokeWidth="1" rx="1" />
            {/* Rail bolt heads */}
            {[50, 100, 150, 250, 300, 350].map(x => (
              <rect key={x} x={x - 4} y="13" width="8" height="4" fill="#475569" rx="1" />
            ))}
          </motion.g>

          {/* ── ROBOTIC ARM (descends as unit) ── */}
          <motion.g
            animate={{ y: phase >= 3 ? 355 : 0 }}
            transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05 }}
          >
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: phase >= 2 ? 1 : 0 }}
              transition={{ duration: 0.5 }}
            >
              {/* ── Vertical shaft ── */}
              <rect x="196" y="20" width="8" height="36" fill="url(#sc3-arm-shaft)" />
              {/* Shaft guide rollers */}
              <circle cx="200" cy="28" r="3" fill="#334155" stroke="#64748b" strokeWidth="0.5" />
              <circle cx="200" cy="40" r="3" fill="#334155" stroke="#64748b" strokeWidth="0.5" />

              {/* ── Carriage block ── */}
              <rect x="174" y="48" width="52" height="32" fill="url(#sc3-carriage)" stroke="#00b4d8" strokeWidth="1.5" rx="2" />
              {/* Carriage face plate detail */}
              <rect x="178" y="52" width="44" height="24" fill="#0a1f3d" rx="1" />
              {/* Carriage center indicator */}
              <circle cx="200" cy="64" r="7" fill="none" stroke="#00b4d8" strokeWidth="1.2" />
              <circle cx="200" cy="64" r="3" fill="#00b4d8" opacity="0.8" />
              {/* Carriage LEDs */}
              <circle cx="186" cy="56" r="2" fill="#00b4d8" opacity="0.7" />
              <circle cx="214" cy="56" r="2" fill="#f59e0b" opacity="0.7" />

              {/* ── Horizontal arm strut (carriage → elbow) ── */}
              <rect x="200" y="73" width="92" height="9" fill="#334155" stroke="#475569" strokeWidth="0.5" rx="2" />
              {/* Arm cable channel */}
              <rect x="204" y="75" width="84" height="5" fill="#1e3a5f" rx="1" />
              <line x1="210" y1="77.5" x2="278" y2="77.5" stroke="#00b4d8" strokeWidth="0.5" strokeDasharray="4,3" opacity="0.4" />

              {/* ── Elbow joint ── */}
              <circle cx="292" cy="77" r="11" fill="#0f2744" stroke="#00b4d8" strokeWidth="1.8" filter="url(#sc3-glow)" />
              <circle cx="292" cy="77" r="6" fill="#1e3a5f" stroke="#00b4d8" strokeWidth="1" />
              <circle cx="292" cy="77" r="3" fill="#00b4d8" opacity="0.7" />

              {/* ── Forearm (elbow → wrist) ── */}
              <rect x="288" y="77" width="9" height="44" fill="url(#sc3-arm-shaft)" stroke="#475569" strokeWidth="0.5" rx="2" />

              {/* ── Wrist joint ── */}
              <circle cx="292" cy="121" r="9" fill="#0f2744" stroke="#f59e0b" strokeWidth="1.8" filter="url(#sc3-glow)" />
              <circle cx="292" cy="121" r="5" fill="#1e3a5f" />
              <circle cx="292" cy="121" r="2.5" fill="#f59e0b" opacity="0.8" />

              {/* ── SCRUBBER HEAD ── */}
              {/* Outer glow ring */}
              {phase >= 3 && (
                <circle cx="292" cy="140" r="26" fill="url(#sc3-scrubber-glow)" />
              )}

              {/* Spinning scrubber assembly */}
              <motion.g
                style={{ originX: '292px', originY: '140px' }}
                animate={{ rotate: phase >= 3 ? 360 : 0 }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
              >
                {/* Main scrubber disk */}
                <circle
                  cx="292" cy="140" r="20"
                  fill="#0f2744"
                  stroke="#f59e0b"
                  strokeWidth="2.2"
                  filter="url(#sc3-glow)"
                />
                {/* Inner ring */}
                <circle cx="292" cy="140" r="12" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.5" />

                {/* Nozzle arms */}
                {nozzlePoints.map((p, i) => (
                  <g key={i}>
                    <line
                      x1={292 + p.x1} y1={140 + p.y1}
                      x2={292 + p.x2} y2={140 + p.y2}
                      stroke="#f59e0b"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    {/* Nozzle tip */}
                    <circle
                      cx={292 + p.x2} cy={140 + p.y2}
                      r="2.5"
                      fill="#fbbf24"
                    />
                  </g>
                ))}

                {/* Center hub */}
                <circle cx="292" cy="140" r="6" fill="#f59e0b" opacity="0.9" />
                <circle cx="292" cy="140" r="3" fill="#060d1a" />
              </motion.g>

              {/* ── CLEANING PARTICLES ── */}
              {phase >= 3 && PARTICLES.map((p, i) => (
                <motion.circle
                  key={i}
                  cx={292}
                  cy={140}
                  r={p.r}
                  fill={p.color}
                  animate={{
                    cx: [292, 292 + particleVectors[i].dx],
                    cy: [140, 140 + particleVectors[i].dy],
                    opacity: [0.9, 0],
                    r: [p.r, p.r * 0.3],
                  }}
                  transition={{
                    duration: p.duration,
                    repeat: Infinity,
                    delay: p.delay,
                    ease: 'easeOut',
                  }}
                />
              ))}

              {/* Hydraulic lines from carriage to forearm */}
              <path
                d="M 226 64 Q 260 64 260 90 Q 260 110 288 110"
                fill="none"
                stroke="#00b4d8"
                strokeWidth="1.2"
                strokeDasharray="3,3"
                opacity="0.4"
              />
            </motion.g>
          </motion.g>

          {/* ── SCAN LINE SWEEP ── */}
          {phase >= 3 && (
            <motion.rect
              x="52" y="32" width="296" height="1.5"
              fill="#00b4d8"
              opacity="0.25"
              animate={{ y: [32, 400] }}
              transition={{ duration: 4.2, ease: [0.25, 0.1, 0.25, 1.0], delay: 0.05, repeat: 0 }}
              clipPath="url(#sc3-column-clip)"
            />
          )}
        </svg>

        {/* Status strip below SVG */}
        <motion.div
          className="absolute bottom-[-2vh] left-0 right-0 flex justify-between items-center px-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 2 ? 1 : 0 }}
          transition={{ duration: 0.4 }}
          style={{ fontFamily: 'inherit' }}
        >
          <span className="text-[1vw] text-[#00b4d8]/60 tracking-wider">COL-A1</span>
          <motion.span
            className="text-[1vw] tracking-wider font-bold"
            animate={{ color: phase >= 3 ? '#f59e0b' : '#00b4d8' }}
          >
            {phase >= 4 ? '✓ CYCLE COMPLETE' : phase >= 3 ? '◈ CLEANING...' : '● ARM READY'}
          </motion.span>
          <span className="text-[1vw] text-[#00b4d8]/60 tracking-wider">ARM-01</span>
        </motion.div>
      </div>

      {/* ── LIVE METRICS ── */}
      <motion.div
        className="flex gap-[3vw] mt-[3vh] z-10"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: phase >= 3 ? 1 : 0, y: phase >= 3 ? 0 : 16 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        style={{ fontFamily: 'inherit' }}
      >
        {[
          { label: 'DEPTH', value: '83%', color: '#00b4d8' },
          { label: 'ARM RPM', value: '1,200', color: '#f59e0b' },
          { label: 'PRESSURE', value: '3.2 BAR', color: '#ef4444' },
          { label: 'LATEX REM.', value: '64%', color: '#00b4d8' },
        ].map(m => (
          <div key={m.label} className="text-center">
            <div className="text-[0.9vw] text-white/35 tracking-wider mb-1">{m.label}</div>
            <div className="text-[1.6vw] font-bold" style={{ color: m.color }}>{m.value}</div>
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}
