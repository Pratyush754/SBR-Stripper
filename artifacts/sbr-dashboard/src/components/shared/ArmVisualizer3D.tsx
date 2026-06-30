import { useRef, useEffect, useState, useCallback } from "react";

// ── Layout constants ───────────────────────────────────────────────────────────
const W = 460;
const H = 510;
// Column (isometric cylinder)
const COL_CX = 220;
const COL_TOP_CY = 72;
const COL_BOT_CY = 444;
const COL_RX = 138;
const COL_RY = 34;
// 6 tray screen-Y positions (top → bottom inside column)
const TRAY_CY = [112, 172, 232, 292, 352, 412];
const TRAY_RX = 126;
const TRAY_RY = 31;
const TRAY_COUNT = TRAY_CY.length;
// Arm rail X position (right of column)
const RAIL_X = 374;
const ARM_HOME_Y = 54;   // arm carriage Y when idle (above column)

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// ── Scrubber spinner ───────────────────────────────────────────────────────────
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
      x1: cx + Math.cos(rad) * 7,
      y1: cy + Math.sin(rad) * 5,
      x2: cx + Math.cos(rad) * 18,
      y2: cy + Math.sin(rad) * 11,
    };
  });

  return (
    <g>
      {/* Glow ring when spinning */}
      {spinning && (
        <ellipse cx={cx} cy={cy} rx={22} ry={14}
          fill="none" stroke="#00e5ff" strokeWidth={8} opacity={0.12} />
      )}
      {/* Rotating nozzles */}
      {nozzles.map((n, i) => (
        <g key={i}>
          <line x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2}
            stroke={spinning ? "#f59e0b" : "#475569"} strokeWidth={3} strokeLinecap="round" />
          <circle cx={n.x2} cy={n.y2} r={2.5}
            fill={spinning ? "#fbbf24" : "#334155"} />
        </g>
      ))}
      {/* Main body */}
      <ellipse cx={cx} cy={cy} rx={12} ry={8}
        fill="#0f2744" stroke={spinning ? "#f59e0b" : "#334155"} strokeWidth={2} />
      {/* Center hub */}
      <circle cx={cx} cy={cy} r={4}
        fill={spinning ? "#f59e0b" : "#475569"} />
      <circle cx={cx} cy={cy} r={2} fill="#04090f" />
    </g>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export interface ArmVisualizer3DProps {
  state: string;
  currentTray: number;
  cleanedTrays: boolean[];
  cleanProgress: number;
}

