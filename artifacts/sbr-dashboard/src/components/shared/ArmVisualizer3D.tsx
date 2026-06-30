import { useRef, useEffect, useState, useCallback } from "react";

// ── Layout constants ───────────────────────────────────────────────────────────
const W = 460;
const H = 510;
const COL_CX = 220;
const COL_TOP_CY = 72;
const COL_BOT_CY = 444;
const COL_RX = 138;
const COL_RY = 34;
const TRAY_CY = [112, 172, 232, 292, 352, 412];
const TRAY_RX = 126;
const TRAY_RY = 31;
const TRAY_COUNT = TRAY_CY.length;
const RAIL_X = 374;
const ARM_HOME_Y = 54;

export interface TrayInfo {
  foulingPct: number | null;
  willClean: boolean;
  cleaned: boolean;
}

export interface ArmVisualizer3DProps {
  state: string;         // idle | moving | scanning | analyzing | cleaning | homing
  currentTray: number;
  trayData: TrayInfo[];
  cleanProgress: number; // 0-1
  scanProgress: number;  // 0-1
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function foulingColor(pct: number | null): string {
  if (pct === null) return "#f59e0b";
  if (pct >= 70) return "#ef4444";
  if (pct >= 50) return "#f59e0b";
  return "#22c55e";
}

function foulingBg(pct: number | null): string {
  if (pct === null) return "url(#av3-latex)";
  if (pct >= 70) return "#b91c1c";
  if (pct >= 50) return "#d97706";
  return "#15803d";
}

// ── Spinning Scrubber ─────────────────────────────────────────────────────────
function Scrubber({ cx, cy, spinning }: { cx: number; cy: number; spinning: boolean }) {
  const [angle, setAngle] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  useEffect(() => {
    if (!spinning) return;
    const tick = (t: number) => {
      const dt = Math.min((t - lastRef.current) / 1000, 0.05);
      lastRef.current = t;
      setAngle(a => (a + dt * 540) % 360);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(t => { lastRef.current = t; rafRef.current = requestAnimationFrame(tick); });
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [spinning]);

  const nozzles = [0, 60, 120, 180, 240, 300].map(a => {
    const rad = ((a + angle) * Math.PI) / 180;
    return {
      x1: cx + Math.cos(rad) * 7, y1: cy + Math.sin(rad) * 5,
      x2: cx + Math.cos(rad) * 18, y2: cy + Math.sin(rad) * 11,
    };
  });

  return (
    <g>
      {spinning && <ellipse cx={cx} cy={cy} rx={22} ry={14} fill="none" stroke="#00e5ff" strokeWidth={8} opacity={0.12} />}
      {nozzles.map((n, i) => (
        <g key={i}>
          <line x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={spinning ? "#f59e0b" : "#475569"} strokeWidth={3} strokeLinecap="round" />
          <circle cx={n.x2} cy={n.y2} r={2.5} fill={spinning ? "#fbbf24" : "#334155"} />
        </g>
      ))}
      <ellipse cx={cx} cy={cy} rx={12} ry={8} fill="#0f2744" stroke={spinning ? "#f59e0b" : "#334155"} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={4} fill={spinning ? "#f59e0b" : "#475569"} />
      <circle cx={cx} cy={cy} r={2} fill="#04090f" />
    </g>
  );
}

// ── Scan Sensor ───────────────────────────────────────────────────────────────
function ScanSensor({ cx, cy, active }: { cx: number; cy: number; active: boolean }) {
  const [pulse, setPulse] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  useEffect(() => {
    if (!active) { setPulse(0); return; }
    const tick = (t: number) => {
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      setPulse(p => (p + dt * 3) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(t => { lastRef.current = t; rafRef.current = requestAnimationFrame(tick); });
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [active]);

  const glow = active ? 0.5 + Math.sin(pulse) * 0.5 : 0;

  return (
    <g>
      {active && <ellipse cx={cx} cy={cy} rx={28} ry={16} fill="none" stroke="#4ade80" strokeWidth={6} opacity={glow * 0.25} />}
      <ellipse cx={cx} cy={cy} rx={14} ry={9} fill="#071629" stroke={active ? "#4ade80" : "#334155"} strokeWidth={2} />
      {/* Lens rings */}
      <ellipse cx={cx} cy={cy} rx={9} ry={6} fill="#0a1f3d" stroke={active ? "#4ade80" : "#1e3a5f"} strokeWidth={1.5} />
      <ellipse cx={cx} cy={cy} rx={5} ry={3} fill={active ? "#4ade80" : "#1e3a5f"} opacity={active ? 0.7 + glow * 0.3 : 0.4} />
      <circle cx={cx} cy={cy} r={2} fill={active ? "#86efac" : "#334155"} />
    </g>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export function ArmVisualizer3D({ state, currentTray, trayData, cleanProgress, scanProgress }: ArmVisualizer3DProps) {
  const armYRef = useRef<number>(ARM_HOME_Y);
  const [armY, setArmY] = useState(ARM_HOME_Y);
  const [glowPulse, setGlowPulse] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);
  const glowDir = useRef(1);

  const targetArmY = currentTray >= 0 && currentTray < TRAY_COUNT
    ? TRAY_CY[currentTray] - 24
    : ARM_HOME_Y;

  const isScanning = state === "scanning";
  const isCleaning = state === "cleaning";
  const isMoving = state === "moving" || state === "homing";
  const isAnalyzing = state === "analyzing";

  const stateColor = state === "error" ? "#ef4444"
    : isCleaning ? "#00e5ff"
    : isScanning ? "#4ade80"
    : isAnalyzing ? "#a78bfa"
    : isMoving ? "#f59e0b"
    : "#22c55e";

  const animate = useCallback((t: number) => {
    const dt = Math.min((t - lastRef.current) / 1000, 0.05);
    lastRef.current = t;
    armYRef.current = lerp(armYRef.current, targetArmY, dt * (isMoving ? 3.5 : 2.0));
    setArmY(Math.round(armYRef.current * 10) / 10);
    setGlowPulse(prev => {
      const next = prev + glowDir.current * dt * 2.5;
      if (next >= 1) { glowDir.current = -1; return 1; }
      if (next <= 0) { glowDir.current = 1; return 0; }
      return next;
    });
    rafRef.current = requestAnimationFrame(animate);
  }, [targetArmY, isMoving]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(t => { lastRef.current = t; rafRef.current = requestAnimationFrame(animate); });
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [animate]);

  // Spray particles (cleaning only)
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; vx: number; vy: number; op: number }[]>([]);
  const pidRef = useRef(0);
  const pRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isCleaning || currentTray < 0) { setParticles([]); return; }
    const scrubX = COL_CX;
    const scrubY = armY + 26;
    const tick = () => {
      setParticles(prev => {
        const next = prev
          .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, op: p.op - 0.025 }))
          .filter(p => p.op > 0.05);
        if (next.length < 20) {
          const a = Math.random() * Math.PI * 2;
          const spd = 0.6 + Math.random() * 1.2;
          next.push({ id: pidRef.current++, x: scrubX + (Math.random() - 0.5) * 24, y: scrubY, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.55 - 0.35, op: 0.85 });
        }
        return next;
      });
      pRafRef.current = requestAnimationFrame(tick);
    };
    pRafRef.current = requestAnimationFrame(tick);
    return () => { if (pRafRef.current) cancelAnimationFrame(pRafRef.current); };
  }, [isCleaning, currentTray, armY]);

