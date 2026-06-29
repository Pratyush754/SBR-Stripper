import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetArmStatus, getGetArmStatusQueryKey, useGetSensorReadings, getGetSensorReadingsQueryKey, useGetCurrentCycle, getGetCurrentCycleQueryKey, useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArmStateBadge, StatusBadge, SeverityBadge } from "@/components/shared/badges";
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock, Crosshair, Droplets, Thermometer, Gauge } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary({ query: { refetchInterval: 3000, queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: armStatus, isLoading: isArmLoading } = useGetArmStatus({ query: { refetchInterval: 3000, queryKey: getGetArmStatusQueryKey() } });
  const { data: sensors, isLoading: isSensorsLoading } = useGetSensorReadings({ query: { refetchInterval: 3000, queryKey: getGetSensorReadingsQueryKey() } });
  const { data: currentCycle, isLoading: isCycleLoading } = useGetCurrentCycle({ query: { refetchInterval: 3000, queryKey: getGetCurrentCycleQueryKey() } });
  const { data: alerts, isLoading: isAlertsLoading } = useGetAlerts({ query: { refetchInterval: 3000, queryKey: getGetAlertsQueryKey() } });

  const activeAlerts = alerts?.filter(a => !a.acknowledged) || [];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">SYSTEM OVERVIEW</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Real-time telemetry and arm status</p>
        </div>
        <div className="flex items-center gap-4 text-sm font-mono bg-card px-4 py-2 border border-border rounded-md">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">TIME:</span>
            <span className="text-foreground">{new Date().toLocaleTimeString()}</span>
          </div>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-primary" />
              Arm Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isArmLoading ? <Skeleton className="h-8 w-24" /> : (
              <div className="flex items-end justify-between">
                <div className="text-2xl font-mono font-bold">
                  <ArmStateBadge state={armStatus?.state || "Unknown"} />
                </div>
                <div className="text-right text-xs font-mono text-muted-foreground">
                  <div>EXT: {armStatus?.extensionPct.toFixed(1)}%</div>
                  <div>ROT: {armStatus?.rotationDeg.toFixed(1)}°</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Current Cycle
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isCycleLoading ? <Skeleton className="h-8 w-32" /> : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <StatusBadge status={currentCycle?.status || "None"} />
                  <span className="text-xl font-mono font-bold text-foreground">
                    {currentCycle?.progressPct.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary h-full transition-all duration-500 ease-in-out" 
                    style={{ width: `${currentCycle?.progressPct || 0}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              Today's Cycles
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="flex items-end justify-between">
                <div className="text-3xl font-mono font-bold text-foreground">
                  {summary?.successfulCyclesToday} <span className="text-muted-foreground text-lg">/ {summary?.totalCyclesToday}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className={`h-4 w-4 ${summary?.criticalAlerts ? 'text-destructive animate-pulse' : 'text-primary'}`} />
              Active Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="flex items-end justify-between">
                <div className="text-3xl font-mono font-bold text-foreground">
                  {summary?.activeAlerts || 0}
                </div>
                {summary?.criticalAlerts && summary.criticalAlerts > 0 ? (
                  <div className="text-xs font-mono text-destructive">
                    {summary.criticalAlerts} CRITICAL
                  </div>
                ) : (
                  <div className="text-xs font-mono text-success">SYSTEM NOMINAL</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Sensor Array Summary */}
        <Card className="col-span-1 lg:col-span-2 border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-border/50">
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">
              Primary Telemetry
            </CardTitle>
            <Link href="/sensors" className="text-xs font-mono text-primary hover:text-primary/80 flex items-center gap-1">
              FULL ARRAY <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5 uppercase">
                  <Thermometer className="h-3 w-3" /> Temp
                </div>
                {isSensorsLoading ? <Skeleton className="h-6 w-16" /> : (
                  <div className="text-xl font-mono font-bold">{sensors?.temperatureC.toFixed(1)}°C</div>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5 uppercase">
                  <Gauge className="h-3 w-3" /> Pressure
                </div>
                {isSensorsLoading ? <Skeleton className="h-6 w-16" /> : (
                  <div className="text-xl font-mono font-bold">{sensors?.pressureBar.toFixed(2)} bar</div>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5 uppercase">
                  <Droplets className="h-3 w-3" /> Flow
                </div>
                {isSensorsLoading ? <Skeleton className="h-6 w-16" /> : (
                  <div className="text-xl font-mono font-bold">{sensors?.flowRateLpm.toFixed(1)} L/m</div>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5 uppercase">
                  <Activity className="h-3 w-3" /> Latex
                </div>
                {isSensorsLoading ? <Skeleton className="h-6 w-16" /> : (
                  <div className="text-xl font-mono font-bold">{sensors?.latexBuildupPct.toFixed(1)}%</div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card className="col-span-1 border-border bg-card flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-border/50">
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">
              Recent Alerts
            </CardTitle>
            <Link href="/alerts" className="text-xs font-mono text-primary hover:text-primary/80 flex items-center gap-1">
              LOG <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="pt-4 flex-1 overflow-hidden">
            {isAlertsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : activeAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-8">
                <CheckCircle2 className="h-8 w-8 text-success/50 mb-2" />
                <p className="font-mono text-sm">NO ACTIVE ALERTS</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeAlerts.slice(0, 4).map(alert => (
                  <div key={alert.id} className="flex flex-col gap-1 p-2 rounded bg-secondary/50 border border-border">
                    <div className="flex items-center justify-between">
                      <SeverityBadge severity={alert.severity} />
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {new Date(alert.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-xs font-mono truncate" title={alert.message}>
                      {alert.message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
