import { AppLayout } from "@/components/layout/AppLayout";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Controls from "@/pages/controls";
import Cycles from "@/pages/cycles";
import Sensors from "@/pages/sensors";
import Alerts from "@/pages/alerts";
import Schedules from "@/pages/schedules";
import Logs from "@/pages/logs";

const queryClient = new QueryClient();

function Router() {
  return (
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
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppLayout>
            <Router />
          </AppLayout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
