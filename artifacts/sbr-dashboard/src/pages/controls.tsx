import { useGetArmStatus, getGetArmStatusQueryKey, useSendArmCommand, useGetSensorReadings, getGetSensorReadingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArmVisualizer3D } from "@/components/shared/ArmVisualizer3D";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw, Square, Zap, Play, ChevronDown } from "lucide-react";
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
const CLEAN_DURATION_MS = 2000; // ms per tray cleaning
const MOVE_DURATION_MS = 700;   // ms to move between trays

interface DemoState {
  running: boolean;
  label: string;
  progressPct: number;
  currentTray: number;        // -1 = arm at home, 0-5 = at this tray
  cleanedTrays: boolean[];
  cleanProgress: number;      // 0-1
  armState: string;
  cleaningStartMs: number;
}

const IDLE_DEMO: DemoState = {
  running: false,
  label: "NO ACTIVE MISSION",
  progressPct: 0,
  currentTray: -1,
  cleanedTrays: Array(TRAY_COUNT).fill(false),
  cleanProgress: 0,
  armState: "idle",
  cleaningStartMs: 0,
};

export default function Controls() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: armStatus } = useGetArmStatus({ query: { refetchInterval: 2000, queryKey: getGetArmStatusQueryKey() } });
  const { data: sensorData } = useGetSensorReadings({ query: { refetchInterval: 5000, queryKey: getGetSensorReadingsQueryKey() } });
  const sendCommand = useSendArmCommand();

  const [demo, setDemo] = useState<DemoState>(IDLE_DEMO);
  const [selectedJob, setSelectedJob] = useState("");
  const [jobOpen, setJobOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  };

  const stopDemo = () => {
    clearAll();
    setDemo(IDLE_DEMO);
  };

  // Smooth clean-progress ticker
  useEffect(() => {
    if (demo.armState !== "cleaning" || demo.cleaningStartMs === 0) {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      return;
    }
    if (intervalRef.current) return; // already running
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - demo.cleaningStartMs;
      const p = Math.min(elapsed / CLEAN_DURATION_MS, 1);
      setDemo(prev => ({ ...prev, cleanProgress: p }));
    }, 40);
    return () => {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    };
  }, [demo.armState, demo.cleaningStartMs]);

  const launchDemo = () => {
    if (demo.running) { stopDemo(); return; }
    clearAll();

    // ── Build per-tray sequence ─────────────────────────────────────────
    // Sequence per tray:
    //   0ms  : set currentTray=i, armState=moving
    //   700ms: armState=cleaning, record cleaningStartMs
    //   2700ms: mark tray cleaned, advance to next / complete
    // Total per tray: MOVE + CLEAN = 2700ms
    const TRAY_CYCLE = MOVE_DURATION_MS + CLEAN_DURATION_MS;

    // Phase 0: homing
    setDemo({
      running: true,
      label: "HOMING ARM...",
      progressPct: 2,
      currentTray: -1,
      cleanedTrays: Array(TRAY_COUNT).fill(false),
      cleanProgress: 0,
      armState: "homing",
      cleaningStartMs: 0,
    });

    const OVERALL = TRAY_COUNT * TRAY_CYCLE + MOVE_DURATION_MS + 1200; // total ms
    const push = (delay: number, fn: () => void) => { timers.current.push(setTimeout(fn, delay)); };

    for (let t = 0; t < TRAY_COUNT; t++) {
      const base = MOVE_DURATION_MS + t * TRAY_CYCLE; // base offset for this tray

      const overallAtMove = ((base) / OVERALL) * 96;
      const overallAtClean = ((base + MOVE_DURATION_MS) / OVERALL) * 96;

      // Move arm to tray t
      push(base, () => {
        setDemo(prev => ({
          ...prev,
          currentTray: t,
          armState: "moving",
          label: `DESCENDING TO TRAY ${t + 1} / ${TRAY_COUNT}...`,
          progressPct: Math.round(overallAtMove),
          cleanProgress: 0,
          cleaningStartMs: 0,
        }));
      });

      // Start cleaning tray t
      push(base + MOVE_DURATION_MS, () => {
        const now = Date.now();
        setDemo(prev => ({
          ...prev,
          armState: "cleaning",
          label: `CLEANING TRAY ${t + 1} / ${TRAY_COUNT}`,
          progressPct: Math.round(overallAtClean),
          cleanProgress: 0,
          cleaningStartMs: now,
        }));
      });

      // Mark tray t as cleaned
      push(base + MOVE_DURATION_MS + CLEAN_DURATION_MS, () => {
        setDemo(prev => {
          const next = [...prev.cleanedTrays];
          next[t] = true;
          return { ...prev, cleanedTrays: next, cleanProgress: 1 };
        });
      });
    }

    // Retract and home
    push(MOVE_DURATION_MS + TRAY_COUNT * TRAY_CYCLE, () => {
      setDemo(prev => ({
        ...prev,
        currentTray: -1,
        armState: "homing",
        label: "RETRACTING ARM TO HOME...",
        progressPct: 97,
      }));
    });

    // Complete
    push(MOVE_DURATION_MS + TRAY_COUNT * TRAY_CYCLE + 1200, () => {
      setDemo(prev => ({
        ...prev,
        running: false,
        armState: "idle",
        label: "✓ MISSION COMPLETE — ALL TRAYS CLEAN",
        progressPct: 100,
      }));
    });
  };

  useEffect(() => () => clearAll(), []);

  // Values for visualizer
  const vizState = demo.running ? demo.armState : (armStatus?.state ?? "idle");
  const vizCurrentTray = demo.running ? demo.currentTray : -1;
  const vizCleanedTrays = demo.running ? demo.cleanedTrays : Array(TRAY_COUNT).fill(false);
  const vizCleanProgress = demo.running ? demo.cleanProgress : 0;

  const isCleaning = vizState === "cleaning";
  const isDisabled = demo.running || sendCommand.isPending;

  const stateColor = vizState === "error" ? "#ef4444"
    : vizState === "cleaning" ? "#00e5ff"
    : vizState === "moving" || vizState === "homing" ? "#f59e0b"
    : "#22c55e";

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
                LIVE DEMO
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-[11px] tracking-wider mt-0.5 pl-[22px]">
            3D COLUMN VISUALIZER — TRAY-BY-TRAY ROBOTIC CLEANING
          </p>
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
          {demo.running ? "ABORT DEMO" : "QUICK DEMO"}
        </Button>
      </div>

      {/* ── BODY (2 columns) ── */}
      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* ── LEFT: 3D Column Visualizer ── */}
        <div className="flex flex-col border-r border-border/50" style={{ width: '60%' }}>
          {/* Visualizer header */}
          <div className="px-4 py-2 border-b border-border/30 flex items-center justify-between flex-shrink-0 bg-card/30">
            <span className="text-[10px] tracking-[0.3em] text-muted-foreground uppercase">Column Visualizer — COL-A1</span>
            <div className="flex items-center gap-3 text-[10px]">
              {demo.running && vizCurrentTray >= 0 && (
                <span className="text-[10px] font-bold tracking-widest" style={{ color: stateColor }}>
                  TRAY {vizCurrentTray + 1}/{TRAY_COUNT}
                </span>
              )}
              <span className="text-muted-foreground">UNIT-04</span>
              <span style={{ color: stateColor }} className="font-bold tracking-widest">{vizState.toUpperCase()}</span>
            </div>
          </div>

          {/* 3D Canvas */}
          <div className="flex-1 relative overflow-hidden min-h-0">
            <ArmVisualizer3D
              state={vizState}
              currentTray={vizCurrentTray}
              cleanedTrays={vizCleanedTrays}
              cleanProgress={vizCleanProgress}
            />

            {/* Overlay: mission progress */}
            {demo.running && (
              <div className="absolute bottom-0 left-0 right-0 px-4 py-2 bg-card/80 backdrop-blur-sm border-t border-border/30">
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="tracking-wider" style={{ color: stateColor }}>{demo.label}</span>
                  <span className="text-muted-foreground">{demo.progressPct}%</span>
                </div>
                <div className="w-full h-1 bg-secondary/40 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${demo.progressPct}%`, backgroundColor: stateColor, boxShadow: `0 0 6px ${stateColor}` }}
                  />
                </div>
                {/* Tray status dots */}
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="text-[9px] text-muted-foreground tracking-wider mr-1">TRAYS:</span>
                  {Array.from({ length: TRAY_COUNT }).map((_, i) => (
                    <div
                      key={i}
                      className="w-4 h-4 rounded flex items-center justify-center text-[8px] font-bold transition-all"
                      style={{
                        backgroundColor: vizCleanedTrays[i]
                          ? 'rgba(34,197,94,0.2)'
                          : vizCurrentTray === i
                          ? `rgba(0,229,255,0.15)`
                          : 'rgba(255,255,255,0.05)',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: vizCleanedTrays[i]
                          ? '#22c55e'
                          : vizCurrentTray === i
                          ? stateColor
                          : 'rgba(255,255,255,0.1)',
                        color: vizCleanedTrays[i] ? '#22c55e' : vizCurrentTray === i ? stateColor : '#475569',
                        boxShadow: vizCurrentTray === i ? `0 0 6px ${stateColor}` : 'none',
                      }}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Idle overlay hint */}
            {!demo.running && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
                <div className="text-[10px] text-muted-foreground/50 tracking-widest bg-card/60 px-3 py-1 rounded-full border border-border/30">
                  DRAG TO ORBIT · SCROLL TO ZOOM
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Mission Control + Manual Controls ── */}
        <div className="flex flex-col overflow-y-auto" style={{ width: '40%' }}>

          {/* Mission status banner */}
          <div
            className="px-5 py-3 border-b border-border/30 flex-shrink-0 transition-colors"
            style={{ background: demo.running ? `rgba(0,229,255,0.05)` : 'transparent' }}
          >
            <div className="text-[10px] tracking-widest text-muted-foreground mb-0.5">
              {demo.running ? "● MISSION ACTIVE" : "○ NO ACTIVE MISSION"}
            </div>
            <div className="text-xs" style={{ color: demo.running ? stateColor : undefined }}>
              {demo.running ? demo.label : 'Use QUICK DEMO above or select a queued job below.'}
            </div>
          </div>

          {/* Mission Control Setup */}
          <div className="px-5 py-4 border-b border-border/30 space-y-3 flex-shrink-0">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-primary uppercase">
              <Play className="h-3 w-3 fill-current" /> Mission Control Setup
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Select a queued job and launch — or use{' '}
              <span className="text-primary font-bold">QUICK DEMO</span> to run a full tray-by-tray cleaning cycle instantly.
            </p>

            {/* Job selector */}
            <div className="relative">
              <div className="text-[9px] tracking-widest text-muted-foreground mb-1 uppercase">Select Queued Job</div>
              <button
                className="w-full flex items-center justify-between px-3 py-2 text-xs border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors rounded"
                onClick={() => setJobOpen(v => !v)}
                disabled={demo.running}
              >
                <span className={selectedJob ? "text-foreground" : "text-muted-foreground/60"}>
                  {selectedJob || "-- SELECT JOB --"}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {jobOpen && (
                <div className="absolute z-30 w-full mt-1 border border-border/50 bg-card rounded shadow-xl">
                  {DEMO_JOBS.map(job => (
                    <button
                      key={job}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-secondary/40 transition-colors border-b border-border/20 last:border-0"
                      onClick={() => { setSelectedJob(job); setJobOpen(false); }}
                    >
                      {job}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Launch button */}
            <button
              className="w-full py-3 text-xs font-bold tracking-widest uppercase rounded flex items-center justify-center gap-2 transition-all"
              style={{
                backgroundColor: demo.running ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.1)',
                border: `1px solid ${demo.running ? '#ef4444' : '#f59e0b'}`,
                color: demo.running ? '#ef4444' : '#f59e0b',
                boxShadow: demo.running ? '0 0 12px rgba(239,68,68,0.15)' : '0 0 12px rgba(245,158,11,0.1)',
                cursor: demo.running ? 'not-allowed' : 'pointer',
              }}
              disabled={demo.running}
              onClick={() => { if (!demo.running) launchDemo(); }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: demo.running ? '#ef4444' : '#f59e0b' }} />
              {demo.running ? "MISSION IN PROGRESS..." : "LAUNCH AUTONOMOUS MISSION"}
            </button>
          </div>

          {/* Manual Controls */}
          <div className="px-5 py-4 space-y-4">
            <div className="text-[9px] tracking-widest text-muted-foreground uppercase border-b border-border/30 pb-2">
              Manual Controls
            </div>

            {/* Vertical */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Vertical (Z-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.verticalPosMm ?? 0} mm</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_up")}>
                  <ArrowUp className="mr-1 h-3 w-3" /> UP
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_down")}>
                  <ArrowDown className="mr-1 h-3 w-3" /> DOWN
                </Button>
              </div>
            </div>

            {/* Rotation */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Rotation (θ-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.rotationDeg?.toFixed(1) ?? 0}°</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_ccw")}>
                  <RotateCcw className="mr-1 h-3 w-3" /> CCW
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_cw")}>
                  <RotateCw className="mr-1 h-3 w-3" /> CW
                </Button>
              </div>
            </div>

            {/* Extension */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] tracking-wider text-muted-foreground uppercase">
                <span>Extension (R-Axis)</span>
                <span style={{ color: stateColor }}>{armStatus?.extensionPct?.toFixed(1) ?? 0}%</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("retract")}>
                  <Zap className="mr-1 h-3 w-3" /> RETRACT
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-9 bg-secondary/20 border-border/40 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("extend")}>
                  <Zap className="mr-1 h-3 w-3" /> EXTEND
                </Button>
              </div>
            </div>

            {/* Utilities */}
            <div className="space-y-2 pt-2 border-t border-border/30">
              <Button variant="outline" size="sm" className="w-full font-mono text-xs h-9 border-warning/40 text-warning hover:bg-warning/10 bg-transparent" disabled={isDisabled} onClick={() => handleCommand("home")}>
                RETURN TO HOME
              </Button>
              <Button size="sm" className="w-full font-mono text-xs h-9 bg-primary hover:bg-primary/90" disabled={isDisabled || isCleaning} onClick={() => handleCommand("start_clean")}>
                {isCleaning ? "CLEANING IN PROGRESS..." : "START CLEANING CYCLE"}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="w-full font-mono text-xs font-bold h-12 shadow-[0_0_12px_rgba(255,0,0,0.2)] hover:shadow-[0_0_20px_rgba(255,0,0,0.4)]"
                onClick={() => { stopDemo(); handleCommand("stop"); }}
              >
                <Square className="mr-2 h-3.5 w-3.5 fill-current" /> EMERGENCY STOP
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
