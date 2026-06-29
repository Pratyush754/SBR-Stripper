import { Badge } from "@/components/ui/badge";

export function SeverityBadge({ severity }: { severity: string }) {
  let colorClass = "bg-secondary text-secondary-foreground";
  
  if (severity.toLowerCase() === "critical") {
    colorClass = "bg-destructive/10 text-destructive border-destructive/20";
  } else if (severity.toLowerCase() === "warning") {
    colorClass = "bg-warning/10 text-warning border-warning/20";
  } else if (severity.toLowerCase() === "info") {
    colorClass = "bg-primary/10 text-primary border-primary/20";
  }

  return (
    <Badge variant="outline" className={`font-mono text-[10px] uppercase tracking-wider ${colorClass}`}>
      {severity}
    </Badge>
  );
}

export function ArmStateBadge({ state }: { state: string }) {
  let colorClass = "bg-secondary text-secondary-foreground";
  
  const normalizedState = state.toLowerCase();
  if (normalizedState === "idle") {
    colorClass = "bg-muted text-muted-foreground border-border";
  } else if (normalizedState === "moving" || normalizedState === "homing") {
    colorClass = "bg-primary/10 text-primary border-primary/20";
  } else if (normalizedState === "cleaning") {
    colorClass = "bg-success/10 text-success border-success/20 animate-pulse";
  } else if (normalizedState === "error") {
    colorClass = "bg-destructive/10 text-destructive border-destructive/20";
  }

  return (
    <Badge variant="outline" className={`font-mono text-[10px] uppercase tracking-wider ${colorClass}`}>
      {state}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  let colorClass = "bg-secondary text-secondary-foreground";
  
  const normalizedStatus = status.toLowerCase();
  if (normalizedStatus === "complete" || normalizedStatus === "successful") {
    colorClass = "bg-success/10 text-success border-success/20";
  } else if (normalizedStatus === "running") {
    colorClass = "bg-primary/10 text-primary border-primary/20 animate-pulse";
  } else if (normalizedStatus === "paused" || normalizedStatus === "pending") {
    colorClass = "bg-warning/10 text-warning border-warning/20";
  } else if (normalizedStatus === "aborted" || normalizedStatus === "error" || normalizedStatus === "failed") {
    colorClass = "bg-destructive/10 text-destructive border-destructive/20";
  } else {
    colorClass = "bg-muted text-muted-foreground border-border";
  }

  return (
    <Badge variant="outline" className={`font-mono text-[10px] uppercase tracking-wider ${colorClass}`}>
      {status}
    </Badge>
  );
}
