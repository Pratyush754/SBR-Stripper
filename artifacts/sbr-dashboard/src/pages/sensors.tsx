import { useGetSensorReadings, getGetSensorReadingsQueryKey, useGetSensorHistory, getGetSensorHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Thermometer, Gauge, Droplets, Activity, Zap } from "lucide-react";
import { format } from "date-fns";

export default function Sensors() {
  const { data: latest, isLoading: isLatestLoading } = useGetSensorReadings({ 
    query: { refetchInterval: 3000, queryKey: getGetSensorReadingsQueryKey() } 
  });
  
  const { data: history, isLoading: isHistoryLoading } = useGetSensorHistory({
    query: { refetchInterval: 10000, queryKey: getGetSensorHistoryQueryKey() }
  });

  const chartData = history ? [...history].reverse().map(h => ({
    ...h,
    time: format(new Date(h.recordedAt), "HH:mm"),
  })) : [];

  const ChartWrapper = ({ data, dataKey, color, unit, name }: any) => (
    <div className="h-[250px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis 
            dataKey="time" 
            stroke="hsl(var(--muted-foreground))" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={30}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${val}${unit}`}
          />
          <RechartsTooltip 
            contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "var(--radius)" }}
            itemStyle={{ color: "hsl(var(--foreground))" }}
            labelStyle={{ color: "hsl(var(--muted-foreground))" }}
          />
          <Line 
            type="monotone" 
            dataKey={dataKey} 
            name={name}
            stroke={color} 
            strokeWidth={2} 
            dot={false} 
            activeDot={{ r: 4, fill: color }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-mono tracking-tight text-primary">SENSOR ARRAY</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Live telemetry and historical trends</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
              <Thermometer className="h-3 w-3 text-chart-1" /> Temperature
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {isLatestLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-mono font-bold text-chart-1">{latest?.temperatureC.toFixed(1)}°C</div>
            )}
          </CardContent>
        </Card>
        
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
              <Gauge className="h-3 w-3 text-chart-2" /> Pressure
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {isLatestLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-mono font-bold text-chart-2">{latest?.pressureBar.toFixed(2)} bar</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
              <Droplets className="h-3 w-3 text-chart-3" /> Flow Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {isLatestLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-mono font-bold text-chart-3">{latest?.flowRateLpm.toFixed(1)} L/m</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-chart-4" /> Latex Buildup
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {isLatestLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-mono font-bold text-chart-4">{latest?.latexBuildupPct.toFixed(1)}%</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
              <Zap className="h-3 w-3 text-chart-5" /> Vibration
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {isLatestLoading ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-mono font-bold text-chart-5">{latest?.vibrationMs2.toFixed(2)} m/s²</div>
            )}
          </CardContent>
        </Card>
      </div>

      {isHistoryLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[350px] w-full" />
          <Skeleton className="h-[350px] w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">Temperature & Pressure</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left" stroke="hsl(var(--chart-1))" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--chart-2))" fontSize={10} tickLine={false} axisLine={false} />
                    <RechartsTooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} />
                    <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'var(--font-mono)' }} />
                    <Line yAxisId="left" type="monotone" dataKey="temperatureC" name="Temp (°C)" stroke="hsl(var(--chart-1))" dot={false} isAnimationActive={false} />
                    <Line yAxisId="right" type="monotone" dataKey="pressureBar" name="Pressure (bar)" stroke="hsl(var(--chart-2))" dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">Latex Buildup Risk</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartWrapper data={chartData} dataKey="latexBuildupPct" color="hsl(var(--chart-4))" unit="%" name="Buildup" />
            </CardContent>
          </Card>
          
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">Flow Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartWrapper data={chartData} dataKey="flowRateLpm" color="hsl(var(--chart-3))" unit="L" name="Flow" />
            </CardContent>
          </Card>
          
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-mono text-foreground uppercase tracking-wider">Arm Vibration</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartWrapper data={chartData} dataKey="vibrationMs2" color="hsl(var(--chart-5))" unit="" name="Vibration" />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
