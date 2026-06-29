import { useGetCurrentCycle, getGetCurrentCycleQueryKey, useStartCycle, useStopCycle } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/badges";
import { Activity, Play, Square, Pause, Plus, AlertCircle, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Cycles() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: currentCycle, isLoading } = useGetCurrentCycle({ 
    query: { refetchInterval: 3000, queryKey: getGetCurrentCycleQueryKey() } 
  });
  
  const startCycle = useStartCycle();
  const stopCycle = useStopCycle();

  const [columnId, setColumnId] = useState("COL-A-01");
  const [notes, setNotes] = useState("");

  const handleStart = () => {
    startCycle.mutate(
      { data: { columnId, triggeredBy: "manual", notes } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCurrentCycleQueryKey() });
          toast({ title: "Cycle Started", description: `Cleaning initialized for ${columnId}` });
        },
        onError: () => {
          toast({ title: "Start Failed", description: "Could not start cycle. Arm may be in use.", variant: "destructive" });
        }
      }
    );
  };

  const handleAction = (action: "pause" | "abort") => {
    if (!currentCycle) return;
    
    stopCycle.mutate(
      { id: currentCycle.id, data: { action } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCurrentCycleQueryKey() });
          toast({ title: `Cycle ${action === 'pause' ? 'Paused' : 'Aborted'}`, description: `Command acknowledged by controller.` });
        },
        onError: () => {
          toast({ title: "Action Failed", description: `Failed to ${action} cycle.`, variant: "destructive" });
        }
      }
    );
  };

  const isRunning = currentCycle?.status === "running";
  const isPaused = currentCycle?.status === "paused";
  const canStart = !currentCycle || ["complete", "aborted"].includes(currentCycle.status);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">CLEANING CYCLE</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Monitor and manage active latex stripping operations</p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Active Operation
            </div>
            {currentCycle && <StatusBadge status={currentCycle.status} />}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {!currentCycle || canStart ? (
            <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-border rounded-lg bg-secondary/20">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-lg font-mono font-bold text-foreground">NO ACTIVE CYCLE</h3>
              <p className="text-sm text-muted-foreground font-mono mt-1 mb-6">The stripper arm is currently idle or on standby.</p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Target Column</div>
                  <div className="font-mono font-bold text-lg">{currentCycle.columnId}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Triggered By</div>
                  <div className="font-mono font-bold text-lg capitalize">{currentCycle.triggeredBy}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Started At</div>
                  <div className="font-mono font-bold text-lg">
                    {currentCycle.startedAt ? new Date(currentCycle.startedAt).toLocaleTimeString() : '--:--'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground font-mono uppercase mb-1">Elapsed Time</div>
                  <div className="font-mono font-bold text-lg flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    {currentCycle.durationSec ? `${Math.floor(currentCycle.durationSec / 60)}m ${currentCycle.durationSec % 60}s` : '0m 0s'}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-xs font-mono text-muted-foreground uppercase">Progress</span>
                  <span className="font-mono font-bold text-2xl text-primary">{currentCycle.progressPct.toFixed(1)}%</span>
                </div>
                <div className="h-4 bg-secondary rounded-full overflow-hidden border border-border">
                  <div 
                    className={`h-full transition-all duration-1000 ease-linear ${isRunning ? 'bg-primary animate-pulse' : 'bg-warning'}`}
                    style={{ width: `${currentCycle.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-border/50">
                {isRunning && (
                  <Button 
                    variant="outline"
                    className="flex-1 font-mono border-warning text-warning hover:bg-warning/10"
                    onClick={() => handleAction("pause")}
                    disabled={stopCycle.isPending}
                  >
                    <Pause className="mr-2 h-4 w-4" /> PAUSE CYCLE
                  </Button>
                )}
                {isPaused && (
                  <Button 
                    variant="outline"
                    className="flex-1 font-mono border-primary text-primary hover:bg-primary/10"
                    disabled={true} // In a real app we'd need a resume action
                  >
                    <Play className="mr-2 h-4 w-4" /> RESUME (AWAITING API)
                  </Button>
                )}
                <Button 
                  variant="destructive"
                  className="flex-1 font-mono"
                  onClick={() => handleAction("abort")}
                  disabled={stopCycle.isPending || (!isRunning && !isPaused)}
                >
                  <Square className="mr-2 h-4 w-4" /> ABORT CYCLE
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {canStart && (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> Start New Cycle
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="columnId" className="font-mono text-xs uppercase text-muted-foreground">Target Column ID</Label>
                <Input 
                  id="columnId" 
                  value={columnId} 
                  onChange={e => setColumnId(e.target.value)} 
                  className="font-mono bg-secondary/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes" className="font-mono text-xs uppercase text-muted-foreground">Operation Notes (Optional)</Label>
                <Input 
                  id="notes" 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)} 
                  className="font-mono bg-secondary/50"
                  placeholder="e.g. Heavy buildup reported"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button 
                onClick={handleStart}
                disabled={startCycle.isPending || !columnId}
                className="font-mono font-bold w-full md:w-auto"
              >
                <Play className="mr-2 h-4 w-4" /> INITIALIZE CLEANING
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
