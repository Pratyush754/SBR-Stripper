import { useGetArmStatus, getGetArmStatusQueryKey, useSendArmCommand, useGetSensorReadings, getGetSensorReadingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArmVisualizer3D, TrayInfo } from "@/components/shared/ArmVisualizer3D";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw, Square, Zap, Play, ChevronDown, ScanLine, Beaker } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const DEMO_JOBS = [
  "COL-A1 // Full Latex Strip (6 Trays)",
  "COL-B2 // Partial Clean (Trays 3-6)",
  "COL-C3 // Emergency Descale",
  "COL-A1 // Maintenance Cycle",
];

const TRAY_COUNT = 6;
const SCAN_MOVE_MS = 500;
const SCAN_DURATION_MS = 1200;
const ANALYZE_MS = 1200;
const CLEAN_MOVE_MS = 500;
const CLEAN_DURATION_MS = 1800;
const CLEAN_THRESHOLD = 50; // fouling % above which tray must be cleaned

// Realistic SBR plant fouling values (vary per run)
function generateFoulingPct(): number[] {
  const base = [82, 45, 91, 28, 67, 73];
  return base.map(b => Math.max(5, Math.min(99, b + Math.round((Math.random() - 0.5) * 16))));
}

type DemoPhase = "idle" | "scanning" | "analyzing" | "cleaning" | "complete";

interface DemoState {
  running: boolean;
  phase: DemoPhase;
  label: string;
  progressPct: number;
  currentTray: number;
  trayData: TrayInfo[];
  cleanProgress: number;
  scanProgress: number;
  armState: string;
  cleaningStartMs: number;
  scanningStartMs: number;
}

const IDLE_STATE: DemoState = {
  running: false,
  phase: "idle",
  label: "NO ACTIVE MISSION",
  progressPct: 0,
  currentTray: -1,
  trayData: Array(TRAY_COUNT).fill({ foulingPct: null, willClean: false, cleaned: false }),
  cleanProgress: 0,
  scanProgress: 0,
  armState: "idle",
  cleaningStartMs: 0,
  scanningStartMs: 0,
};

