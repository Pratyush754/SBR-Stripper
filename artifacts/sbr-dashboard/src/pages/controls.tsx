import { useGetArmStatus, getGetArmStatusQueryKey, useSendArmCommand, useGetSensorReadings, getGetSensorReadingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArmVisualizer } from "@/components/shared/ArmVisualizer";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw, Square, Zap, Play, ChevronDown } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const DEMO_JOBS = [
  "COL-A1 // Full Latex Strip",
  "COL-B2 // Partial Clean (30%)",
  "COL-C3 // Emergency Descale",
  "COL-A1 // Maintenance Cycle",
];

interface DemoState {
  running: boolean;
  phase: number;
  label: string;
  progressPct: number;
  extensionPct: number;
  rotationDeg: number;
  verticalPosMm: number;
  latexBuildupPct: number;
  armState: string;
}

const IDLE_DEMO: DemoState = {
  running: false,
  phase: 0,
  label: "NO ACTIVE MISSION",
  progressPct: 0,
  extensionPct: 35,
  rotationDeg: 120,
  verticalPosMm: 450,
  latexBuildupPct: 65,
  armState: "idle",
};

export default function Controls() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: armStatus } = useGetArmStatus({ query: { refetchInterval: 2000, queryKey: getGetArmStatusQueryKey() } });
  const { data: sensorData } = useGetSensorReadings({ query: { refetchInterval: 5000, queryKey: getGetSensorReadingsQueryKey() } });
  const sendCommand = useSendArmCommand();

  const [demo, setDemo] = useState<DemoState>(IDLE_DEMO);
  const [selectedJob, setSelectedJob] = useState<string>("");
  const [jobOpen, setJobOpen] = useState(false);
  const demoTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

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

  const clearDemoTimers = () => {
    demoTimers.current.forEach(clearTimeout);
    demoTimers.current = [];
  };

  const launchDemo = () => {
    if (demo.running) {
      clearDemoTimers();
      setDemo(IDLE_DEMO);
      return;
    }

    clearDemoTimers();

    // Phase sequence: homing → moving down → extending → cleaning → retracting → complete
    const sequence: { delay: number; patch: Partial<DemoState> }[] = [
      { delay: 0,    patch: { running: true, phase: 1, label: "HOMING ARM...", armState: "homing", verticalPosMm: 1800, extensionPct: 0, rotationDeg: 0, progressPct: 5 } },
      { delay: 1200, patch: { phase: 2, label: "DESCENDING TO COLUMN...", armState: "moving", verticalPosMm: 1400, progressPct: 15 } },
      { delay: 2400, patch: { verticalPosMm: 900, progressPct: 28 } },
      { delay: 3600, patch: { phase: 3, label: "EXTENDING ARM...", verticalPosMm: 500, extensionPct: 55, rotationDeg: 90, progressPct: 40 } },
      { delay: 4800, patch: { phase: 4, label: "CLEANING CYCLE ACTIVE", armState: "cleaning", extensionPct: 75, rotationDeg: 180, latexBuildupPct: 50, progressPct: 55 } },
      { delay: 6200, patch: { latexBuildupPct: 35, rotationDeg: 270, progressPct: 65 } },
      { delay: 7600, patch: { latexBuildupPct: 18, rotationDeg: 360, progressPct: 78 } },
      { delay: 9000, patch: { phase: 5, label: "RETRACTING ARM...", armState: "moving", extensionPct: 10, rotationDeg: 45, latexBuildupPct: 8, progressPct: 88 } },
      { delay: 10200, patch: { phase: 6, label: "RETURNING TO HOME...", verticalPosMm: 1900, extensionPct: 0, rotationDeg: 0, progressPct: 96 } },
      { delay: 11500, patch: { running: false, phase: 0, label: "✓ MISSION COMPLETE", armState: "idle", progressPct: 100, verticalPosMm: 1800, latexBuildupPct: 8 } },
    ];

    sequence.forEach(({ delay, patch }) => {
      const t = setTimeout(() => setDemo(prev => ({ ...prev, ...patch })), delay);
      demoTimers.current.push(t);
    });
  };

  useEffect(() => () => clearDemoTimers(), []);

  // Values shown in visualizer — use demo values when running
  const vizExt = demo.running ? demo.extensionPct : (armStatus?.extensionPct ?? 35);
  const vizRot = demo.running ? demo.rotationDeg : (armStatus?.rotationDeg ?? 120);
  const vizVert = demo.running ? demo.verticalPosMm : (armStatus?.verticalPosMm ?? 450);
  const vizState = demo.running ? demo.armState : (armStatus?.state ?? "idle");
  const vizLatex = demo.running ? demo.latexBuildupPct : (sensorData?.latexBuildupPct ?? 65);

  const isCleaning = vizState === "cleaning";
  const isDisabled = demo.running || sendCommand.isPending;

  const stateColor = vizState === "error" ? "#ef4444"
    : vizState === "cleaning" ? "#00b4d8"
    : vizState === "moving" || vizState === "homing" ? "#f59e0b"
    : "#22c55e";

  return (
    <div className="flex flex-col h-full font-mono" style={{ fontFamily: '"JetBrains Mono", "Courier New", monospace' }}>

      {/* ── TOP HEADER ── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 flex-shrink-0">
        <div>
          <div className="flex items-center gap-3">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: stateColor, boxShadow: `0 0 8px ${stateColor}` }}
            />
            <h1 className="text-xl font-bold tracking-widest text-primary uppercase">Arm Controls</h1>
            {demo.running && (
              <span className="text-[10px] tracking-widest px-2 py-0.5 rounded border border-primary/40 text-primary/70 uppercase animate-pulse">
                Live Demo
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-xs tracking-wider mt-1 pl-[22px]">
            LIVE COLUMN VISUALIZATION &amp; ROBOTIC ARM TRACKING
          </p>
        </div>
        <Button
          onClick={launchDemo}
          className="font-mono font-bold tracking-widest text-xs h-9 px-4 border"
          style={demo.running
            ? { backgroundColor: 'transparent', borderColor: '#ef4444', color: '#ef4444' }
            : { backgroundColor: 'transparent', borderColor: '#00b4d8', color: '#00b4d8' }
          }
          variant="outline"
        >
          <Play className="mr-2 h-3 w-3 fill-current" />
          {demo.running ? "ABORT DEMO" : "QUICK DEMO"}
        </Button>
      </div>

      {/* ── MAIN 2-COLUMN BODY ── */}
      <div className="flex flex-1 gap-0 overflow-hidden min-h-0">

        {/* ── LEFT: COLUMN VISUALIZER ── */}
        <div className="flex flex-col border-r border-border/50" style={{ width: '58%' }}>
          <div className="px-4 py-2 border-b border-border/30 flex items-center justify-between flex-shrink-0">
            <span className="text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Column Visualizer</span>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span>UNIT-04</span>
              <span className="text-border">|</span>
              <span>COL-A1</span>
              <span className="text-border">|</span>
              <span style={{ color: stateColor }}>{vizState.toUpperCase()}</span>
            </div>
          </div>

          {/* Visualizer area */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden min-h-0">
            {/* Demo progress bar */}
            {demo.running && (
              <div className="w-full mb-4 max-w-sm">
                <div className="flex justify-between text-[9px] text-muted-foreground mb-1 tracking-wider">
                  <span>{demo.label}</span>
                  <span>{demo.progressPct}%</span>
                </div>
                <div className="w-full h-1 bg-secondary/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-700"
                    style={{ width: `${demo.progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {!demo.running && (
              <div className="w-full mb-4 max-w-sm flex items-center justify-center gap-2 text-[10px] text-muted-foreground tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                {demo.label}
              </div>
            )}

            <ArmVisualizer
              extensionPct={vizExt}
              rotationDeg={vizRot}
              verticalPosMm={vizVert}
              state={vizState}
              latexBuildupPct={vizLatex}
            />
          </div>

          {/* Bottom telemetry bar */}
          <div className="border-t border-border/30 px-4 py-2 grid grid-cols-4 gap-3 flex-shrink-0">
            {[
              { label: "EXT", value: `${vizExt.toFixed(1)}%` },
              { label: "ROT", value: `${vizRot.toFixed(1)}°` },
              { label: "DEPTH", value: `${vizVert.toFixed(0)}mm` },
              { label: "LATEX", value: `${vizLatex.toFixed(1)}%` },
            ].map(m => (
              <div key={m.label} className="text-center">
                <div className="text-[9px] text-muted-foreground tracking-widest">{m.label}</div>
                <div className="text-xs font-bold mt-0.5" style={{ color: stateColor }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT: MISSION CONTROL + MANUAL ── */}
        <div className="flex flex-col overflow-y-auto" style={{ width: '42%' }}>

          {/* Mission state banner */}
          <div className="px-5 py-3 border-b border-border/30 flex-shrink-0"
            style={{ backgroundColor: demo.running ? 'rgba(0,180,216,0.06)' : 'transparent' }}>
            <div className="text-[10px] tracking-widest text-muted-foreground mb-1 uppercase">
              {demo.running ? "● MISSION ACTIVE" : "○ NO ACTIVE MISSION"}
            </div>
            <div className="text-xs" style={{ color: demo.running ? '#00b4d8' : undefined }}>
              {demo.running
                ? demo.label
                : 'Use QUICK DEMO above or select a queued job below.'}
            </div>
          </div>

          {/* Mission Control Setup */}
          <div className="px-5 py-4 border-b border-border/30 space-y-4 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-primary uppercase">
              <Play className="h-3 w-3 fill-current" />
              Mission Control Setup
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Select a queued job and launch — or use{' '}
              <span className="text-primary font-bold">QUICK DEMO</span> to auto-create a test run instantly.
            </p>

            {/* Job selector */}
            <div className="space-y-1">
              <div className="text-[9px] tracking-widest text-muted-foreground uppercase">Select Queued Job</div>
              <div className="relative">
                <button
                  className="w-full flex items-center justify-between px-3 py-2.5 text-xs border border-border/60 bg-secondary/30 hover:bg-secondary/50 transition-colors rounded"
                  onClick={() => setJobOpen(v => !v)}
                  disabled={demo.running}
                >
                  <span className={selectedJob ? "text-foreground" : "text-muted-foreground"}>
                    {selectedJob || "-- SELECT JOB --"}
                  </span>
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
                {jobOpen && (
                  <div className="absolute z-20 w-full mt-1 border border-border/60 bg-card rounded shadow-xl overflow-hidden">
                    {DEMO_JOBS.map(job => (
                      <button
                        key={job}
                        className="w-full text-left px-3 py-2.5 text-xs hover:bg-secondary/50 transition-colors border-b border-border/30 last:border-0"
                        onClick={() => { setSelectedJob(job); setJobOpen(false); }}
                      >
                        {job}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Launch button */}
            <button
              className="w-full py-3 text-xs font-bold tracking-widest uppercase transition-all rounded flex items-center justify-center gap-2"
              style={{
                backgroundColor: demo.running ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.15)',
                border: `1px solid ${demo.running ? '#ef4444' : '#f59e0b'}`,
                color: demo.running ? '#ef4444' : '#f59e0b',
                boxShadow: demo.running ? '0 0 16px rgba(239,68,68,0.2)' : '0 0 16px rgba(245,158,11,0.15)',
                cursor: demo.running ? 'not-allowed' : 'pointer',
              }}
              onClick={() => { if (!demo.running) launchDemo(); }}
              disabled={demo.running}
            >
              <span className="w-2 h-2 rounded-full"
                style={{ backgroundColor: demo.running ? '#ef4444' : '#f59e0b', boxShadow: `0 0 6px currentColor` }}
              />
              {demo.running ? "MISSION IN PROGRESS..." : "LAUNCH AUTONOMOUS MISSION"}
            </button>
          </div>

          {/* Manual Controls */}
          <div className="px-5 py-4 space-y-4">
            <div className="text-[10px] tracking-widest text-muted-foreground uppercase border-b border-border/30 pb-2">
              Manual Controls
            </div>

            {/* Vertical */}
            <div className="space-y-2">
              <div className="text-[9px] tracking-wider text-muted-foreground uppercase flex justify-between">
                <span>Vertical (Z-Axis)</span>
                <span style={{ color: stateColor }}>{(armStatus?.verticalPosMm ?? 0)} mm</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_up")}>
                  <ArrowUp className="mr-1 h-3.5 w-3.5" /> UP
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("move_down")}>
                  <ArrowDown className="mr-1 h-3.5 w-3.5" /> DOWN
                </Button>
              </div>
            </div>

            {/* Rotation */}
            <div className="space-y-2">
              <div className="text-[9px] tracking-wider text-muted-foreground uppercase flex justify-between">
                <span>Rotation (θ-Axis)</span>
                <span style={{ color: stateColor }}>{(armStatus?.rotationDeg?.toFixed(1) ?? 0)}°</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_ccw")}>
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> CCW
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("rotate_cw")}>
                  <RotateCw className="mr-1 h-3.5 w-3.5" /> CW
                </Button>
              </div>
            </div>

            {/* Extension */}
            <div className="space-y-2">
              <div className="text-[9px] tracking-wider text-muted-foreground uppercase flex justify-between">
                <span>Extension (R-Axis)</span>
                <span style={{ color: stateColor }}>{(armStatus?.extensionPct?.toFixed(1) ?? 0)}%</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("retract")}>
                  <Zap className="mr-1 h-3.5 w-3.5" /> RETRACT
                </Button>
                <Button variant="outline" size="sm" className="font-mono text-xs h-10 bg-secondary/30 border-border/50 hover:bg-secondary hover:text-primary" disabled={isDisabled} onClick={() => handleCommand("extend")}>
                  <Zap className="mr-1 h-3.5 w-3.5" /> EXTEND
                </Button>
              </div>
            </div>

            {/* Utility buttons */}
            <div className="space-y-2 pt-2 border-t border-border/30">
              <Button
                variant="outline"
                size="sm"
                className="w-full font-mono text-xs h-10 border-warning/40 text-warning hover:bg-warning/10 hover:text-warning bg-transparent"
                disabled={isDisabled}
                onClick={() => handleCommand("home")}
              >
                RETURN TO HOME
              </Button>
              <Button
                size="sm"
                className="w-full font-mono text-xs h-10 bg-primary hover:bg-primary/90"
                disabled={isDisabled || isCleaning}
                onClick={() => handleCommand("start_clean")}
              >
                {isCleaning ? "CLEANING IN PROGRESS..." : "START CLEANING CYCLE"}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="w-full font-mono text-xs font-bold h-12 shadow-[0_0_12px_rgba(255,0,0,0.25)] hover:shadow-[0_0_20px_rgba(255,0,0,0.4)]"
                onClick={() => { clearDemoTimers(); setDemo(IDLE_DEMO); handleCommand("stop"); }}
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