export function ArmVisualizer3D({ state, currentTray, cleanedTrays, cleanProgress }: ArmVisualizer3DProps) {
  // Animated arm carriage Y position
  const armYRef = useRef<number>(ARM_HOME_Y);
  const [armY, setArmY] = useState(ARM_HOME_Y);
  const [glowPulse, setGlowPulse] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);
  const glowDir = useRef(1);

  const targetArmY = currentTray >= 0 && currentTray < TRAY_COUNT
    ? TRAY_CY[currentTray] - 24
    : ARM_HOME_Y;

  const isCleaning = state === "cleaning";
  const isMoving = state === "moving" || state === "homing";

  const stateColor = state === "error" ? "#ef4444"
    : isCleaning ? "#00e5ff"
    : isMoving ? "#f59e0b"
    : "#22c55e";

  const animate = useCallback((t: number) => {
    const dt = Math.min((t - lastRef.current) / 1000, 0.05);
    lastRef.current = t;
    const speed = isMoving ? 3.5 : 2.0;
    armYRef.current = lerp(armYRef.current, targetArmY, dt * speed);
    setArmY(Math.round(armYRef.current * 10) / 10);

    // Glow pulse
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

  // ── Spray particles ─────────────────────────────────────────────────────────
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; vx: number; vy: number; op: number }[]>([]);
  const pidRef = useRef(0);
  const particleRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isCleaning || currentTray < 0) {
      setParticles([]);
      return;
    }
    const scrubX = COL_CX;
    const scrubY = armY + 26;

    const tick = () => {
      setParticles(prev => {
        const next = prev
          .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, op: p.op - 0.03 }))
          .filter(p => p.op > 0.05);
        if (next.length < 18) {
          const a = Math.random() * Math.PI * 2;
          const speed = 0.6 + Math.random() * 1.2;
          next.push({
            id: pidRef.current++,
            x: scrubX + (Math.random() - 0.5) * 24,
            y: scrubY,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed * 0.55 - 0.4,
            op: 0.8 + Math.random() * 0.2,
          });
        }
        return next;
      });
      particleRafRef.current = requestAnimationFrame(tick);
    };
    particleRafRef.current = requestAnimationFrame(tick);
    return () => { if (particleRafRef.current) cancelAnimationFrame(particleRafRef.current); };
  }, [isCleaning, currentTray, armY]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const colBodyPath = `
    M ${COL_CX - COL_RX} ${COL_TOP_CY}
    L ${COL_CX - COL_RX} ${COL_BOT_CY}
    A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX + COL_RX} ${COL_BOT_CY}
    L ${COL_CX + COL_RX} ${COL_TOP_CY}
    A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX - COL_RX} ${COL_TOP_CY}
  `;

  const rightBodyPath = `
    M ${COL_CX} ${COL_TOP_CY}
    A ${COL_RX} ${COL_RY} 0 0 1 ${COL_CX + COL_RX} ${COL_TOP_CY}
    L ${COL_CX + COL_RX} ${COL_BOT_CY}
    A ${COL_RX} ${COL_RY} 0 0 0 ${COL_CX} ${COL_BOT_CY}
    Z
  `;

  return (
    <div className="w-full h-full flex items-center justify-center" style={{ minHeight: 420, background: "transparent" }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full"
        style={{ maxHeight: "100%", overflow: "visible" }}
        fontFamily="'JetBrains Mono','Courier New',monospace"
      >
        <defs>
          {/* Column body gradient */}
          <linearGradient id="av3-col-body" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0a1f3d" />
            <stop offset="40%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#0f2744" />
          </linearGradient>
          {/* Right face (darker for 3D depth) */}
          <linearGradient id="av3-col-right" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0a1f3d" />
            <stop offset="100%" stopColor="#071629" />
          </linearGradient>
          {/* Interior */}
          <linearGradient id="av3-interior" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020608" />
            <stop offset="100%" stopColor="#04090f" />
          </linearGradient>
          {/* Latex gradient */}
          <linearGradient id="av3-latex" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0.85" />
          </linearGradient>
          {/* Arm gradient */}
          <linearGradient id="av3-arm" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e3a5f" />
          </linearGradient>
          {/* Glow filter */}
          <filter id="av3-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="av3-glow-soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          {/* Clip column interior */}
          <clipPath id="av3-col-clip">
            <path d={`
              M ${COL_CX - COL_RX + 4} ${COL_TOP_CY}
              A ${COL_RX - 4} ${COL_RY - 1} 0 0 1 ${COL_CX + COL_RX - 4} ${COL_TOP_CY}
              L ${COL_CX + COL_RX - 4} ${COL_BOT_CY}
              A ${COL_RX - 4} ${COL_RY - 1} 0 0 1 ${COL_CX - COL_RX + 4} ${COL_BOT_CY}
              Z
            `} />
          </clipPath>
        </defs>

        {/* ── COLUMN STRUCTURE ─────────────────────────────────────────── */}
        {/* Shadow behind column */}
        <ellipse cx={COL_CX + 6} cy={COL_BOT_CY + 8} rx={COL_RX} ry={COL_RY}
          fill="rgba(0,0,0,0.5)" />

        {/* Column body (front left face) */}
        <path d={colBodyPath} fill="url(#av3-col-body)" stroke="#1e4976" strokeWidth={1.5} />

        {/* Column right side face (dark — depth illusion) */}
        <path d={rightBodyPath} fill="url(#av3-col-right)" stroke="#0f2744" strokeWidth={1} />

        {/* Column interior fill */}
        <rect x={COL_CX - COL_RX + 4} y={COL_TOP_CY} width={(COL_RX - 4) * 2} height={COL_BOT_CY - COL_TOP_CY}
          fill="url(#av3-interior)" clipPath="url(#av3-col-clip)" />

        {/* Column wall bolts / rivets - left */}
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <circle key={`bl-${i}`} cx={COL_CX - COL_RX + 6} cy={COL_TOP_CY + t * (COL_BOT_CY - COL_TOP_CY)}
            r={3} fill="#0f2744" stroke="#1e4976" strokeWidth={1} />
        ))}
        {/* Right bolts */}
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <circle key={`br-${i}`} cx={COL_CX + COL_RX - 6} cy={COL_TOP_CY + t * (COL_BOT_CY - COL_TOP_CY)}
            r={3} fill="#071629" stroke="#0f2744" strokeWidth={1} />
        ))}

        {/* ── TRAYS (inside column, bottom-up for depth order) ─────────── */}
        <g clipPath="url(#av3-col-clip)">
          {TRAY_CY.slice().reverse().map((cy, ri) => {
            const i = TRAY_COUNT - 1 - ri;
            const isCurrent = currentTray === i;
            const isCleaned = cleanedTrays[i] ?? false;
            const latexScale = isCleaned ? 0 : isCurrent ? 1 - cleanProgress : 1;
            const latexH = latexScale * 16;
            const latexRX = latexScale * (TRAY_RX - 12);
            const latexRY = latexScale * (TRAY_RY - 6);

            return (
              <g key={i}>
                {/* Tray structural plate */}
                <ellipse cx={COL_CX} cy={cy} rx={TRAY_RX} ry={TRAY_RY}
                  fill="#0d1f35" stroke={isCurrent ? stateColor : "#1e3a5f"} strokeWidth={isCurrent ? 1.5 : 1} />
                {/* Tray rim highlight */}
                <ellipse cx={COL_CX} cy={cy - 2} rx={TRAY_RX - 4} ry={TRAY_RY - 2}
                  fill="none" stroke="#1e3a5f" strokeWidth={0.5} opacity={0.6} />

                {/* Latex buildup */}
                {latexScale > 0.01 && (
                  <g>
                    {/* Latex body (top face of latex disc) */}
                    <ellipse cx={COL_CX} cy={cy - latexH} rx={latexRX} ry={latexRY}
                      fill="url(#av3-latex)" opacity={0.92}
                      style={{ transition: 'all 0.08s ease-out' }}
                    />
                    {/* Latex side ring (depth) */}
                    {latexH > 2 && (
                      <path d={`
                        M ${COL_CX - latexRX} ${cy - latexH}
                        A ${latexRX} ${latexRY} 0 0 0 ${COL_CX + latexRX} ${cy - latexH}
                        L ${COL_CX + latexRX} ${cy}
                        A ${latexRX} ${latexRY} 0 0 1 ${COL_CX - latexRX} ${cy}
                        Z
                      `} fill="#d97706" opacity={0.7} />
                    )}
                  </g>
                )}

                {/* "Cleaned" shimmer for done trays */}
                {isCleaned && (
                  <ellipse cx={COL_CX} cy={cy - 3} rx={TRAY_RX - 8} ry={TRAY_RY - 4}
                    fill="none" stroke="#22c55e" strokeWidth={1} opacity={0.4} />
                )}

                {/* Tray label */}
                <text x={COL_CX - TRAY_RX + 10} y={cy + 3} fontSize={8}
                  fill={isCurrent ? stateColor : "#1e4976"} opacity={0.8} letterSpacing={1}>
                  T{i + 1}
                </text>
              </g>
            );
          })}

          {/* Spray particles */}
          {particles.map(p => (
            <circle key={p.id} cx={p.x} cy={p.y} r={2.5}
              fill={p.id % 3 === 0 ? "#f59e0b" : "#00e5ff"} opacity={p.op} />
          ))}
        </g>

        {/* Column bottom cap */}
        <ellipse cx={COL_CX} cy={COL_BOT_CY} rx={COL_RX} ry={COL_RY}
          fill="#0a1f3d" stroke="#1e4976" strokeWidth={1.5} />
        {/* Bottom flange */}
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 4} rx={COL_RX + 8} ry={COL_RY + 2}
          fill="none" stroke="#1e3a5f" strokeWidth={3} />

        {/* Column top cap */}
        <ellipse cx={COL_CX} cy={COL_TOP_CY} rx={COL_RX} ry={COL_RY}
          fill="#0f2744" stroke="#00b4d8" strokeWidth={1.5} />
        {/* Top cap detail ring */}
        <ellipse cx={COL_CX} cy={COL_TOP_CY} rx={COL_RX - 10} ry={COL_RY - 4}
          fill="none" stroke="#1e4976" strokeWidth={1} opacity={0.6} />
        {/* Feed pipe */}
        <rect x={COL_CX - 10} y={0} width={20} height={COL_TOP_CY - 14} fill="#1e3a5f" />
        <rect x={COL_CX - 16} y={COL_TOP_CY - 18} width={32} height={8} rx={2} fill="#334155" />
        <rect x={COL_CX - 7} y={0} width={14} height={COL_TOP_CY - 14} fill="#0f2744" opacity={0.7} />

        {/* ── TOP CAP HOLE (arm enters here) ─────────────────────────── */}
        <ellipse cx={RAIL_X - 18} cy={COL_TOP_CY} rx={16} ry={8}
          fill="#04090f" stroke="#1e4976" strokeWidth={1} opacity={0.9} />

        {/* ── RAIL SYSTEM (right of column) ───────────────────────────── */}
        {/* Mounting bracket top */}
        <rect x={RAIL_X - 20} y={8} width={40} height={10} rx={2} fill="#1e3a5f" stroke="#334155" strokeWidth={1} />
        {/* Rail beam */}
        <rect x={RAIL_X - 4} y={14} width={8} height={COL_BOT_CY - 14} rx={2}
          fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />
        {/* Rail guide rings */}
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <rect key={i} x={RAIL_X - 8} y={14 + t * (COL_BOT_CY - 28) - 4} width={16} height={6} rx={1}
            fill="#334155" stroke="#475569" strokeWidth={0.5} />
        ))}
        {/* Depth ruler bar */}
        <rect x={RAIL_X + 16} y={COL_TOP_CY} width={3} height={COL_BOT_CY - COL_TOP_CY} rx={1}
          fill="#0a1628" />
        {TRAY_CY.map((cy, i) => (
          <rect key={i} x={RAIL_X + 12} y={cy - 2} width={10} height={3}
            fill={currentTray === i ? stateColor : "#1e3a5f"}
            style={{ filter: currentTray === i ? `drop-shadow(0 0 3px ${stateColor})` : "none" }}
          />
        ))}

        {/* ── ROBOTIC ARM ASSEMBLY ─────────────────────────────────────── */}
        <g>
          {/* Carriage block (slides on rail) */}
          <rect x={RAIL_X - 18} y={armY - 16} width={36} height={28} rx={3}
            fill="#0f2744" stroke={stateColor} strokeWidth={1.5}
            style={{ filter: `drop-shadow(0 0 4px ${stateColor}40)` }}
          />
          {/* Carriage face detail */}
          <rect x={RAIL_X - 14} y={armY - 12} width={28} height={20} rx={2} fill="#071629" />
          {/* Carriage center circle */}
          <circle cx={RAIL_X} cy={armY} r={6} fill="none" stroke="#00b4d8" strokeWidth={1.2} />
          <circle cx={RAIL_X} cy={armY} r={3} fill="#00b4d8" opacity={0.7} />
          {/* Carriage LEDs */}
          <circle cx={RAIL_X - 10} cy={armY - 8} r={2}
            fill={isCleaning ? "#00e5ff" : "#22c55e"}
            style={{ filter: `drop-shadow(0 0 3px ${isCleaning ? "#00e5ff" : "#22c55e"})` }}
          />
          <circle cx={RAIL_X + 10} cy={armY - 8} r={2}
            fill={isMoving ? "#f59e0b" : "#334155"} />

          {/* Horizontal boom (carriage → elbow at column center) */}
          <rect x={COL_CX} y={armY - 5} width={RAIL_X - COL_CX} height={9} rx={2}
            fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />
          {/* Cable channel on top of boom */}
          <rect x={COL_CX + 6} y={armY - 8} width={RAIL_X - COL_CX - 12} height={4} rx={1}
            fill="#1e3a5f" opacity={0.7} />
          {/* Boom stripes */}
          {[0.3, 0.6].map((t, i) => (
            <rect key={i} x={COL_CX + t * (RAIL_X - COL_CX) - 3} y={armY - 5} width={5} height={9} rx={1}
              fill="#1e3a5f" opacity={0.5} />
          ))}

          {/* Elbow joint sphere */}
          <circle cx={COL_CX} cy={armY} r={12}
            fill="#0f2744" stroke="#00b4d8" strokeWidth={1.8}
            filter="url(#av3-glow-soft)"
          />
          <circle cx={COL_CX} cy={armY} r={7}
            fill="#1e3a5f" stroke="#00b4d8" strokeWidth={1} />
          <circle cx={COL_CX} cy={armY} r={3.5}
            fill="#00b4d8" opacity={0.8 + glowPulse * 0.2} />

          {/* Forearm (elbow → wrist) */}
          <rect x={COL_CX - 5} y={armY + 10} width={10} height={28} rx={2}
            fill="url(#av3-arm)" stroke="#334155" strokeWidth={0.5} />

          {/* Wrist joint */}
          <circle cx={COL_CX} cy={armY + 38} r={8}
            fill="#0f2744" stroke={isCleaning ? "#f59e0b" : "#475569"} strokeWidth={1.8}
            style={{ filter: isCleaning ? `drop-shadow(0 0 4px #f59e0b)` : "none" }}
          />
          <circle cx={COL_CX} cy={armY + 38} r={4}
            fill={isCleaning ? "#f59e0b" : "#334155"} opacity={0.8} />

          {/* Scrubber head */}
          <Scrubber cx={COL_CX} cy={armY + 52} spinning={isCleaning} />
        </g>

        {/* ── STATE LABELS ──────────────────────────────────────────────── */}
        {/* Column label */}
        <text x={COL_CX - COL_RX + 8} y={COL_TOP_CY + 14} fontSize={9}
          fill="#1e4976" letterSpacing={2} fontWeight="bold">COL-A1</text>

        {/* State badge (below column) */}
        <rect x={COL_CX - 52} y={COL_BOT_CY + 16} width={104} height={18} rx={3} fill="#0d1f35" />
        <text x={COL_CX} y={COL_BOT_CY + 29} textAnchor="middle" fontSize={9}
          fill={stateColor} letterSpacing={2} fontWeight="bold">
          {state.toUpperCase()}
        </text>

        {/* Tray count indicator */}
        {currentTray >= 0 && currentTray < TRAY_COUNT && (
          <g filter="url(#av3-glow)">
            <text x={RAIL_X + 28} y={TRAY_CY[currentTray] + 4} fontSize={9}
              fill={stateColor} letterSpacing={1}>▶ T{currentTray + 1}</text>
          </g>
        )}

        {/* Arm position indicator line */}
        <line x1={COL_CX + COL_RX} y1={armY} x2={RAIL_X - 18} y2={armY}
          stroke={stateColor} strokeWidth={0.5} strokeDasharray="3,3" opacity={0.3} />

        {/* Base platform */}
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 10} rx={COL_RX + 20} ry={COL_RY + 4}
          fill="#071629" stroke="#1e3a5f" strokeWidth={1.5} />
        <ellipse cx={COL_CX} cy={COL_BOT_CY + 10} rx={COL_RX + 8} ry={COL_RY + 1}
          fill="none" stroke="#1e4976" strokeWidth={1} opacity={0.5} />
      </svg>
    </div>
  );
}