function FoulingBar({ pct }: { pct: number }) {
  const color = pct >= 70 ? "#ef4444" : pct >= 50 ? "#f59e0b" : "#22c55e";
  const label = pct >= 70 ? "HIGH" : pct >= 50 ? "MED" : "LOW";
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 4px ${color}` }} />
      </div>
      <span className="text-[9px] font-bold w-7 text-right" style={{ color }}>{label}</span>
    </div>
  );
}

export default function Controls() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: armStatus } = useGetArmStatus({ query: { refetchInterval: 2000, queryKey: getGetArmStatusQueryKey() } });
  const { data: _sensorData } = useGetSensorReadings({ query: { refetchInterval: 5000, queryKey: getGetSensorReadingsQueryKey() } });
  const sendCommand = useSendArmCommand();

  const [demo, setDemo] = useState<DemoState>(IDLE_STATE);
  const [selectedJob, setSelectedJob] = useState("");
  const [jobOpen, setJobOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleCommand = (command: string, value?: number) => {
    if (demo.running) return;
    sendCommand.mutate(
      { data: { command, value } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetArmStatusQueryKey() });
          toast({ title: "Command Sent", description: `Executed: ${command.toUpperCase()}` });
        },
        onError: () => {
          toast({ title: "Command Failed", description: "Failed to communicate with arm controller.", variant: "destructive" });
        },
      }
    );
  };

  const clearAll = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (progressInterval.current) { clearInterval(progressInterval.current); progressInterval.current = null; }
  };

  const stopDemo = () => { clearAll(); setDemo(IDLE_STATE); };

  // Smooth progress ticker (scan or clean)
  useEffect(() => {
    const isActive = demo.armState === "scanning" || demo.armState === "cleaning";
    if (!isActive) {
      if (progressInterval.current) { clearInterval(progressInterval.current); progressInterval.current = null; }
      return;
    }
    if (progressInterval.current) return;

    progressInterval.current = setInterval(() => {
      setDemo(prev => {
        if (prev.armState === "scanning" && prev.scanningStartMs > 0) {
          return { ...prev, scanProgress: Math.min((Date.now() - prev.scanningStartMs) / SCAN_DURATION_MS, 1) };
        }
        if (prev.armState === "cleaning" && prev.cleaningStartMs > 0) {
          return { ...prev, cleanProgress: Math.min((Date.now() - prev.cleaningStartMs) / CLEAN_DURATION_MS, 1) };
        }
        return prev;
      });
    }, 40);

    return () => { if (progressInterval.current) { clearInterval(progressInterval.current); progressInterval.current = null; } };
  }, [demo.armState, demo.scanningStartMs, demo.cleaningStartMs]);

  const launchDemo = () => {
    if (demo.running) { stopDemo(); return; }
    clearAll();

    const foulingValues = generateFoulingPct();
    const push = (delay: number, fn: () => void) => { timers.current.push(setTimeout(fn, delay)); };

    // ── Phase 1: SCAN ──────────────────────────────────────────────────────
    // Homing
    setDemo({
      ...IDLE_STATE,
      running: true,
      phase: "scanning",
      label: "HOMING ARM...",
      progressPct: 1,
      armState: "homing",
    });

    let t = SCAN_MOVE_MS; // start after initial home

    for (let i = 0; i < TRAY_COUNT; i++) {
      const scanT = t;
      const overallAtMove = ((scanT) / totalDuration()) * 45;

      // Move to tray i
      push(scanT, () => {
        setDemo(prev => ({
          ...prev,
          currentTray: i,
          armState: "moving",
          label: `SCANNING TRAY ${i + 1} / ${TRAY_COUNT} — APPROACHING...`,
          progressPct: Math.round(overallAtMove),
          scanProgress: 0,
          scanningStartMs: 0,
        }));
      });

      // Start scanning tray i
      push(scanT + SCAN_MOVE_MS, () => {
        const now = Date.now();
        setDemo(prev => ({
          ...prev,
          armState: "scanning",
          label: `SCANNING TRAY ${i + 1} / ${TRAY_COUNT} — READING FOULING...`,
          progressPct: Math.round(overallAtMove + 3),
          scanProgress: 0,
          scanningStartMs: now,
        }));
      });

      // Scan complete — record fouling
      push(scanT + SCAN_MOVE_MS + SCAN_DURATION_MS, () => {
        const pct = foulingValues[i];
        setDemo(prev => {
          const newTrayData = prev.trayData.map((td, idx) =>
            idx === i ? { ...td, foulingPct: pct, willClean: pct >= CLEAN_THRESHOLD } : td
          );
          return {
            ...prev,
            trayData: newTrayData,
            scanProgress: 1,
            armState: "moving",
            label: `TRAY ${i + 1} SCANNED — FOULING: ${pct}%`,
            progressPct: Math.round(overallAtMove + 5),
          };
        });
      });

      t += SCAN_MOVE_MS + SCAN_DURATION_MS;
    }

    // ── Phase 2: ANALYZE ────────────────────────────────────────────────────
    push(t, () => {
      setDemo(prev => ({
        ...prev,
        currentTray: -1,
        armState: "analyzing",
        phase: "analyzing",
        label: "ANALYZING SCAN RESULTS...",
        progressPct: 48,
      }));
    });

    push(t + ANALYZE_MS, () => {
      setDemo(prev => {
        const fouledTrays = prev.trayData.filter(td => td.willClean).length;
        return {
          ...prev,
          phase: "cleaning",
          label: `ANALYSIS COMPLETE — ${fouledTrays} TRAYS REQUIRE CLEANING`,
          progressPct: 52,
          armState: "homing",
        };
      });
    });

    t += ANALYZE_MS + SCAN_MOVE_MS;

    // ── Phase 3: CLEAN (only fouled trays) ──────────────────────────────────
    for (let i = 0; i < TRAY_COUNT; i++) {
      const cleanT = t;
      const overallAtClean = 52 + ((i + 1) / TRAY_COUNT) * 44;

      // Move to tray i (only if it needs cleaning — we don't know at schedule time, check via state)
      push(cleanT, () => {
        setDemo(prev => {
          if (!prev.trayData[i]?.willClean) {
            return { ...prev, label: `TRAY ${i + 1} OK — SKIPPING (FOULING < ${CLEAN_THRESHOLD}%)`, progressPct: Math.round(overallAtClean - 4) };
          }
          return {
            ...prev,
            currentTray: i,
            armState: "moving",
            label: `MOVING TO TRAY ${i + 1} / ${TRAY_COUNT}...`,
            progressPct: Math.round(overallAtClean - 4),
            cleanProgress: 0,
            cleaningStartMs: 0,
          };
        });
      });

      // Start cleaning
      push(cleanT + CLEAN_MOVE_MS, () => {
        setDemo(prev => {
          if (!prev.trayData[i]?.willClean) return prev;
          const now = Date.now();
          return {
            ...prev,
            armState: "cleaning",
            label: `CLEANING TRAY ${i + 1} — REMOVING LATEX BUILDUP...`,
            progressPct: Math.round(overallAtClean - 2),
            cleanProgress: 0,
            cleaningStartMs: now,
          };
        });
      });

      // Mark cleaned
      push(cleanT + CLEAN_MOVE_MS + CLEAN_DURATION_MS, () => {
        setDemo(prev => {
          if (!prev.trayData[i]?.willClean) return prev;
          const newTrayData = prev.trayData.map((td, idx) =>
            idx === i ? { ...td, cleaned: true } : td
          );
          return {
            ...prev,
            trayData: newTrayData,
            cleanProgress: 1,
            label: `TRAY ${i + 1} CLEAN ✓`,
            progressPct: Math.round(overallAtClean),
          };
        });
      });

      t += CLEAN_MOVE_MS + CLEAN_DURATION_MS;
    }

    // ── Retract & complete ────────────────────────────────────────────────
    push(t + CLEAN_MOVE_MS, () => {
      setDemo(prev => ({ ...prev, currentTray: -1, armState: "homing", label: "RETRACTING ARM TO HOME...", progressPct: 97 }));
    });
    push(t + CLEAN_MOVE_MS + 1000, () => {
      setDemo(prev => ({ ...prev, running: false, phase: "complete", armState: "idle", label: "✓ MISSION COMPLETE — COLUMN CLEANED", progressPct: 100 }));
    });
  };

  function totalDuration() {
    // Approximate total ms for progress calculation
    const scanTotal = SCAN_MOVE_MS + TRAY_COUNT * (SCAN_MOVE_MS + SCAN_DURATION_MS);
    const cleanTotal = TRAY_COUNT * (CLEAN_MOVE_MS + CLEAN_DURATION_MS);
    return scanTotal + ANALYZE_MS + cleanTotal + 1500;
  }

  useEffect(() => () => clearAll(), []);

  const vizState = demo.running ? demo.armState : (armStatus?.state ?? "idle");
  const vizCurrentTray = demo.running ? demo.currentTray : -1;
  const vizTrayData = demo.running ? demo.trayData : IDLE_STATE.trayData;
  const vizCleanProgress = demo.running ? demo.cleanProgress : 0;
  const vizScanProgress = demo.running ? demo.scanProgress : 0;

  const isCleaning = vizState === "cleaning";
  const isDisabled = demo.running || sendCommand.isPending;

  const stateColor = vizState === "error" ? "#ef4444"
    : isCleaning ? "#00e5ff"
    : vizState === "scanning" ? "#4ade80"
    : vizState === "analyzing" ? "#a78bfa"
    : vizState === "moving" || vizState === "homing" ? "#f59e0b"
    : "#22c55e";

  const scanComplete = demo.trayData.some(td => td.foulingPct !== null);
  const fouledCount = demo.trayData.filter(td => td.willClean).length;
  const cleanedCount = demo.trayData.filter(td => td.cleaned).length;

  return (
    <div className="flex flex-col h-full font-mono overflow-hidden" style={{ fontFamily: '"JetBrains Mono","Courier New",monospace' }}>

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border/50 flex-shrink-0">
        <div>
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: stateColor, boxShadow: `0 0 8px ${stateColor}` }} />
            <h1 className="text-xl font-bold tracking-widest uppercase" style={{ color: stateColor }}>Arm Controls</h1>
            {demo.running && (
              <span className="text-[10px] tracking-widest px-2 py-0.5 rounded border animate-pulse" style={{ borderColor: stateColor, color: stateColor }}>
                {demo.phase === "scanning" ? "SCANNING" : demo.phase === "analyzing" ? "ANALYZING" : "CLEANING"}
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-[11px] tracking-wider mt-0.5 pl-[22px]">SCAN → ANALYZE → CLEAN — AUTONOMOUS TRAY-BY-TRAY OPERATION</p>
        </div>
        <Button
          onClick={launchDemo}
          variant="outline"
          className="font-mono font-bold tracking-widest text-xs h-9 px-4 border transition-all"
          style={demo.running
            ? { borderColor: '#ef4444', color: '#ef4444', background: 'rgba(239,68,68,0.08)' }
            : { borderColor: '#00b4d8', color: '#00b4d8', background: 'rgba(0,180,216,0.06)' }
          }
        >
          <Play className="mr-1.5 h-3 w-3 fill-current" />
          {demo.running ? "ABORT MISSION" : "QUICK DEMO"}
        </Button>
      </div>

      {/* ── BODY ── */}
      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* ── LEFT: 3D Visualizer ── */}
        <div className="flex flex-col border-r border-border/50" style={{ width: '58%' }}>
          <div className="px-4 py-2 border-b border-border/30 flex items-center justify-between flex-shrink-0 bg-card/30">
            <span className="text-[10px] tracking-[0.3em] text-muted-foreground uppercase">Column Visualizer — COL-A1</span>
            <div className="flex items-center gap-3 text-[10px]">
              {demo.running && vizCurrentTray >= 0 && (
                <span className="font-bold tracking-widest" style={{ color: stateColor }}>TRAY {vizCurrentTray + 1}/{TRAY_COUNT}</span>
              )}
              <span className="text-muted-foreground">UNIT-04</span>
              <span style={{ color: stateColor }} className="font-bold tracking-widest">{vizState.toUpperCase()}</span>
            </div>
          </div>

          <div className="flex-1 relative overflow-hidden min-h-0">
            <ArmVisualizer3D
              state={vizState}
              currentTray={vizCurrentTray}
              trayData={vizTrayData}
              cleanProgress={vizCleanProgress}
              scanProgress={vizScanProgress}
            />

            {/* Mission progress overlay */}
            {demo.running && (
              <div className="absolute bottom-0 left-0 right-0 px-4 py-2 bg-card/85 backdrop-blur-sm border-t border-border/30">
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="tracking-wider truncate pr-2" style={{ color: stateColor }}>{demo.label}</span>
                  <span className="text-muted-foreground flex-shrink-0">{demo.progressPct}%</span>
                </div>
                <div className="w-full h-1 bg-secondary/40 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${demo.progressPct}%`, backgroundColor: stateColor, boxShadow: `0 0 6px ${stateColor}` }} />
                </div>
                {/* Phase steps */}
                <div className="flex items-center gap-3 mt-1.5">
                  {[
                    { key: "scanning", icon: <ScanLine className="h-2.5 w-2.5" />, label: "SCAN" },
                    { key: "analyzing", icon: <span className="text-[8px]">⬡</span>, label: "ANALYZE" },
                    { key: "cleaning", icon: <Beaker className="h-2.5 w-2.5" />, label: "CLEAN" },
                  ].map(({ key, icon, label }) => {
                    const phases: DemoPhase[] = ["scanning", "analyzing", "cleaning", "complete"];
                    const currentIdx = phases.indexOf(demo.phase);
                    const myIdx = phases.indexOf(key as DemoPhase);
                    const done = currentIdx > myIdx;
                    const active = currentIdx === myIdx;
                    return (
                      <div key={key} className="flex items-center gap-1" style={{ color: done ? "#22c55e" : active ? stateColor : "#475569" }}>
                        {icon}
                        <span className="text-[9px] tracking-wider font-bold">{label}</span>
                        {done && <span className="text-[8px]">✓</span>}
                      </div>
                    );
                  })}
                </div>
                {/* Tray dots */}
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="text-[9px] text-muted-foreground tracking-wider mr-1">TRAYS:</span>
                  {Array.from({ length: TRAY_COUNT }).map((_, i) => {
                    const td = vizTrayData[i];
                    const scanned = td?.foulingPct !== null;
                    const willClean = td?.willClean ?? false;
                    const cleaned = td?.cleaned ?? false;
                    const isActive = vizCurrentTray === i;
                    const dotColor = cleaned ? "#22c55e" : isActive ? stateColor : scanned && !willClean ? "#22c55e" : scanned ? "#f59e0b" : "#334155";
                    return (
                      <div key={i} className="w-5 h-5 rounded flex items-center justify-center text-[8px] font-bold transition-all"
                        style={{ backgroundColor: `${dotColor}18`, border: `1px solid ${dotColor}`, color: dotColor, boxShadow: isActive ? `0 0 6px ${stateColor}` : "none" }}>
                        {i + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!demo.running && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
                <div className="text-[10px] text-muted-foreground/50 tracking-widest bg-card/60 px-3 py-1 rounded-full border border-border/30">
                  DRAG TO ORBIT · SCROLL TO ZOOM
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Controls Panel ── */}
        <div className="flex flex-col overflow-y-auto" style={{ width: '42%' }}>

          {/* Mission status */}
          <div className="px-5 py-3 border-b border-border/30 flex-shrink-0 transition-colors" style={{ background: demo.running ? `${stateColor}08` : 'transparent' }}>
            <div className="text-[10px] tracking-widest text-muted-foreground mb-0.5">
              {demo.running ? `● PHASE: ${demo.phase.toUpperCase()}` : "○ NO ACTIVE MISSION"}
            </div>
            <div className="text-xs leading-relaxed" style={{ color: demo.running ? stateColor : undefined }}>
              {demo.running ? demo.label : 'Launch QUICK DEMO to start scan → analyze → clean sequence.'}
            </div>
          </div>

          {/* ── SCAN RESULTS (shown once scan has started) ── */}
          {scanComplete && (
            <div className="px-5 py-3 border-b border-border/30 flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-widest" style={{ color: "#4ade80" }}>
                  <ScanLine className="h-3 w-3" /> SCAN RESULTS — COL-A1
                </div>
                {demo.phase === "cleaning" || demo.phase === "complete" ? (
                  <span className="text-[9px] tracking-widest text-amber-400 font-bold">{fouledCount} TRAYS CLEANING</span>
                ) : (
                  <span className="text-[9px] tracking-widest text-muted-foreground">{demo.trayData.filter(td => td.foulingPct !== null).length}/{TRAY_COUNT} SCANNED</span>
                )}
              </div>

              {/* Results table */}
              <div className="space-y-1">
                {/* Header */}
                <div className="grid text-[9px] text-muted-foreground tracking-widest pb-1 border-b border-border/20" style={{ gridTemplateColumns: '32px 1fr 80px 42px' }}>
                  <span>TRAY</span>
                  <span>FOULING %</span>
                  <span className="text-center">SEVERITY</span>
                  <span className="text-right">ACTION</span>
                </div>

                {demo.trayData.map((td, i) => {
                  const isActive = vizCurrentTray === i;
                  const fc = td.foulingPct !== null
                    ? td.foulingPct >= 70 ? "#ef4444" : td.foulingPct >= 50 ? "#f59e0b" : "#22c55e"
                    : "#475569";
                  const action = td.cleaned ? "CLEAN ✓" : td.willClean ? (isActive && isCleaning ? "CLEANING" : "CLEAN") : td.foulingPct !== null ? "SKIP" : "—";
                  const actionColor = td.cleaned ? "#22c55e" : td.willClean ? (isActive ? "#00e5ff" : "#f59e0b") : td.foulingPct !== null ? "#475569" : "#334155";
                  return (
                    <div key={i} className="grid items-center py-1 rounded transition-colors"
                      style={{ gridTemplateColumns: '32px 1fr 80px 42px', background: isActive ? `${stateColor}10` : 'transparent', borderLeft: isActive ? `2px solid ${stateColor}` : '2px solid transparent', paddingLeft: isActive ? 6 : 0 }}>
                      <span className="text-[10px] font-bold" style={{ color: isActive ? stateColor : "#64748b" }}>T{i + 1}</span>
                      {td.foulingPct !== null ? (
                        <FoulingBar pct={td.foulingPct} />
                      ) : (
                        <span className="text-[9px] text-muted-foreground/40 tracking-widest">SCANNING...</span>
                      )}
                      <div className="text-center">
                        {td.foulingPct !== null && (
                          <span className="text-[10px] font-bold" style={{ color: fc }}>{td.foulingPct}%</span>
                        )}
                      </div>
                      <span className="text-right text-[9px] font-bold tracking-wider" style={{ color: actionColor }}>{action}</span>
                    </div>
                  );
                })}

                {/* Summary row */}
                {fouledCount > 0 && (
                  <div className="mt-2 pt-2 border-t border-border/20 flex justify-between items-center">
                    <span className="text-[9px] text-muted-foreground tracking-wider">THRESHOLD: FOULING ≥ {CLEAN_THRESHOLD}%</span>
                    <div className="flex items-center gap-3 text-[9px]">
                      <span style={{ color: "#f59e0b" }} className="font-bold">{fouledCount} REQUIRE CLEANING</span>
                      {cleanedCount > 0 && <span style={{ color: "#22c55e" }} className="font-bold">{cleanedCount} DONE</span>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mission Control Setup */}
          <div className="px-5 py-4 border-b border-border/30 space-y-3 flex-shrink-0">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-primary uppercase">
              <Play className="h-3 w-3 fill-current" /> Mission Control Setup
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              The autonomous sequence scans each tray for fouling %, identifies trays above {CLEAN_THRESHOLD}% threshold, then cleans only those trays.
            </p>
            {/* Phase pipeline diagram */}
            <div className="flex items-center gap-1 text-[9px]">
              {[
                { icon: "⟳", label: "HOME", color: "#22c55e" },
                { icon: "◉", label: "SCAN", color: "#4ade80" },
                { icon: "⬡", label: "ANALYZE", color: "#a78bfa" },
                { icon: "✦", label: "CLEAN", color: "#00e5ff" },
              ].map((step, i, arr) => (
                <div key={step.label} className="flex items-center gap-1">
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded" style={{ background: `${step.color}15`, border: `1px solid ${step.color}40`, color: step.color }}>
                    <span>{step.icon}</span>
                    <span className="tracking-widest font-bold">{step.label}</span>
                  </div>
                  {i < arr.length - 1 && <span className="text-muted-foreground/30">›</span>}
                </div>
              ))}
            </div>

            {/* Job selector */}
            <div className="relative">
              <div className="text-[9px] tracking-widest text-muted-foreground mb-1 uppercase">Select Queued Job</div>
              <button
                className="w-full flex items-center justify-between px-3 py-2 text-xs border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors rounded"
                onClick={() => setJobOpen(v => !v)} disabled={demo.running}
              >
                <span className={selectedJob ? "text-foreground" : "text-muted-foreground/60"}>{selectedJob || "-- SELECT JOB --"}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {jobOpen && (
                <div className="absolute z-30 w-full mt-1 border border-border/50 bg-card rounded shadow-xl">
                  {DEMO_JOBS.map(job => (
                    <button key={job} className="w-full text-left px-3 py-2 text-xs hover:bg-secondary/40 transition-colors border-b border-border/20 last:border-0"
                      onClick={() => { setSelectedJob(job); setJobOpen(false); }}>{job}</button>
                  ))}
                </div>
              )}
            </div>

            {/* Launch */}
            <button
              className="w-full py-3 text-xs font-bold tracking-widest uppercase rounded flex items-center justify-center gap-2 transition-all"
              style={{ backgroundColor: demo.running ? 'rgba(239,68,68,0.08)' : 'rgba(74,222,128,0.08)', border: `1px solid ${demo.running ? '#ef4444' : '#4ade80'}`, color: demo.running ? '#ef4444' : '#4ade80', cursor: demo.running ? 'not-allowed' : 'pointer' }}
              disabled={demo.running} onClick={() => { if (!demo.running) launchDemo(); }}
            >
              <ScanLine className="h-3.5 w-3.5" />
              {demo.running ? "MISSION IN PROGRESS..." : "LAUNCH SCAN + CLEAN MISSION"}
            </button>
          </div>

          {/* Manual Controls */}
          <div className="px-5 py-4 space-y-3">
            <div className="text-[9px] tracking-widest text-muted-foreground uppercase border-b border-border/30 pb-2">Manual Controls</div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Vertical (Z-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.verticalPosMm ?? 0} mm</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_up")}><ArrowUp className="mr-1 h-3 w-3" /> UP</Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_down")}><ArrowDown className="mr-1 h-3 w-3" /> DOWN</Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Rotation (θ-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.rotationDeg?.toFixed(1) ?? 0}°</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_ccw")}><RotateCcw className="mr-1 h-3 w-3" /> CCW</Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_cw")}><RotateCw className="mr-1 h-3 w-3" /> CW</Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Extension (R-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.extensionPct?.toFixed(1) ?? 0}%</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("retract")}><Zap className="mr-1 h-3 w-3" /> RETRACT</Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("extend")}><Zap className="mr-1 h-3 w-3" /> EXTEND</Button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border/30">
              <Button variant="outline" size="sm" className="w-full font-mono text-xs h-9 border-warning/40 text-warning hover:bg-warning/10 bg-transparent" disabled={isDisabled} onClick={() => handleCommand("home")}>RETURN TO HOME</Button>
              <Button size="sm" className="w-full font-mono text-xs h-9 bg-primary hover:bg-primary/90" disabled={isDisabled || isCleaning} onClick={() => handleCommand("start_clean")}>{isCleaning ? "CLEANING IN PROGRESS..." : "START CLEANING CYCLE"}</Button>
              <Button variant="destructive" size="sm" className="w-full font-mono text-xs font-bold h-12 shadow-[0_0_12px_rgba(255,0,0,0.2)] hover:shadow-[0_0_20px_rgba(255,0,0,0.4)]"
                onClick={() => { stopDemo(); handleCommand("stop"); }}>
                <Square className="mr-2 h-3.5 w-3.5 fill-current" /> EMERGENCY STOP
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
