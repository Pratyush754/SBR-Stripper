import { useGetArmStatus, getGetArmStatusQueryKey, useSendArmCommand } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ArmStateBadge } from "@/components/shared/badges";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw, Play, Square, Move, Zap } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Controls() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: armStatus, isLoading } = useGetArmStatus({ query: { refetchInterval: 3000, queryKey: getGetArmStatusQueryKey() } });
  
  const sendCommand = useSendArmCommand();
  const [extensionTarget, setExtensionTarget] = useState<number[]>([0]);

  const handleCommand = (command: string, value?: number) => {
    sendCommand.mutate(
      { data: { command, value } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetArmStatusQueryKey() });
          toast({
            title: "Command Sent",
            description: `Executed: ${command.toUpperCase()}`,
          });
        },
        onError: (err) => {
          toast({
            title: "Command Failed",
            description: "Failed to communicate with arm controller.",
            variant: "destructive",
          });
        }
      }
    );
  };

  const isMoving = armStatus?.state === "moving" || armStatus?.state === "homing";
  const isCleaning = armStatus?.state === "cleaning";
  const isDisabled = isCleaning || sendCommand.isPending;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">MANUAL CONTROLS</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Direct manipulation of SBR stripper arm</p>
        </div>
        <div className="flex items-center gap-4">
          <ArmStateBadge state={armStatus?.state || "UNKNOWN"} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Movement Panel */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
              <Move className="h-4 w-4 text-primary" /> Core Movement
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                <span>Vertical Position (Z-Axis)</span>
                <span>{armStatus?.verticalPosMm ?? 0} mm</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-16 font-mono font-bold text-lg bg-secondary/50 border-border hover:bg-secondary hover:text-primary transition-colors"
                  disabled={isDisabled}
                  onClick={() => handleCommand("move_up")}
                >
                  <ArrowUp className="mr-2 h-5 w-5" /> UP
                </Button>
                <Button 
                  variant="outline" 
                  className="h-16 font-mono font-bold text-lg bg-secondary/50 border-border hover:bg-secondary hover:text-primary transition-colors"
                  disabled={isDisabled}
                  onClick={() => handleCommand("move_down")}
                >
                  <ArrowDown className="mr-2 h-5 w-5" /> DOWN
                </Button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border/50">
              <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                <span>Rotation (θ-Axis)</span>
                <span>{armStatus?.rotationDeg?.toFixed(1) ?? 0}°</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-16 font-mono font-bold text-lg bg-secondary/50 border-border hover:bg-secondary hover:text-primary transition-colors"
                  disabled={isDisabled}
                  onClick={() => handleCommand("rotate_ccw")}
                >
                  <RotateCcw className="mr-2 h-5 w-5" /> CCW
                </Button>
                <Button 
                  variant="outline" 
                  className="h-16 font-mono font-bold text-lg bg-secondary/50 border-border hover:bg-secondary hover:text-primary transition-colors"
                  disabled={isDisabled}
                  onClick={() => handleCommand("rotate_cw")}
                >
                  <RotateCw className="mr-2 h-5 w-5" /> CW
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Advanced Controls & Tools */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" /> Extension & Utilities
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                  <span>Arm Extension (R-Axis)</span>
                  <span>{armStatus?.extensionPct?.toFixed(1) ?? 0}%</span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pb-4 border-b border-border/50">
                  <Button 
                    variant="outline" 
                    className="font-mono bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                    disabled={isDisabled}
                    onClick={() => handleCommand("retract")}
                  >
                    RETRACT
                  </Button>
                  <Button 
                    variant="outline" 
                    className="font-mono bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                    disabled={isDisabled}
                    onClick={() => handleCommand("extend")}
                  >
                    EXTEND
                  </Button>
                </div>
                
                <div className="pt-2">
                  <div className="flex items-center gap-4">
                    <Slider
                      value={extensionTarget}
                      onValueChange={setExtensionTarget}
                      max={100}
                      step={1}
                      disabled={isDisabled}
                      className="flex-1 cursor-pointer"
                    />
                    <div className="w-12 text-right text-xs font-mono font-bold text-foreground">
                      {extensionTarget[0]}%
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button 
                      size="sm"
                      className="font-mono bg-primary text-primary-foreground hover:bg-primary/90"
                      disabled={isDisabled}
                      onClick={() => handleCommand("extend", extensionTarget[0])}
                    >
                      SET TARGET
                    </Button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50">
                <Button 
                  variant="outline" 
                  className="w-full font-mono text-warning border-warning/50 hover:bg-warning/10 hover:text-warning"
                  disabled={isDisabled || isMoving}
                  onClick={() => handleCommand("home")}
                >
                  RETURN TO HOME POSITION
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Emergency / Override */}
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 flex gap-4">
              <Button 
                variant="destructive" 
                size="lg"
                className="flex-1 font-mono font-bold text-lg h-16 shadow-[0_0_15px_rgba(255,0,0,0.3)] hover:shadow-[0_0_25px_rgba(255,0,0,0.5)] transition-shadow"
                onClick={() => handleCommand("stop")}
              >
                <Square className="mr-2 h-5 w-5 fill-current" /> EMERGENCY STOP
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
