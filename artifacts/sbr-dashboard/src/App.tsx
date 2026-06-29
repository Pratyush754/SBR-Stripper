import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { AppLayout } from "@/components/layout/AppLayout";
import Dashboard from "@/pages/dashboard";
import Controls from "@/pages/controls";
import Cycles from "@/pages/cycles";
import Sensors from "@/pages/sensors";
import Alerts from "@/pages/alerts";
import Schedules from "@/pages/schedules";
import Logs from "@/pages/logs";
import NotFound from "@/pages/not-found";
import VideoTemplate from "@/components/video/VideoTemplate";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      retry: 1,
    },
  },
});

function DashboardApp() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/controls" component={Controls} />
        <Route path="/cycles" component={Cycles} />
        <Route path="/sensors" component={Sensors} />
        <Route path="/alerts" component={Alerts} />
        <Route path="/schedules" component={Schedules} />
        <Route path="/logs" component={Logs} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Switch>
        <Route path="/demo" component={VideoTemplate} />
        <Route component={DashboardApp} />
      </Switch>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
