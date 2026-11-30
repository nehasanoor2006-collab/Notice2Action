"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Briefcase,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface AppShellProps {
  mode: "real" | "demo";
  userName?: string;
  userEmail?: string | null;
  onResetDemo?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  mode,
  userName,
  userEmail,
  onResetDemo,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const prefix = mode === "demo" ? "/demo" : "/dashboard";

  const navItems = [
    { label: "Dashboard", href: prefix, icon: LayoutDashboard, exact: true },
    { label: "Analyze Notice", href: `${prefix}/analyze`, icon: FilePlus2 },
    { label: "Opportunities", href: `${prefix}/opportunities`, icon: Briefcase },
    { label: "Profile", href: `${prefix}/profile`, icon: UserCheck },
    { label: "Agent Activity", href: `${prefix}/activity`, icon: Activity },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-5">
      <div>
        <div className="px-3 pb-5">
          <BrandLogo href={prefix} />
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#0B192C] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0B192C]"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-blue-400" : "text-slate-400")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B192C]">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Human-in-the-Loop Safety
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Agent never submits forms or sends emails automatically.
          </p>
        </div>

        {mode === "demo" ? (
          <div className="space-y-2 px-1">
            {onResetDemo && (
              <Button
                variant="secondary"
                size="sm"
                className="w-full justify-start"
                onClick={onResetDemo}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </Button>
            )}
            <Link
              href="/signup"
              className="flex h-9 w-full items-center justify-center rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Create Real Account
            </Link>
          </div>
        ) : (
          <div className="px-1">
            <div className="mb-2.5 px-2">
              <p className="truncate text-xs font-semibold text-[#0B192C]">
                {userName || "Applicant"}
              </p>
              {userEmail && <p className="truncate text-[11px] text-slate-500">{userEmail}</p>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-slate-600 hover:text-rose-700"
              onClick={handleLogout}
              loading={loggingOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {mode === "demo" && (
        <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50/95 px-4 py-2 text-xs text-amber-950 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>
                <strong>DEMO MODE</strong> — Isolated sample workspace (stored locally in your
                browser, never mixed with real user accounts).
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/login" className="font-semibold text-blue-700 hover:underline">
                Sign In to Real Account →
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-[calc(100vh-2.25rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
          <div className={cn("sticky h-screen", mode === "demo" ? "top-9 h-[calc(100vh-2.25rem)]" : "top-0")}>
            {SidebarContent}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 w-64 bg-white shadow-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
              {SidebarContent}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
            <BrandLogo href={prefix} size="sm" />
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
