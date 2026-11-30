"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bus,
  Compass,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Monitor,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { ArrivoLogo } from "@/components/ArrivoLogo";
import { AuthModal } from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";

interface NavbarProps {
  isConnected?: boolean;
  dbMode?: "mongodb" | "memory-fallback";
  bunchingCount?: number;
}

const NAV_ITEMS = [
  { href: "/", label: "Live Campus", icon: MapPin },
  { href: "/board/main-gate", label: "Stop Boards", icon: Monitor },
  { href: "/gates", label: "Gate Fair-Fare", icon: Compass },
  { href: "/driver", label: "Driver Mode", icon: Bus },
  { href: "/admin", label: "Transport Office", icon: LayoutDashboard },
];

export function Navbar({
  isConnected = true,
  bunchingCount = 0,
}: NavbarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: "login" | "signup";
  }>({ open: false, mode: "login" });

  // Passengers cannot access Driver Mode; Drivers get full portal (Driver + Passenger)
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !(item.href === "/driver" && user?.role === "passenger")
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Left: Arrivo Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
            <ArrivoLogo
              size={36}
              className="shrink-0 shadow-xs transition-transform group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Arrivo
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-slate-600">
                  LPU
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 xl:block">
                Predictable Campus Transit
              </p>
            </div>
          </Link>

          {/* Center: Floating Pill Navbar */}
          <nav
            aria-label="Global Screen Navigation"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/90 bg-white/95 p-1 shadow-[0_6px_24px_rgba(15,23,42,0.07)] ring-1 ring-slate-900/5 lg:order-2 lg:w-auto lg:max-w-full"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(
                      item.href.startsWith("/board") ? "/board" : item.href
                    );

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-blue-50/90 text-blue-700 shadow-xs ring-1 ring-blue-200/80"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.href === "/driver" && !user && (
                    <Lock className="h-3 w-3 text-slate-400" />
                  )}
                  {item.href === "/admin" && bunchingCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      {bunchingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right (Just Beside Navbar): Login / Sign Up + Live Status */}
          <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
            {user ? (
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    user.role === "driver"
                      ? "border-teal-200 bg-teal-50 text-teal-800"
                      : "border-blue-200 bg-blue-50 text-blue-800"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span className="max-w-[90px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                  <span className="font-mono text-[10px] opacity-85">
                    {user.role === "driver"
                      ? `Driver #${user.driverId}`
                      : "Passenger"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Log out"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAuthModal({ open: true, mode: "login" })}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModal({ open: true, mode: "signup" })}
                  className="rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
                >
                  Sign up
                </button>
              </div>
            )}

            <div
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                isConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              <span className="hidden sm:inline">
                {isConnected ? "Live" : "Syncing"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export function SafetyFooterNote() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-slate-50/60 py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-700" />
          <span>
            <strong className="font-semibold text-slate-700">
              Arrivo · P05 · Waiting for the Shuttle
            </strong>{" "}
            — Predictable Intra-Campus &amp; Last-Mile Transport Platform
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span>Emergency Transport Desk: +91-1824-517000</span>
          <span className="text-slate-300">|</span>
          <span>Campus Transit Network</span>
        </div>
      </div>
    </footer>
  );
}