  // Scan beam position (ping-pong)
  const scanBeamX = (() => {
    const p = scanProgress <= 0.5 ? scanProgress * 2 : (1 - scanProgress) * 2;
    return COL_CX - TRAY_RX + p * TRAY_RX * 2;
  })();

  const colBodyPath = `M ${COL_CX - COL_RX} ${COL_TOP_CY} L ${COL_CX - COL_RX} ${COL_BOT_CY} A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX + COL_RX} ${COL_BOT_CY} L ${COL_CX + COL_RX} ${COL_TOP_CY} A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX - COL_RX} ${COL_TOP_CY}`;
  const rightBodyPath = `M ${COL_CX} ${COL_TOP_CY} A ${COL_RX} ${COL_RY} 0 0 1 ${COL_CX + COL_RX} ${COL_TOP_CY} L ${COL_CX + COL_RX} ${COL_BOT_CY} A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX} ${COL_BOT_CY} Z`;

  return (
    <div className="w-full h-full flex items-center justify-center" style={{ minHeight: 420, background: "transparent" }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" style={{ maxHeight: "100%", overflow: "visible" }} fontFamily="'JetBrains Mono','Courier New',monospace">
        <defs>
          <linearGradient id="av3-col-body" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0a1f3d" />
            <stop offset="40%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#0f2744" />
          </linearGradient>
          <linearGradient id="av3-col-right" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0a1f3d" />
            <stop offset="100%" stopColor="#071629" />
          </linearGradient>
          <linearGradient id="av3-interior" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020608" />
            <stop offset="100%" stopColor="#04090f" />
          </linearGradient>
          <linearGradient id="av3-latex" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="av3-arm" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e3a5f" />
          </linearGradient>
          <linearGradient id="av3-scan-beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0" />
            <stop offset="50%" stopColor="#4ade80" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
          </linearGradient>
          <filter id="av3-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="av3-glow-soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="av3-col-clip">
            <path d={`M ${COL_CX - COL_RX + 4} ${COL_TOP_CY} A ${COL_RX - 4} ${COL_RY - 1} 0 0 1 ${COL_CX + COL_RX - 4} ${COL_TOP_CY} L ${COL_CX + COL_RX - 4} ${COL_BOT_CY} A ${COL_RX - 4} ${COL_RY - 1} 0 0 1 ${COL_CX - COL_RX + 4} ${COL_BOT_CY} Z`} />
          </clipPath>
        </defs>

        {/* Shadow */}
        <ellipse cx={COL_CX + 6} cy={COL_BOT_CY + 8} rx={COL_RX} ry={COL_RY} fill="rgba(0,0,0,0.5)" />

        {/* Column body */}
        <path d={colBodyPath} fill="url(#av3-col-body)" stroke="#1e4976" strokeWidth={1.5} />
        <path d={rightBodyPath} fill="url(#av3-col-right)" stroke="#0f2744" strokeWidth={1} />
        <rect x={COL_CX - COL_RX + 4} y={COL_TOP_CY} width={(COL_RX - 4) * 2} height={COL_BOT_CY - COL_TOP_CY} fill="url(#av3-interior)" clipPath="url(#av3-col-clip)" />

        {/* Wall bolts */}
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <circle key={`bl-${i}`} cx={COL_CX - COL_RX + 6} cy={COL_TOP_CY + t * (COL_BOT_CY - COL_TOP_CY)} r={3} fill="#0f2744" stroke="#1e4976" strokeWidth={1} />
        ))}
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <circle key={`br-${i}`} cx={COL_CX + COL_RX - 6} cy={COL_TOP_CY + t * (COL_BOT_CY - COL_TOP_CY)} r={3} fill="#071629" stroke="#0f2744" strokeWidth={1} />
        ))}

        {/* ── TRAYS (inside column) ──────────────────────────────────────── */}
        <g clipPath="url(#av3-col-clip)">
          {TRAY_CY.slice().reverse().map((cy, ri) => {
            const i = TRAY_COUNT - 1 - ri;
            const info = trayData[i] ?? { foulingPct: null, willClean: false, cleaned: false };
            const isCurrent = currentTray === i;
            const latexScale = info.cleaned ? 0
              : (isCleaning && isCurrent) ? 1 - cleanProgress
              : info.foulingPct !== null ? info.foulingPct / 100
              : 1;
            const latexH = latexScale * 18;
            const latexRX = Math.max(0, latexScale * (TRAY_RX - 10));
            const latexRY = Math.max(0, latexScale * (TRAY_RY - 5));
            const fc = foulingColor(info.foulingPct);
            const isScanned = info.foulingPct !== null;

            return (
              <g key={i}>
                {/* Tray plate */}
                <ellipse cx={COL_CX} cy={cy} rx={TRAY_RX} ry={TRAY_RY} fill="#0d1f35" stroke={isCurrent ? stateColor : "#1e3a5f"} strokeWidth={isCurrent ? 1.5 : 1} />
                <ellipse cx={COL_CX} cy={cy - 2} rx={TRAY_RX - 4} ry={TRAY_RY - 2} fill="none" stroke="#1e3a5f" strokeWidth={0.5} opacity={0.6} />

                {/* Latex buildup */}
                {latexScale > 0.01 && (
                  <g>
                    <ellipse cx={COL_CX} cy={cy - latexH} rx={latexRX} ry={latexRY}
                      fill={isScanned ? foulingBg(info.foulingPct) : "url(#av3-latex)"} opacity={0.88} />
                    {latexH > 2 && (
                      <path d={`M ${COL_CX - latexRX} ${cy - latexH} A ${latexRX} ${latexRY} 0 0 0 ${COL_CX + latexRX} ${cy - latexH} L ${COL_CX + latexRX} ${cy} A ${latexRX} ${latexRY} 0 0 1 ${COL_CX - latexRX} ${cy} Z`}
                        fill={isScanned ? foulingBg(info.foulingPct) : "#d97706"} opacity={0.6} />
                    )}
                  </g>
                )}

                {/* Cleaned shimmer */}
                {info.cleaned && (
                  <ellipse cx={COL_CX} cy={cy - 3} rx={TRAY_RX - 8} ry={TRAY_RY - 4} fill="none" stroke="#22c55e" strokeWidth={1} opacity={0.5} />
                )}

                {/* Fouling % label (shown after scan) */}
                {isScanned && (
                  <g>
                    <rect x={COL_CX - 22} y={cy - latexH - 15} width={44} height={13} rx={2} fill="rgba(4,9,15,0.85)" />
                    <text x={COL_CX} y={cy - latexH - 5} textAnchor="middle" fontSize={9} fill={fc} fontWeight="bold" letterSpacing={0.5}>
                      {info.foulingPct}%
                    </text>
                  </g>
                )}

                {/* Scan sweep beam (active tray being scanned) */}
                {isScanning && isCurrent && scanProgress > 0 && (
                  <g>
                    {/* Horizontal scan line */}
                    <line x1={COL_CX - TRAY_RX + 4} y1={cy - latexH / 2} x2={COL_CX + TRAY_RX - 4} y2={cy - latexH / 2}
                      stroke="#4ade80" strokeWidth={1} opacity={0.3} strokeDasharray="4,4" />
                    {/* Moving beam indicator */}
                    <line x1={scanBeamX - 10} y1={cy - latexH - 8} x2={scanBeamX + 10} y2={cy + 4}
                      stroke="#4ade80" strokeWidth={2.5} strokeLinecap="round" opacity={0.9} />
                    <ellipse cx={scanBeamX} cy={cy - latexH / 2} rx={12} ry={6}
                      fill="url(#av3-scan-beam)" opacity={0.5} />
                    <circle cx={scanBeamX} cy={cy - latexH / 2} r={3} fill="#4ade80" opacity={0.9} />
                  </g>
                )}

                {/* Tray label */}
                <text x={COL_CX - TRAY_RX + 10} y={cy + 3} fontSize={8} fill={isCurrent ? stateColor : "#1e4976"} opacity={0.8} letterSpacing={1}>T{i + 1}</text>
              </g>
            );
          })}

          {/* Spray particles */}
          {particles.map(p => (
            <circle key={p.id} cx={p.x} cy={p.y} r={2.5} fill={p.id % 3 === 0 ? "#f59e0b" : "#00e5ff"} opacity={p.op} />
          ))}
        </g>

        {/* Caps */}
        <ellipse cx={COL_CX} cy={COL_BOT_CY} rx={COL_RX} ry={COL_RY} fill="#0a1f3d" stroke="#1e4976" strokeWidth={1.5} />
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 4} rx={COL_RX + 8} ry={COL_RY + 2} fill="none" stroke="#1e3a5f" strokeWidth={3} />
        <ellipse cx={COL_CX} cy={COL_TOP_CY} rx={COL_RX} ry={COL_RY} fill="#0f2744" stroke="#00b4d8" strokeWidth={1.5} />
        <ellipse cx={COL_CX} cy={COL_TOP_CY} rx={COL_RX - 10} ry={COL_RY - 4} fill="none" stroke="#1e4976" strokeWidth={1} opacity={0.6} />
        {/* Feed pipe */}
        <rect x={COL_CX - 10} y={0} width={20} height={COL_TOP_CY - 14} fill="#1e3a5f" />
        <rect x={COL_CX - 16} y={COL_TOP_CY - 18} width={32} height={8} rx={2} fill="#334155" />
        <rect x={COL_CX - 7} y={0} width={14} height={COL_TOP_CY - 14} fill="#0f2744" opacity={0.7} />

        {/* Arm entry hole */}
        <ellipse cx={RAIL_X - 18} cy={COL_TOP_CY} rx={16} ry={8} fill="#04090f" stroke="#1e4976" strokeWidth={1} opacity={0.9} />

        {/* Rail system */}
        <rect x={RAIL_X - 20} y={8} width={40} height={10} rx={2} fill="#1e3a5f" stroke="#334155" strokeWidth={1} />
        <rect x={RAIL_X - 4} y={14} width={8} height={COL_BOT_CY - 14} rx={2} fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <rect key={i} x={RAIL_X - 8} y={14 + t * (COL_BOT_CY - 28) - 4} width={16} height={6} rx={1} fill="#334155" stroke="#475569" strokeWidth={0.5} />
        ))}
        {/* Depth ruler */}
        <rect x={RAIL_X + 16} y={COL_TOP_CY} width={3} height={COL_BOT_CY - COL_TOP_CY} rx={1} fill="#0a1628" />
        {TRAY_CY.map((cy, i) => (
          <rect key={i} x={RAIL_X + 12} y={cy - 2} width={10} height={3}
            fill={currentTray === i ? stateColor : "#1e3a5f"}
            style={{ filter: currentTray === i ? `drop-shadow(0 0 3px ${stateColor})` : "none" }}
          />
        ))}

        {/* ── ARM ASSEMBLY ──────────────────────────────────────────────── */}
        <g>
          {/* Carriage */}
          <rect x={RAIL_X - 18} y={armY - 16} width={36} height={28} rx={3} fill="#0f2744" stroke={stateColor} strokeWidth={1.5}
            style={{ filter: `drop-shadow(0 0 4px ${stateColor}40)` }} />
          <rect x={RAIL_X - 14} y={armY - 12} width={28} height={20} rx={2} fill="#071629" />
          <circle cx={RAIL_X} cy={armY} r={6} fill="none" stroke="#00b4d8" strokeWidth={1.2} />
          <circle cx={RAIL_X} cy={armY} r={3} fill="#00b4d8" opacity={0.7} />
          {/* LED indicators */}
          <circle cx={RAIL_X - 10} cy={armY - 8} r={2}
            fill={isCleaning ? "#00e5ff" : isScanning ? "#4ade80" : "#22c55e"}
            style={{ filter: `drop-shadow(0 0 3px ${isCleaning ? "#00e5ff" : isScanning ? "#4ade80" : "#22c55e"})` }}
          />
          <circle cx={RAIL_X + 10} cy={armY - 8} r={2} fill={isMoving ? "#f59e0b" : "#334155"} />

          {/* Boom */}
          <rect x={COL_CX} y={armY - 5} width={RAIL_X - COL_CX} height={9} rx={2} fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />
          <rect x={COL_CX + 6} y={armY - 8} width={RAIL_X - COL_CX - 12} height={4} rx={1} fill="#1e3a5f" opacity={0.7} />
          {[0.3, 0.6].map((t, i) => (
            <rect key={i} x={COL_CX + t * (RAIL_X - COL_CX) - 3} y={armY - 5} width={5} height={9} rx={1} fill="#1e3a5f" opacity={0.5} />
          ))}

          {/* Elbow joint */}
          <circle cx={COL_CX} cy={armY} r={12} fill="#0f2744" stroke="#00b4d8" strokeWidth={1.8} filter="url(#av3-glow-soft)" />
          <circle cx={COL_CX} cy={armY} r={7} fill="#1e3a5f" stroke="#00b4d8" strokeWidth={1} />
          <circle cx={COL_CX} cy={armY} r={3.5} fill="#00b4d8" opacity={0.8 + glowPulse * 0.2} />

          {/* Forearm */}
          <rect x={COL_CX - 5} y={armY + 10} width={10} height={28} rx={2} fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />

          {/* Wrist */}
          <circle cx={COL_CX} cy={armY + 38} r={8} fill="#0f2744" stroke={isCleaning ? "#f59e0b" : isScanning ? "#4ade80" : "#475569"} strokeWidth={1.8}
            style={{ filter: (isCleaning || isScanning) ? `drop-shadow(0 0 4px ${isCleaning ? "#f59e0b" : "#4ade80"})` : "none" }} />
          <circle cx={COL_CX} cy={armY + 38} r={4} fill={isCleaning ? "#f59e0b" : isScanning ? "#4ade80" : "#334155"} opacity={0.8} />

          {/* End effector: scan sensor or scrubber */}
          {isScanning
            ? <ScanSensor cx={COL_CX} cy={armY + 52} active={true} />
            : <Scrubber cx={COL_CX} cy={armY + 52} spinning={isCleaning} />
          }
        </g>

        {/* State badge */}
        <rect x={COL_CX - 60} y={COL_BOT_CY + 14} width={120} height={18} rx={3} fill="#0d1f35" />
        <text x={COL_CX} y={COL_BOT_CY + 27} textAnchor="middle" fontSize={9} fill={stateColor} letterSpacing={2} fontWeight="bold">
          {state === "analyzing" ? "ANALYZING RESULTS" : state.toUpperCase()}
        </text>

        {/* Tray indicator */}
        {currentTray >= 0 && currentTray < TRAY_COUNT && (
          <g filter="url(#av3-glow)">
            <text x={RAIL_X + 28} y={TRAY_CY[currentTray] + 4} fontSize={9} fill={stateColor} letterSpacing={1}>▶ T{currentTray + 1}</text>
          </g>
        )}

        {/* Arm dashed position line */}
        <line x1={COL_CX + COL_RX} y1={armY} x2={RAIL_X - 18} y2={armY} stroke={stateColor} strokeWidth={0.5} strokeDasharray="3,3" opacity={0.3} />

        {/* Base platform */}
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 10} rx={COL_RX + 20} ry={COL_RY + 4} fill="#071629" stroke="#1e3a5f" strokeWidth={1.5} />
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 10} rx={COL_RX + 8} ry={COL_RY + 1} fill="none" stroke="#1e4976" strokeWidth={1} opacity={0.5} />

        {/* COL-A1 label */}
        <text x={COL_CX - COL_RX + 8} y={COL_TOP_CY + 14} fontSize={9} fill="#1e4976" letterSpacing={2} fontWeight="bold">COL-A1</text>
      </svg>
    </div>
  );
}
