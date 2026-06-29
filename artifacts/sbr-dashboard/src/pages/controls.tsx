import { useGetArmStatus, getGetArmStatusQueryKey, useSendArmCommand, useGetSensorReadings, getGetSensorReadingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ArmStateBadge } from "@/components/shared/badges";
import { ArrowDown, ArrowUp, RotateCcw, RotateCw, Square, Move, Zap } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArmVisualizer } from "@/components/shared/ArmVisualizer";

export default function Controls() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: armStatus } = useGetArmStatus({ query: { refetchInterval: 2000, queryKey: getGetArmStatusQueryKey() } });
  const { data: sensorData } = useGetSensorReadings({ query: { refetchInterval: 5000, queryKey: getGetSensorReadingsQueryKey() } });

  const sendCommand = useSendArmCommand();
  const [extensionTarget, setExtensionTarget] = useState<number[]>([0]);

  const handleCommand = (command: string, value?: number) => {
    sendCommand.mutate(
      { data: { command, value } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetArmStatusQueryKey() });
          toast({ title: "Command Sent", description: `Executed: ${command.toUpperCase()}` });
        },
        onError: () => {
          toast({ title: "Command Failed", description: "Failed to communicate with arm controller.", variant: "destructive" });
        }
      }
    );
  };

  const isMoving = armStatus?.state === "moving" || armStatus?.state === "homing";
  const isCleaning = armStatus?.state === "cleaning";
  const isDisabled = isCleaning || sendCommand.isPending;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">MANUAL CONTROLS</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Direct manipulation of SBR stripper arm</p>
        </div>
        <div className="flex items-center gap-4">
          <ArmStateBadge state={armStatus?.state || "UNKNOWN"} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* LEFT — Movement Controls */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
              <Move className="h-4 w-4 text-primary" /> Movement
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                <span>Vertical (Z-Axis)</span>
                <span>{armStatus?.verticalPosMm ?? 0} mm</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-14 font-mono font-bold bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                  disabled={isDisabled}
                  onClick={() => handleCommand("move_up")}
                  data-testid="button-move-up"
                >
                  <ArrowUp className="mr-1 h-5 w-5" /> UP
                </Button>
                <Button
                  variant="outline"
                  className="h-14 font-mono font-bold bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                  disabled={isDisabled}
                  onClick={() => handleCommand("move_down")}
                  data-testid="button-move-down"
                >
                  <ArrowDown className="mr-1 h-5 w-5" /> DOWN
                </Button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border/50">
              <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                <span>Rotation (θ-Axis)</span>
                <span>{armStatus?.rotationDeg?.toFixed(1) ?? 0}°</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-14 font-mono font-bold bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                  disabled={isDisabled}
                  onClick={() => handleCommand("rotate_ccw")}
                  data-testid="button-rotate-ccw"
                >
                  <RotateCcw className="mr-1 h-4 w-4" /> CCW
                </Button>
                <Button
                  variant="outline"
                  className="h-14 font-mono font-bold bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                  disabled={isDisabled}
                  onClick={() => handleCommand("rotate_cw")}
                  data-testid="button-rotate-cw"
                >
                  <RotateCw className="mr-1 h-4 w-4" /> CW
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CENTER — Arm Visualizer */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
              Live Arm View
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 flex items-center justify-center">
            <ArmVisualizer
              extensionPct={armStatus?.extensionPct ?? 35}
              rotationDeg={armStatus?.rotationDeg ?? 120}
              verticalPosMm={armStatus?.verticalPosMm ?? 450}
              state={armStatus?.state ?? "idle"}
              latexBuildupPct={sensorData?.latexBuildupPct ?? 40}
            />
          </CardContent>
        </Card>

        {/* RIGHT — Extension & Utilities */}
        <div className="space-y-4">
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" /> Extension
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs font-mono text-muted-foreground uppercase">
                  <span>Arm Extension (R-Axis)</span>
                  <span>{armStatus?.extensionPct?.toFixed(1) ?? 0}%</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    className="font-mono bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                    disabled={isDisabled}
                    onClick={() => handleCommand("retract")}
                    data-testid="button-retract"
                  >
                    RETRACT
                  </Button>
                  <Button
                    variant="outline"
                    className="font-mono bg-secondary/50 border-border hover:bg-secondary hover:text-primary"
                    disabled={isDisabled}
                    onClick={() => handleCommand("extend")}
                    data-testid="button-extend"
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
                    <div className="w-10 text-right text-xs font-mono font-bold text-foreground">
                      {extensionTarget[0]}%
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      className="font-mono bg-primary text-primary-foreground hover:bg-primary/90"
                      disabled={isDisabled}
                      onClick={() => handleCommand("extend", extensionTarget[0])}
                      data-testid="button-set-target"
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
                  data-testid="button-home"
                >
                  RETURN TO HOME
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Emergency Stop */}
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4">
              <Button
                variant="destructive"
                size="lg"
                className="w-full font-mono font-bold text-lg h-16 shadow-[0_0_15px_rgba(255,0,0,0.3)] hover:shadow-[0_0_25px_rgba(255,0,0,0.5)] transition-shadow"
                onClick={() => handleCommand("stop")}
                data-testid="button-emergency-stop"
              >
                <Square className="mr-2 h-5 w-5 fill-current" /> EMERGENCY STOP
              </Button>
            </CardContent>
          </Card>

          {/* Start Cleaning */}
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <Button
                size="lg"
                className="w-full font-mono font-bold h-14 bg-primary hover:bg-primary/90"
                disabled={isCleaning || sendCommand.isPending}
                onClick={() => handleCommand("start_clean")}
                data-testid="button-start-clean"
              >
                {isCleaning ? "CLEANING..." : "START CLEANING"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
