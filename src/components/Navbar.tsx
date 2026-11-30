"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bus,
  Compass,
  LayoutDashboard,
  MapPin,
  Monitor,
  ShieldCheck,
} from "lucide-react";
import { ArrivoLogo } from "@/components/ArrivoLogo";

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

  return (
    <>
      {/* Minimal Clean Top Brand Bar */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-[64px] max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3 group">
            <ArrivoLogo
              size={38}
              className="shrink-0 shadow-xs transition-transform group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Arrivo
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-600">
                  LPU
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                Predictable Campus &amp; Last-Mile Transit
              </p>
            </div>
          </Link>

          <div
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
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
            <span>{isConnected ? "Live" : "Syncing"}</span>
          </div>
        </div>
      </header>

      {/* Persistent Top Floating Navigation Pill (Displayed on Every Screen) */}
      <div className="pointer-events-none sticky top-2.5 z-50 mx-auto mt-2.5 flex w-full justify-center px-3 lg:fixed lg:inset-x-0 lg:top-2.5 lg:mt-0 lg:pl-24">
        <nav
          aria-label="Global Screen Navigation"
          className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.09)] ring-1 ring-slate-900/5 backdrop-blur-xl"
        >
          {NAV_ITEMS.map((item) => {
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
                className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? "bg-blue-50/90 text-blue-700 shadow-xs ring-1 ring-blue-200/80"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
                {item.href === "/admin" && bunchingCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                    {bunchingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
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
          <span>Accessibility-First Campus Transit</span>
        </div>
      </div>
    </footer>
  );
}
