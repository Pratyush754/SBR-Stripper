import { useGetLogs, getGetLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/badges";
import { Clock, Download, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

export default function Logs() {
  const { data: logs, isLoading } = useGetLogs({ query: { queryKey: getGetLogsQueryKey() } });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">OPERATION LOGS</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Historical cleaning cycles and performance metrics</p>
        </div>
        <Button variant="outline" className="font-mono text-xs border-primary text-primary hover:bg-primary/10">
          <Download className="mr-2 h-4 w-4" /> EXPORT CSV
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Cycle History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary/50">
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Date / Time</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Target Column</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Status</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Trigger</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Duration</TableHead>
                  <TableHead className="font-mono text-xs uppercase text-muted-foreground">Efficiency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <TableRow key={i} className="border-border/50">
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    </TableRow>
                  ))
                ) : logs?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 font-mono text-sm text-muted-foreground">
                      No historical logs found in the database.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs?.map((log) => (
                    <TableRow key={log.id} className="border-border/50 hover:bg-secondary/30 transition-colors">
                      <TableCell className="font-mono text-sm">
                        {log.startedAt ? format(new Date(log.startedAt), 'MM/dd/yy HH:mm') : '--'}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-foreground">
                        {log.columnId}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={log.status} />
                      </TableCell>
                      <TableCell className="font-mono text-sm capitalize text-muted-foreground">
                        {log.triggeredBy}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {log.durationSec ? `${Math.floor(log.durationSec / 60)}m ${log.durationSec % 60}s` : '--'}
                      </TableCell>
                      <TableCell className="font-mono text-sm font-bold text-success">
                        {log.latexRemovedPct ? `${log.latexRemovedPct.toFixed(1)}%` : '--'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
