import { useState, useEffect } from "react";
import { Save, RotateCcw, CheckCircle, Thermometer, Gauge, Droplets, Clock, ShieldAlert, Layers } from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────
interface ColumnConfig {
  // Identity
  tag: string;
  name: string;
  unit: string;
  plant: string;
  // Process Parameters
  operatingTemp: number;
  operatingPressure: number;
  feedFlowRate: number;
  steamFlowRate: number;
  refluxRatio: number;
  bottomTemp: number;
  // Column Specifications
  columnHeight: number;
  columnDiameter: number;
  numTrays: number;
  traySpacing: number;
  trayType: string;
  material: string;
  // Latex Feed Properties
  latexSolids: number;
  feedTemp: number;
  latexViscosity: number;
  styreneInFeed: number;
  butadieneContent: number;
  // Operating History
  operatingHours: number;
  lastMaintenance: string;
  nextMaintenance: string;
  cleaningCycles: number;
  foulingThreshold: number;
  maintenanceInterval: number;
  // Safety Limits
  maxTemp: number;
  maxPressure: number;
  foulingAlarm: number;
  emergencyShutdownTemp: number;
  highPressureAlarm: number;
  lowFlowAlarm: number;
}

const DEFAULT_CONFIG: ColumnConfig = {
  tag: "COL-A1",
  name: "Latex Stripping Column A1",
  unit: "Unit 04 — Core B",
  plant: "SBR Plant",
  operatingTemp: 95,
  operatingPressure: 1.2,
  feedFlowRate: 12.5,
  steamFlowRate: 850,
  refluxRatio: 2.8,
  bottomTemp: 102,
  columnHeight: 8.5,
  columnDiameter: 1200,
  numTrays: 6,
  traySpacing: 600,
  trayType: "Sieve",
  material: "SS 316L",
  latexSolids: 22.5,
  feedTemp: 60,
  latexViscosity: 280,
  styreneInFeed: 1200,
  butadieneContent: 850,
  operatingHours: 14280,
  lastMaintenance: "2026-04-15",
  nextMaintenance: "2026-07-15",
  cleaningCycles: 384,
  foulingThreshold: 50,
  maintenanceInterval: 2160,
  maxTemp: 120,
  maxPressure: 3.0,
  foulingAlarm: 65,
  emergencyShutdownTemp: 135,
  highPressureAlarm: 2.5,
  lowFlowAlarm: 5.0,
};

const STORAGE_KEY = "sbr-column-config-v1";

function loadConfig(): ColumnConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
  } catch (_) {}
  return { ...DEFAULT_CONFIG };
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function SectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3 mb-4 pb-3 border-b border-border/30">
      <div className="mt-0.5 text-primary opacity-70">{icon}</div>
      <div>
        <div className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">{title}</div>
        {subtitle && <div className="text-[10px] text-muted-foreground mt-0.5 tracking-wide">{subtitle}</div>}
      </div>
    </div>
  );
}

