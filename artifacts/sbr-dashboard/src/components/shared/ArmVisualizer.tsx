import { useState, useEffect, useRef } from "react";

interface ArmVisualizerProps {
  extensionPct: number;
  rotationDeg: number;
  verticalPosMm: number;
  state: string;
  latexBuildupPct?: number;
}

const COLUMN_H = 320;
const COLUMN_W = 140;
const ARM_BASE_Y = 40;
const MAX_VERTICAL_MM = 2000;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function ArmVisualizer({
  extensionPct,
  rotationDeg,
  verticalPosMm,
  state,
  latexBuildupPct = 40,
}: ArmVisualizerProps) {
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; opacity: number; vy: number }[]>([]);
  const [scanLine, setScanLine] = useState(0);
  const [glowPulse, setGlowPulse] = useState(0);
  const animFrameRef = useRef<number | null>(null);
  const lastTime = useRef(0);
  const particleId = useRef(0);

  const isCleaning = state === "cleaning";
  const isMoving = state === "moving" || state === "homing";
  const isError = state === "error";

  const SVG_W = 300;
  const SVG_H = 400;
  const colLeft = (SVG_W - COLUMN_W) / 2;
  const colRight = colLeft + COLUMN_W;
  const colTop = 20;
  const colBottom = colTop + COLUMN_H;

  const vertT = verticalPosMm / MAX_VERTICAL_MM;
  const armY = lerp(colBottom - 20, colTop + 30, vertT);
  const armExtPx = (extensionPct / 100) * (COLUMN_W / 2 - 10);

  const rotRad = (rotationDeg * Math.PI) / 180;
  const armTipX = (SVG_W / 2) + Math.cos(rotRad) * armExtPx;
  const armTipY = armY + Math.sin(rotRad) * armExtPx * 0.3;

  const latexH = (latexBuildupPct / 100) * COLUMN_H * 0.6;

  const stateColor = isError
    ? "#ef4444"
    : isCleaning
    ? "#00b4d8"
    : isMoving
    ? "#f59e0b"
    : "#22c55e";

  useEffect(() => {
    let frame = 0;
    let scanDir = 1;
    let scanY = 0;
    let glow = 0;
    let glowDir = 1;

    const animate = (time: number) => {
      const dt = Math.min((time - lastTime.current) / 1000, 0.05);
      lastTime.current = time;

      scanY += scanDir * 80 * dt;
      if (scanY >= COLUMN_H) { scanY = COLUMN_H; scanDir = -1; }
      if (scanY <= 0) { scanY = 0; scanDir = 1; }
      setScanLine(scanY);

      glow += glowDir * 2 * dt;
      if (glow >= 1) { glow = 1; glowDir = -1; }
      if (glow <= 0) { glow = 0; glowDir = 1; }
      setGlowPulse(glow);

      if (isCleaning) {
        setParticles(prev => {
          const next = prev
            .map(p => ({ ...p, y: p.y + p.vy * dt * 60, opacity: p.opacity - 0.015 }))
            .filter(p => p.opacity > 0 && p.y < colBottom);
          if (next.length < 20 && Math.random() < 0.4) {
            const spread = armExtPx * 0.8;
            next.push({
              id: particleId.current++,
              x: armTipX + (Math.random() - 0.5) * spread,
              y: armTipY,
              opacity: 0.8 + Math.random() * 0.2,
              vy: -(1 + Math.random() * 2),
            });
          }
          return next;
        });
      } else {
        setParticles([]);
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isCleaning, armTipX, armTipY, armExtPx, colBottom]);

  const latexGradientId = `latex-gradient`;
  const glowId = `arm-glow`;

  return (
    <div className="relative w-full flex flex-col items-center select-none">
      <svg
        width="100%"
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        style={{ maxWidth: 320, height: "auto" }}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={latexGradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#78350f" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#92400e" stopOpacity="0.7" />
          </linearGradient>
          <filter id={glowId}>
            <feGaussianBlur stdDeviation={isCleaning ? 3 + glowPulse * 2 : 2} result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <radialGradient id="column-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0f1e35" />
            <stop offset="100%" stopColor="#0a1220" />
          </radialGradient>
          <clipPath id="column-clip">
            <rect x={colLeft + 1} y={colTop + 1} width={COLUMN_W - 2} height={COLUMN_H - 2} />
          </clipPath>
        </defs>

        {/* Grid lines background */}
        {Array.from({ length: 8 }).map((_, i) => (
          <line
            key={`hgrid-${i}`}
            x1={colLeft}
            y1={colTop + (i * COLUMN_H) / 8}
            x2={colRight}
            y2={colTop + (i * COLUMN_H) / 8}
            stroke="#1e3a5f"
            strokeWidth="0.5"
            strokeDasharray="4 4"
            opacity="0.4"
          />
        ))}

        {/* Column outer shell */}
        <rect
          x={colLeft}
          y={colTop}
          width={COLUMN_W}
          height={COLUMN_H}
          rx={4}
          fill="url(#column-bg)"
          stroke="#1e4976"
          strokeWidth="2"
        />

        {/* Column inner walls (shaded sides) */}
        <rect x={colLeft} y={colTop} width={12} height={COLUMN_H} rx={2} fill="#0d2440" opacity="0.8" />
        <rect x={colRight - 12} y={colTop} width={12} height={COLUMN_H} rx={2} fill="#0d2440" opacity="0.8" />

        {/* Latex buildup layer */}
        <g clipPath="url(#column-clip)">
          <rect
            x={colLeft + 10}
            y={colBottom - latexH}
            width={COLUMN_W - 20}
            height={latexH}
            fill={`url(#${latexGradientId})`}
            rx={2}
          />
          {/* Latex texture lines */}
          {Array.from({ length: 5 }).map((_, i) => (
            <line
              key={`latex-line-${i}`}
              x1={colLeft + 10}
              y1={colBottom - latexH + (i * latexH) / 5}
              x2={colRight - 10}
              y2={colBottom - latexH + (i * latexH) / 5}
              stroke="#a16207"
              strokeWidth="0.5"
              opacity="0.3"
            />
          ))}

          {/* Cleaning particles */}
          {particles.map(p => (
            <circle
              key={p.id}
              cx={p.x}
              cy={p.y}
              r={2 + Math.random()}
              fill="#00b4d8"
              opacity={p.opacity}
            />
          ))}

          {/* Scan line */}
          {(isCleaning || isMoving) && (
            <line
              x1={colLeft + 1}
              y1={colTop + scanLine}
              x2={colRight - 1}
              y2={colTop + scanLine}
              stroke="#00b4d8"
              strokeWidth="1"
              opacity={0.25 + glowPulse * 0.25}
            />
          )}
        </g>

        {/* Column top cap */}
        <rect x={colLeft - 8} y={colTop - 8} width={COLUMN_W + 16} height={10} rx={3} fill="#1e4976" />
        {/* Column bottom cap */}
        <rect x={colLeft - 8} y={colBottom - 2} width={COLUMN_W + 16} height={10} rx={3} fill="#1e4976" />

        {/* Feed pipes on top */}
        <rect x={SVG_W / 2 - 6} y={0} width={12} height={colTop - 6} fill="#1e4976" />
        <rect x={SVG_W / 2 - 3} y={0} width={6} height={colTop - 6} fill="#152d4a" />

        {/* Column bracket markings */}
        {[0.25, 0.5, 0.75].map((t, i) => (
          <g key={`tick-${i}`}>
            <line x1={colLeft - 12} y1={colTop + t * COLUMN_H} x2={colLeft - 4} y2={colTop + t * COLUMN_H} stroke="#1e4976" strokeWidth="1" />
            <text x={colLeft - 15} y={colTop + t * COLUMN_H + 4} textAnchor="end" fontSize="7" fill="#1e4976" fontFamily="monospace">
              {Math.round((1 - t) * MAX_VERTICAL_MM)}
            </text>
          </g>
        ))}

        {/* Arm vertical guide rail */}
        <line
          x1={SVG_W / 2}
          y1={colTop + 10}
          x2={SVG_W / 2}
          y2={colBottom - 10}
          stroke="#0e2a45"
          strokeWidth="2"
          strokeDasharray="3 6"
        />

        {/* Arm body (pivot to tip) */}
        <line
          x1={SVG_W / 2}
          y1={armY}
          x2={armTipX}
          y2={armTipY}
          stroke={stateColor}
          strokeWidth={isCleaning ? 3 + glowPulse * 1.5 : 2.5}
          strokeLinecap="round"
          filter={isCleaning ? `url(#${glowId})` : undefined}
          opacity={0.9 + glowPulse * 0.1}
        />

        {/* Mirrored arm (it extends both sides based on rotation) */}
        <line
          x1={SVG_W / 2}
          y1={armY}
          x2={SVG_W - armTipX}
          y2={armY - (armTipY - armY)}
          stroke={stateColor}
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.3}
          strokeDasharray="3 3"
        />

        {/* Arm pivot hub */}
        <circle cx={SVG_W / 2} cy={armY} r={7} fill="#0a1628" stroke={stateColor} strokeWidth={2} />
        <circle cx={SVG_W / 2} cy={armY} r={3} fill={stateColor} opacity={0.8 + glowPulse * 0.2} />

        {/* Arm tip scrubber head */}
        <circle
          cx={armTipX}
          cy={armTipY}
          r={isCleaning ? 7 + glowPulse * 2 : 6}
          fill="#0a1628"
          stroke={stateColor}
          strokeWidth={2}
          filter={isCleaning ? `url(#${glowId})` : undefined}
        />
        {/* Scrubber bristles */}
        {Array.from({ length: 6 }).map((_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <line
              key={`bristle-${i}`}
              x1={armTipX + Math.cos(a) * 5}
              y1={armTipY + Math.sin(a) * 5}
              x2={armTipX + Math.cos(a) * (isCleaning ? 10 + glowPulse * 3 : 9)}
              y2={armTipY + Math.sin(a) * (isCleaning ? 10 + glowPulse * 3 : 9)}
              stroke={stateColor}
              strokeWidth={1.5}
              strokeLinecap="round"
              opacity={0.7 + glowPulse * 0.3}
            />
          );
        })}

        {/* Vertical position indicator on right side */}
        <rect x={colRight + 4} y={colTop} width={6} height={COLUMN_H} rx={2} fill="#0d1f35" />
        <rect
          x={colRight + 4}
          y={armY - 4}
          width={6}
          height={8}
          rx={2}
          fill={stateColor}
          opacity={0.8 + glowPulse * 0.2}
        />
        <line x1={colRight + 4} y1={armY} x2={colRight + 1} y2={armY} stroke={stateColor} strokeWidth={1} />

        {/* State label */}
        <rect x={colLeft} y={colTop + COLUMN_H + 14} width={COLUMN_W} height={18} rx={3} fill="#0d1f35" />
        <text
          x={SVG_W / 2}
          y={colTop + COLUMN_H + 27}
          textAnchor="middle"
          fontSize="10"
          fill={stateColor}
          fontFamily="monospace"
          fontWeight="bold"
          letterSpacing="2"
        >
          {state.toUpperCase()}
        </text>

        {/* Rotation arc indicator */}
        <g transform={`translate(${SVG_W / 2}, ${armY})`}>
          <path
            d={`M ${Math.cos(-Math.PI / 2) * 18} ${Math.sin(-Math.PI / 2) * 18} A 18 18 0 0 1 ${Math.cos(rotRad - Math.PI / 2) * 18} ${Math.sin(rotRad - Math.PI / 2) * 18}`}
            fill="none"
            stroke={stateColor}
            strokeWidth="1.5"
            opacity="0.4"
            strokeDasharray="2 2"
          />
        </g>

        {/* Column label */}
        <text x={colLeft + 4} y={colTop + 14} fontSize="8" fill="#1e4976" fontFamily="monospace" fontWeight="bold">
          COL-A1
        </text>
      </svg>

      {/* Live telemetry strip below */}
      <div className="w-full mt-2 grid grid-cols-3 gap-1 text-center font-mono text-[10px]" style={{ maxWidth: 320 }}>
        <div className="bg-secondary/40 rounded px-2 py-1">
          <div className="text-muted-foreground uppercase tracking-widest" style={{ fontSize: 8 }}>Extension</div>
          <div className="font-bold" style={{ color: stateColor }}>{extensionPct.toFixed(1)}%</div>
        </div>
        <div className="bg-secondary/40 rounded px-2 py-1">
          <div className="text-muted-foreground uppercase tracking-widest" style={{ fontSize: 8 }}>Rotation</div>
          <div className="font-bold" style={{ color: stateColor }}>{rotationDeg.toFixed(1)}°</div>
        </div>
        <div className="bg-secondary/40 rounded px-2 py-1">
          <div className="text-muted-foreground uppercase tracking-widest" style={{ fontSize: 8 }}>Height</div>
          <div className="font-bold" style={{ color: stateColor }}>{verticalPosMm.toFixed(0)} mm</div>
        </div>
      </div>
    </div>
  );
}
