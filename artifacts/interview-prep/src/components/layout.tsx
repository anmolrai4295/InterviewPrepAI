import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  BookOpen, 
  History, 
  BarChart2, 
  PlusCircle,
  BrainCircuit
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/questions", label: "Question Bank", icon: BookOpen },
    { href: "/sessions", label: "Sessions", icon: History },
    { href: "/stats", label: "Progress", icon: BarChart2 },
  ];

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-sidebar-border bg-sidebar hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <Link href="/" className="flex items-center gap-2 text-primary">
            <BrainCircuit className="h-6 w-6" />
            <span className="font-bold text-lg tracking-tight">PrepAI</span>
          </Link>
        </div>
        
        <div className="p-4">
          <Link href="/sessions/new" className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md font-medium transition-colors mb-6 shadow-sm">
            <PlusCircle className="h-4 w-4" />
            <span>New Session</span>
          </Link>
          
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || 
                              (item.href !== "/" && location.startsWith(item.href));
              
              return (
                <Link key={item.href} href={item.href} 
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="h-16 flex items-center px-4 border-b border-border bg-background md:hidden justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary">
            <BrainCircuit className="h-5 w-5" />
            <span className="font-bold text-base tracking-tight">PrepAI</span>
          </Link>
          <Link href="/sessions/new" className="text-primary p-2">
            <PlusCircle className="h-5 w-5" />
          </Link>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