function Field({
  label, value, unit, type = "number", onChange, min, max, step, options, readOnly,
}: {
  label: string; value: string | number; unit?: string; type?: "number" | "text" | "date" | "select";
  onChange: (v: string) => void; min?: number; max?: number; step?: number;
  options?: string[]; readOnly?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-[9px] tracking-[0.15em] text-muted-foreground uppercase font-medium">{label}</label>
        {unit && <span className="text-[9px] text-muted-foreground/60 tracking-wider">{unit}</span>}
      </div>
      {type === "select" && options ? (
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={readOnly}
          className="w-full px-3 py-1.5 text-xs font-mono bg-secondary/20 border border-border/40 rounded focus:outline-none focus:border-primary/50 focus:bg-secondary/30 text-foreground transition-colors appearance-none cursor-pointer disabled:opacity-50"
          style={{ fontFamily: '"JetBrains Mono","Courier New",monospace' }}
        >
          {options.map(o => <option key={o} value={o} className="bg-card">{o}</option>)}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          min={min} max={max} step={step}
          readOnly={readOnly}
          onChange={e => onChange(e.target.value)}
          className="w-full px-3 py-1.5 text-xs font-mono bg-secondary/20 border border-border/40 rounded focus:outline-none focus:border-primary/50 focus:bg-secondary/30 text-foreground transition-colors disabled:opacity-50 read-only:opacity-60 read-only:cursor-default"
          style={{ fontFamily: '"JetBrains Mono","Courier New",monospace' }}
        />
      )}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-card border border-border/40 rounded-lg p-5 ${className}`}>
      {children}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function ColumnConfig() {
  const [config, setConfig] = useState<ColumnConfig>(loadConfig);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  function set<K extends keyof ColumnConfig>(key: K, raw: string) {
    setDirty(true);
    setSaved(false);
    setConfig(prev => {
      const isNum = typeof DEFAULT_CONFIG[key] === "number";
      return { ...prev, [key]: isNum ? (parseFloat(raw) || 0) : raw };
    });
  }

  function saveConfig() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (_) {}
    setSaved(true);
    setDirty(false);
    setTimeout(() => setSaved(false), 2500);
  }

  function resetConfig() {
    setConfig({ ...DEFAULT_CONFIG });
    setDirty(true);
    setSaved(false);
  }

  // Computed derived values
  const maintenanceDue = (() => {
    const next = new Date(config.nextMaintenance);
    const now = new Date();
    const days = Math.round((next.getTime() - now.getTime()) / 86400000);
    return days;
  })();

  const foulingStatus = config.foulingThreshold >= 70 ? { label: "HIGH RISK", color: "#ef4444" }
    : config.foulingThreshold >= 50 ? { label: "MODERATE", color: "#f59e0b" }
    : { label: "LOW RISK", color: "#22c55e" };

  return (
    <div className="flex flex-col h-full font-mono overflow-hidden" style={{ fontFamily: '"JetBrains Mono","Courier New",monospace' }}>

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border/50 flex-shrink-0">
        <div>
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" style={{ boxShadow: '0 0 8px #00b4d8' }} />
            <h1 className="text-xl font-bold tracking-widest uppercase text-primary">Column Configuration</h1>
            {dirty && (
              <span className="text-[10px] tracking-widest px-2 py-0.5 rounded border border-amber-400/50 text-amber-400 animate-pulse">
                UNSAVED
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-[11px] tracking-wider mt-0.5 pl-[22px]">
            {config.tag} — {config.unit}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetConfig}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold tracking-widest border border-border/50 text-muted-foreground hover:text-foreground hover:border-border rounded transition-colors"
          >
            <RotateCcw className="h-3 w-3" /> RESET
          </button>
          <button
            onClick={saveConfig}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold tracking-widest rounded transition-all"
            style={saved
              ? { background: 'rgba(34,197,94,0.12)', border: '1px solid #22c55e', color: '#22c55e' }
              : { background: 'rgba(0,180,216,0.1)', border: '1px solid #00b4d8', color: '#00b4d8' }
            }
          >
            {saved ? <><CheckCircle className="h-3 w-3" /> SAVED</> : <><Save className="h-3 w-3" /> SAVE CONFIG</>}
          </button>
        </div>
      </div>

      {/* ── STATUS BAR ── */}
      <div className="flex items-stretch border-b border-border/30 flex-shrink-0 bg-card/30 divide-x divide-border/20">
        {[
          { label: "OPERATING TEMP", value: `${config.operatingTemp} °C`, color: config.operatingTemp > config.maxTemp * 0.9 ? "#ef4444" : "#22c55e" },
          { label: "OPERATING PRESS", value: `${config.operatingPressure} bar`, color: config.operatingPressure > config.maxPressure * 0.9 ? "#ef4444" : "#22c55e" },
          { label: "FEED FLOW RATE", value: `${config.feedFlowRate} m³/hr`, color: config.feedFlowRate < config.lowFlowAlarm ? "#f59e0b" : "#22c55e" },
          { label: "FOULING THRESHOLD", value: `${config.foulingThreshold}%`, color: foulingStatus.color },
          { label: "MAINTENANCE DUE", value: maintenanceDue < 0 ? "OVERDUE" : `${maintenanceDue}d`, color: maintenanceDue < 0 ? "#ef4444" : maintenanceDue < 14 ? "#f59e0b" : "#22c55e" },
          { label: "OPERATING HOURS", value: `${config.operatingHours.toLocaleString()} h`, color: "#64748b" },
        ].map(stat => (
          <div key={stat.label} className="flex flex-col justify-center px-5 py-2 flex-1">
            <div className="text-[9px] tracking-widest text-muted-foreground uppercase mb-0.5">{stat.label}</div>
            <div className="text-sm font-bold" style={{ color: stat.color }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* ── FORM GRID ── */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-5 max-w-7xl mx-auto">

          {/* ── COLUMN IDENTITY ── */}
          <Card>
            <SectionHeader icon={<Layers className="h-4 w-4" />} title="Column Identity" subtitle="Tag, name, and plant location" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Column Tag" type="text" value={config.tag} onChange={v => set("tag", v)} />
              <Field label="Plant Area" type="text" value={config.plant} onChange={v => set("plant", v)} />
              <div className="col-span-2">
                <Field label="Column Name / Description" type="text" value={config.name} onChange={v => set("name", v)} />
              </div>
              <div className="col-span-2">
                <Field label="Plant Unit / Section" type="text" value={config.unit} onChange={v => set("unit", v)} />
              </div>
            </div>
          </Card>

          {/* ── PROCESS PARAMETERS ── */}
          <Card>
            <SectionHeader icon={<Thermometer className="h-4 w-4" />} title="Process Parameters" subtitle="Operating temperature, pressure, and flow conditions" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Operating Temperature" unit="°C" value={config.operatingTemp} min={20} max={200} step={0.5} onChange={v => set("operatingTemp", v)} />
              <Field label="Bottom Temperature" unit="°C" value={config.bottomTemp} min={20} max={200} step={0.5} onChange={v => set("bottomTemp", v)} />
              <Field label="Operating Pressure" unit="bar" value={config.operatingPressure} min={0.1} max={10} step={0.05} onChange={v => set("operatingPressure", v)} />
              <Field label="Reflux Ratio" unit="—" value={config.refluxRatio} min={0.5} max={10} step={0.1} onChange={v => set("refluxRatio", v)} />
              <Field label="Feed Flow Rate" unit="m³/hr" value={config.feedFlowRate} min={0.1} max={100} step={0.1} onChange={v => set("feedFlowRate", v)} />
              <Field label="Steam Flow Rate" unit="kg/hr" value={config.steamFlowRate} min={0} max={5000} step={10} onChange={v => set("steamFlowRate", v)} />
            </div>
          </Card>

          {/* ── COLUMN SPECIFICATIONS ── */}
          <Card>
            <SectionHeader icon={<Gauge className="h-4 w-4" />} title="Column Specifications" subtitle="Physical dimensions and internals design" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Column Height" unit="m" value={config.columnHeight} min={1} max={30} step={0.1} onChange={v => set("columnHeight", v)} />
              <Field label="Column Diameter" unit="mm" value={config.columnDiameter} min={100} max={5000} step={50} onChange={v => set("columnDiameter", v)} />
              <Field label="Number of Trays" unit="count" value={config.numTrays} min={1} max={50} step={1} onChange={v => set("numTrays", v)} />
              <Field label="Tray Spacing" unit="mm" value={config.traySpacing} min={100} max={1500} step={25} onChange={v => set("traySpacing", v)} />
              <Field label="Tray Type" type="select" value={config.trayType}
                options={["Sieve", "Valve", "Bubble Cap", "Structured Packing", "Random Packing"]}
                onChange={v => set("trayType", v)} />
              <Field label="Column Material" type="select" value={config.material}
                options={["SS 316L", "SS 304", "Carbon Steel", "Duplex SS", "Titanium", "Hastelloy C"]}
                onChange={v => set("material", v)} />
            </div>
          </Card>

          {/* ── LATEX FEED PROPERTIES ── */}
          <Card>
            <SectionHeader icon={<Droplets className="h-4 w-4" />} title="Latex Feed Properties" subtitle="Incoming latex stream composition and characteristics" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latex Solids Content" unit="%" value={config.latexSolids} min={1} max={60} step={0.1} onChange={v => set("latexSolids", v)} />
              <Field label="Feed Temperature" unit="°C" value={config.feedTemp} min={20} max={100} step={0.5} onChange={v => set("feedTemp", v)} />
              <Field label="Latex Viscosity" unit="cP" value={config.latexViscosity} min={10} max={5000} step={10} onChange={v => set("latexViscosity", v)} />
              <Field label="Styrene in Feed" unit="ppm" value={config.styreneInFeed} min={0} max={10000} step={50} onChange={v => set("styreneInFeed", v)} />
              <div className="col-span-2">
                <Field label="Butadiene Content" unit="ppm" value={config.butadieneContent} min={0} max={5000} step={50} onChange={v => set("butadieneContent", v)} />
              </div>
            </div>
          </Card>

          {/* ── OPERATING HISTORY & MAINTENANCE ── */}
          <Card>
            <SectionHeader icon={<Clock className="h-4 w-4" />} title="Operating History & Maintenance" subtitle="Runtime records and scheduled maintenance windows" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Total Operating Hours" unit="h" value={config.operatingHours} min={0} max={999999} step={1} onChange={v => set("operatingHours", v)} />
              <Field label="Total Cleaning Cycles" unit="count" value={config.cleaningCycles} min={0} max={99999} step={1} onChange={v => set("cleaningCycles", v)} />
              <Field label="Last Maintenance Date" type="date" value={config.lastMaintenance} onChange={v => set("lastMaintenance", v)} />
              <Field label="Next Maintenance Date" type="date" value={config.nextMaintenance} onChange={v => set("nextMaintenance", v)} />
              <Field label="Maintenance Interval" unit="h" value={config.maintenanceInterval} min={100} max={8760} step={24} onChange={v => set("maintenanceInterval", v)} />
              <Field label="Fouling Clean Threshold" unit="%" value={config.foulingThreshold} min={10} max={95} step={1} onChange={v => set("foulingThreshold", v)} />
            </div>
            {/* Maintenance progress bar */}
            <div className="mt-4 pt-3 border-t border-border/20">
              <div className="flex justify-between text-[9px] text-muted-foreground tracking-wider mb-1.5">
                <span>MAINTENANCE INTERVAL PROGRESS</span>
                <span style={{ color: maintenanceDue < 0 ? "#ef4444" : maintenanceDue < 14 ? "#f59e0b" : "#22c55e" }}>
                  {maintenanceDue < 0 ? `OVERDUE BY ${Math.abs(maintenanceDue)}d` : `${maintenanceDue}d REMAINING`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-secondary/30 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, ((config.maintenanceInterval * 24 - maintenanceDue * 24) / (config.maintenanceInterval * 24)) * 100))}%`,
                    backgroundColor: maintenanceDue < 0 ? "#ef4444" : maintenanceDue < 14 ? "#f59e0b" : "#22c55e",
                    boxShadow: `0 0 6px ${maintenanceDue < 0 ? "#ef4444" : maintenanceDue < 14 ? "#f59e0b" : "#22c55e"}`,
                  }}
                />
              </div>
            </div>
          </Card>

          {/* ── SAFETY LIMITS ── */}
          <Card>
            <SectionHeader icon={<ShieldAlert className="h-4 w-4" />} title="Safety Limits & Alarm Setpoints" subtitle="Interlock thresholds and emergency shutdown values" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Max Operating Temperature" unit="°C" value={config.maxTemp} min={50} max={300} step={1} onChange={v => set("maxTemp", v)} />
              <Field label="Emergency Shutdown Temp" unit="°C" value={config.emergencyShutdownTemp} min={50} max={350} step={1} onChange={v => set("emergencyShutdownTemp", v)} />
              <Field label="Max Operating Pressure" unit="bar" value={config.maxPressure} min={0.5} max={20} step={0.1} onChange={v => set("maxPressure", v)} />
              <Field label="High Pressure Alarm" unit="bar" value={config.highPressureAlarm} min={0.1} max={20} step={0.1} onChange={v => set("highPressureAlarm", v)} />
              <Field label="Fouling Alarm Threshold" unit="%" value={config.foulingAlarm} min={10} max={99} step={1} onChange={v => set("foulingAlarm", v)} />
              <Field label="Low Flow Alarm" unit="m³/hr" value={config.lowFlowAlarm} min={0} max={50} step={0.5} onChange={v => set("lowFlowAlarm", v)} />
            </div>

            {/* Safety status grid */}
            <div className="mt-4 pt-3 border-t border-border/20 grid grid-cols-3 gap-2">
              {[
                { label: "TEMP MARGIN", value: `${(config.maxTemp - config.operatingTemp).toFixed(0)} °C`, ok: config.operatingTemp < config.maxTemp * 0.9 },
                { label: "PRESS MARGIN", value: `${(config.maxPressure - config.operatingPressure).toFixed(2)} bar`, ok: config.operatingPressure < config.maxPressure * 0.9 },
                { label: "FOULING THRESH", value: `${config.foulingThreshold}%`, ok: config.foulingThreshold < config.foulingAlarm },
              ].map(s => (
                <div key={s.label} className="rounded p-2 text-center" style={{ background: s.ok ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${s.ok ? '#22c55e30' : '#ef444430'}` }}>
                  <div className="text-[8px] tracking-widest text-muted-foreground uppercase mb-0.5">{s.label}</div>
                  <div className="text-xs font-bold" style={{ color: s.ok ? "#22c55e" : "#ef4444" }}>{s.value}</div>
                  <div className="text-[8px] mt-0.5" style={{ color: s.ok ? "#22c55e80" : "#ef444480" }}>{s.ok ? "● SAFE" : "⚠ CHECK"}</div>
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* ── BOTTOM ACTION BAR ── */}
        <div className="max-w-7xl mx-auto mt-5 flex items-center justify-between px-1">
          <div className="text-[10px] text-muted-foreground tracking-wider">
            {dirty ? <span className="text-amber-400">● Unsaved changes — click SAVE CONFIG to persist</span>
              : saved ? <span className="text-green-400">✓ Configuration saved to local storage</span>
              : <span>Last saved: session start</span>}
          </div>
          <div className="flex gap-2">
            <button onClick={resetConfig} className="px-4 py-2 text-xs font-bold tracking-widest border border-border/50 text-muted-foreground hover:text-foreground rounded transition-colors">
              RESET TO DEFAULTS
            </button>
            <button
              onClick={saveConfig}
              className="px-6 py-2 text-xs font-bold tracking-widest rounded transition-all flex items-center gap-2"
              style={saved
                ? { background: 'rgba(34,197,94,0.12)', border: '1px solid #22c55e', color: '#22c55e' }
                : { background: 'rgba(0,180,216,0.1)', border: '1px solid #00b4d8', color: '#00b4d8' }
              }
            >
              {saved ? <CheckCircle className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {saved ? "SAVED" : "SAVE CONFIGURATION"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
