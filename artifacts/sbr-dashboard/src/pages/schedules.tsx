import { useGetSchedules, getGetSchedulesQueryKey, useCreateSchedule, useUpdateSchedule, useDeleteSchedule } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar as CalendarIcon, Clock, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Schedules() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: schedules, isLoading } = useGetSchedules({ query: { queryKey: getGetSchedulesQueryKey() } });
  
  const createSchedule = useCreateSchedule();
  const updateSchedule = useUpdateSchedule();
  const deleteSchedule = useDeleteSchedule();

  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    columnId: "COL-A-01",
    cronExpression: "0 0 * * *",
    enabled: true
  });

  const handleToggle = (id: number, enabled: boolean) => {
    updateSchedule.mutate(
      { id, data: { enabled } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSchedulesQueryKey() });
          toast({ title: "Schedule Updated", description: `Schedule is now ${enabled ? 'active' : 'disabled'}.` });
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteSchedule.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSchedulesQueryKey() });
          toast({ title: "Schedule Deleted" });
        }
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSchedule.mutate(
      { data: formData },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSchedulesQueryKey() });
          toast({ title: "Schedule Created" });
          setIsOpen(false);
          setFormData({ name: "", columnId: "COL-A-01", cronExpression: "0 0 * * *", enabled: true });
        }
      }
    );
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">AUTOMATION SCHEDULES</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Configure automated cleaning intervals</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="font-mono font-bold">
              <Plus className="mr-2 h-4 w-4" /> ADD SCHEDULE
            </Button>
          </DialogTrigger>
          <DialogContent className="border-border bg-card text-foreground font-mono">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-wider">New Cleaning Schedule</DialogTitle>
              <DialogDescription>Configure automated operation parameters</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase text-muted-foreground">Schedule Name</Label>
                <Input required value={formData.name} onChange={e => setFormData(p => ({...p, name: e.target.value}))} className="bg-secondary/50" placeholder="e.g. Nightly Flush" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase text-muted-foreground">Target Column ID</Label>
                <Input required value={formData.columnId} onChange={e => setFormData(p => ({...p, columnId: e.target.value}))} className="bg-secondary/50" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase text-muted-foreground">CRON Expression</Label>
                <Input required value={formData.cronExpression} onChange={e => setFormData(p => ({...p, cronExpression: e.target.value}))} className="bg-secondary/50" />
                <p className="text-[10px] text-muted-foreground">Format: Min Hour Day Month Weekday</p>
              </div>
              <div className="flex items-center justify-between py-2">
                <Label className="text-xs uppercase text-muted-foreground">Enable Immediately</Label>
                <Switch checked={formData.enabled} onCheckedChange={c => setFormData(p => ({...p, enabled: c}))} />
              </div>
              <Button type="submit" className="w-full font-bold mt-4" disabled={createSchedule.isPending}>
                SAVE SCHEDULE
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
        ) : schedules?.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-border rounded-lg bg-secondary/10">
            <CalendarIcon className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
            <h3 className="font-mono font-bold text-foreground">NO SCHEDULES CONFIGURED</h3>
            <p className="text-sm font-mono text-muted-foreground mt-1">Manual operations only</p>
          </div>
        ) : (
          schedules?.map((schedule) => (
            <Card key={schedule.id} className={`border-border bg-card transition-opacity ${schedule.enabled ? 'opacity-100' : 'opacity-60'}`}>
              <CardContent className="p-0 flex flex-col md:flex-row items-center">
                <div className={`w-2 h-full min-h-[100px] rounded-l-lg ${schedule.enabled ? 'bg-primary' : 'bg-muted'}`} />
                <div className="flex-1 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-center w-full">
                  
                  <div className="md:col-span-1 space-y-1">
                    <div className="font-mono font-bold text-lg text-foreground">{schedule.name}</div>
                    <div className="text-xs font-mono text-muted-foreground flex items-center gap-1 uppercase">
                      Target: <span className="text-foreground">{schedule.columnId}</span>
                    </div>
                  </div>

                  <div className="md:col-span-1 space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Schedule Rule (CRON)</div>
                    <div className="font-mono bg-secondary px-2 py-1 rounded inline-block text-sm">
                      {schedule.cronExpression}
                    </div>
                  </div>

                  <div className="md:col-span-1 space-y-1 text-sm font-mono">
                    {schedule.nextRunAt && (
                      <div className="flex items-center gap-1.5 text-primary">
                        <Clock className="h-3.5 w-3.5" /> 
                        <span className="text-xs">NEXT: {format(new Date(schedule.nextRunAt), 'MM/dd HH:mm')}</span>
                      </div>
                    )}
                    {schedule.lastRunAt && (
                      <div className="flex items-center gap-1.5 text-muted-foreground mt-1">
                        <Clock className="h-3.5 w-3.5 opacity-50" /> 
                        <span className="text-[10px]">LAST: {format(new Date(schedule.lastRunAt), 'MM/dd HH:mm')}</span>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-1 flex items-center justify-end gap-6 w-full">
                    <div className="flex items-center gap-2">
                      <Label className="text-[10px] font-mono uppercase cursor-pointer" htmlFor={`switch-${schedule.id}`}>
                        {schedule.enabled ? 'ACTIVE' : 'DISABLED'}
                      </Label>
                      <Switch 
                        id={`switch-${schedule.id}`}
                        checked={schedule.enabled} 
                        onCheckedChange={(c) => handleToggle(schedule.id, c)} 
                        disabled={updateSchedule.isPending}
                      />
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDelete(schedule.id)}
                      disabled={deleteSchedule.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
