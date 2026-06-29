import { useGetAlerts, getGetAlertsQueryKey, useAcknowledgeAlert } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SeverityBadge } from "@/components/shared/badges";
import { AlertTriangle, Check, BellOff, Info } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Alerts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: alerts, isLoading } = useGetAlerts({ 
    query: { refetchInterval: 3000, queryKey: getGetAlertsQueryKey() } 
  });
  
  const ackAlert = useAcknowledgeAlert();

  const handleAcknowledge = (id: number) => {
    ackAlert.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() });
          toast({ title: "Alert Acknowledged", description: "Operator logged." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to acknowledge alert.", variant: "destructive" });
        }
      }
    );
  };

  const activeAlerts = alerts?.filter(a => !a.acknowledged) || [];
  const historyAlerts = alerts?.filter(a => a.acknowledged) || [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">SYSTEM ALERTS</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Active warnings and historical events</p>
        </div>
        <div className="flex items-center gap-4 bg-card px-4 py-2 border border-border rounded-md font-mono text-sm">
          <span className="text-muted-foreground">ACTIVE FAULTS:</span>
          <span className={`font-bold ${activeAlerts.length > 0 ? 'text-destructive' : 'text-success'}`}>
            {activeAlerts.length}
          </span>
        </div>
      </div>

      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader className="border-b border-destructive/20">
          <CardTitle className="text-sm font-mono text-destructive uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Requires Attention
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : activeAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-success/70">
              <BellOff className="h-12 w-12 mb-2 opacity-50" />
              <p className="font-mono text-sm font-bold uppercase tracking-widest">No Active Alerts</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeAlerts.map(alert => (
                <div key={alert.id} className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center p-4 bg-background border border-border rounded-md shadow-sm">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <span className="text-xs font-mono font-bold text-foreground capitalize tracking-wide bg-secondary px-2 py-0.5 rounded">
                        {alert.type.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                        <ClockIcon className="h-3 w-3" /> {format(new Date(alert.createdAt), 'HH:mm:ss')}
                      </span>
                    </div>
                    <p className="text-sm font-mono text-foreground">{alert.message}</p>
                  </div>
                  <Button 
                    onClick={() => handleAcknowledge(alert.id)}
                    disabled={ackAlert.isPending}
                    className="shrink-0 font-mono text-xs w-full md:w-auto"
                    variant={alert.severity === 'critical' ? 'destructive' : 'default'}
                  >
                    <Check className="mr-2 h-4 w-4" /> ACKNOWLEDGE
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card opacity-80">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Info className="h-4 w-4" /> Acknowledged Log
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-2">
            {historyAlerts.slice(0, 20).map(alert => (
              <div key={alert.id} className="flex items-center gap-4 p-3 bg-secondary/30 rounded border border-transparent hover:border-border transition-colors">
                <SeverityBadge severity={alert.severity} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono text-muted-foreground truncate">{alert.message}</p>
                </div>
                <div className="text-[10px] font-mono text-muted-foreground text-right shrink-0">
                  <div>ACK: {alert.acknowledgedAt ? format(new Date(alert.acknowledgedAt), 'MM/dd HH:mm') : '--'}</div>
                </div>
              </div>
            ))}
            {historyAlerts.length === 0 && !isLoading && (
              <div className="text-center py-4 text-xs font-mono text-muted-foreground">No historical alerts found.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ClockIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}
