import { Link, useLocation } from "wouter";
import { Activity, Clock, BarChart3, Database } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Terminal", icon: Activity },
    { href: "/history", label: "Archive", icon: Clock },
    { href: "/stats", label: "Intelligence", icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4 md:px-8 max-w-screen-2xl mx-auto w-full">
        <div className="mr-8 flex items-center space-x-2">
          <Database className="h-5 w-5 text-primary" />
          <span className="font-mono text-sm font-bold tracking-tight uppercase">Research<span className="text-primary">Intel</span></span>
        </div>
        <nav className="flex items-center space-x-6 text-sm font-mono">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors hover:text-primary flex items-center gap-2",
                location === item.href ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              <span className="hidden sm:inline-block">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
