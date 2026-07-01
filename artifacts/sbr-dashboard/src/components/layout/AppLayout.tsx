import { Link, useLocation } from "wouter";
import { 
  Activity, 
  AlertTriangle, 
  Calendar, 
  Clock, 
  Crosshair, 
  LayoutDashboard, 
  Settings2,
  SlidersHorizontal,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/controls", label: "Arm Controls", icon: Crosshair },
  { href: "/cycles", label: "Cleaning Cycle", icon: Activity },
  { href: "/sensors", label: "Sensor Array", icon: Settings2 },
  { href: "/alerts", label: "System Alerts", icon: AlertTriangle },
  { href: "/schedules", label: "Schedules", icon: Calendar },
  { href: "/logs", label: "Operation Logs", icon: Clock },
  { href: "/column-config", label: "Column Config", icon: SlidersHorizontal },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const NavContent = () => (
    <div className="flex flex-col gap-2 p-4 h-full">
      <div className="mb-6 px-2">
        <h1 className="text-lg font-bold tracking-wider text-primary font-mono uppercase">
          SBR STRIPPER
        </h1>
        <p className="text-xs text-muted-foreground font-mono mt-1 tracking-widest">
          UNIT 04 - CORE B
        </p>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className="block">
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={`w-full justify-start font-mono text-sm ${
                  isActive ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon className="mr-3 h-4 w-4" />
                {item.label}
              </Button>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-border pt-4">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs text-muted-foreground font-mono">System Online</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card">
        <div>
          <h1 className="text-sm font-bold text-primary font-mono uppercase tracking-wider">
            SBR STRIPPER
          </h1>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="h-8 w-8">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[240px] p-0 bg-card border-r-border">
            <NavContent />
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 border-r border-border bg-card">
        <NavContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto h-[100dvh]">
        {children}
      </main>
    </div>
  );
}
