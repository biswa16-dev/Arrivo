"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bus,
  Clock,
  Compass,
  Monitor,
  Users,
} from "lucide-react";
import { GolfCartIcon } from "@/components/GolfCartIcon";
import { Navbar } from "@/components/Navbar";
import {
  CrowdBadge,
  OccupancyBadge,
  VehicleTypeBadge,
} from "@/components/StatusBadges";
import { useTransitStream } from "@/hooks/useTransitStream";

export default function StopBoardPage({
  params,
}: {
  params: Promise<{ stopId: string }>;
}) {
  const { stopId } = use(params);
  const { snapshot, isConnected } = useTransitStream();
  const [clock, setClock] = useState("");

  useEffect(() => {
    const updateClock = () => {
      setClock(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  const stop =
    snapshot?.stops.find((s) => s.stopId === stopId) || snapshot?.stops[0];
  const arrivals = stop ? snapshot?.stopEtas[stop.stopId] || [] : [];
  const crowd = stop ? snapshot?.stopCrowds[stop.stopId] : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        isConnected={isConnected}
        bunchingCount={snapshot?.bunchingAlerts.length || 0}
      />

      {/* High-Contrast Stop Kiosk Top Bar */}
      <div className="mx-auto mt-4 max-w-6xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-2xs">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Campus Map</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 font-mono text-lg font-bold text-white">
                {stop?.code || "--"}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-blue-700">
                    Stop-Side Arrival Board
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isConnected
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {isConnected ? "● LIVE" : "SYNCING"}
                  </span>
                </div>
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {stop?.name || "Loading Stop..."}
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {snapshot && (
              <div className="flex flex-wrap gap-1.5">
                {snapshot.stops.slice(0, 6).map((s) => (
                  <Link
                    key={s.stopId}
                    href={`/board/${s.stopId}`}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                      s.stopId === stop?.stopId
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {s.code}
                  </Link>
                ))}
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Local Time
              </p>
              <p className="font-mono text-xl font-bold text-slate-900">
                {clock || "--:--:--"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-6 py-6">
        {!snapshot || !stop ? (
          <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Arrival Board Table */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Monitor className="h-5 w-5 text-blue-700" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Upcoming Shuttles at {stop.code}
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Auto-updates every 2s
                </span>
              </div>

              {snapshot.bunchingAlerts.length > 0 && (
                <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <p className="text-sm font-medium text-amber-950">
                    {snapshot.bunchingAlerts[0].message}
                  </p>
                </div>
              )}

              {/* Latest Live Driver Broadcasts (Simultaneous Sync from Driver Mode) */}
              {(() => {
                const stopMap: Record<string, string> = {};
                for (const st of snapshot.stops) {
                  stopMap[st.stopId] = st.name.split(" (")[0];
                }
                const broadcasts = [...snapshot.shuttles]
                  .filter((s) => Boolean(s.lastBroadcastAt))
                  .sort(
                    (a, b) =>
                      new Date(b.lastBroadcastAt || 0).getTime() -
                      new Date(a.lastBroadcastAt || 0).getTime()
                  )
                  .slice(0, 3);

                if (broadcasts.length === 0) return null;

                return (
                  <div className="mb-5 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                        ● Latest Driver Live Broadcasts
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        Live from Driver Mode
                      </span>
                    </div>
                    <div className="space-y-2">
                      {broadcasts.map((b, bIdx) => (
                        <div
                          key={b.shuttleId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            {bIdx === 0 && (
                              <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] font-bold text-white">
                                LATEST
                              </span>
                            )}
                            <span className="font-bold text-slate-900">
                              {b.label} ({b.shortCode})
                            </span>
                            <VehicleTypeBadge vehicleType={b.vehicleType} />
                            <span className="text-slate-600">
                              {b.driverName}
                              {b.driverId ? ` (#${b.driverId})` : ""}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {b.inBatteryBay ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                                ⚡ Battery Bay
                              </span>
                            ) : (
                              <span className="rounded-full bg-teal-50 px-2 py-0.5 font-bold text-teal-800">
                                Seeking {b.seekingPassengers ?? 0} passengers
                              </span>
                            )}
                            {b.fromStopId && b.toStopId && (
                              <span className="font-mono text-slate-700">
                                {stopMap[b.fromStopId] || b.fromStopId} →{" "}
                                {stopMap[b.toStopId] || b.toStopId}
                              </span>
                            )}
                            {b.currentStopId && !b.inBatteryBay && (
                              <span className="font-semibold text-emerald-700">
                                Waiting: {stopMap[b.currentStopId] || b.currentStopId}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-3">
                {arrivals.map((arr, idx) => (
                  <div
                    key={`${arr.shuttleId}-${idx}`}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
                      idx === 0
                        ? "border-blue-200 bg-blue-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl font-mono text-xl font-bold text-white shadow-xs"
                        style={{ backgroundColor: arr.routeColor }}
                      >
                        {arr.routeCode}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-slate-900">
                            {arr.routeName}
                          </span>
                          {arr.vehicleType === "golf_cart" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                              <GolfCartIcon className="h-3.5 w-3.5" />
                              Golf Cart
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <Bus className="h-4 w-4 text-slate-500" />
                            {arr.shuttleLabel} ({arr.plateNumber})
                          </span>
                          <VehicleTypeBadge vehicleType={arr.vehicleType} />
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                            ₹{arr.farePerPersonInr}/person · ₹
                            {arr.farePerLuggageInr}/luggage
                          </span>
                          <OccupancyBadge occupancy={arr.occupancy} />
                          {arr.inBatteryBay ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                              ⚡ Battery Bay
                            </span>
                          ) : typeof arr.seekingPassengers === "number" ? (
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                              Seeking {arr.seekingPassengers} seats
                            </span>
                          ) : null}
                          {arr.driverName && (
                            <span className="text-xs text-slate-500">
                              Driver: {arr.driverName}
                              {arr.driverId ? ` (#${arr.driverId})` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-4xl font-extrabold tracking-tight text-slate-900">
                        {arr.etaMins}
                        <span className="ml-1 text-base font-semibold text-slate-500">
                          min
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                        ● Live Telemetry
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Right Sidebar: Platform Crowd & Amenities + Gate Link */}
            <aside className="space-y-6 lg:col-span-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Users className="h-4 w-4 text-blue-700" />
                  <span>Stop Platform Status</span>
                </div>
                <div className="mt-4">
                  {crowd && (
                    <CrowdBadge
                      level={crowd.level}
                      waiting={crowd.estimatedWaiting}
                    />
                  )}
                  <p className="mt-3 text-3xl font-bold text-slate-900 font-mono">
                    ~{crowd?.estimatedWaiting ?? 6}{" "}
                    <span className="text-sm font-sans font-medium text-slate-500">
                      students waiting
                    </span>
                  </p>
                  {crowd?.safetyAdvisory && (
                    <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                      {crowd.safetyAdvisory}
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Stop Amenities
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {stop.amenities.map((a) => (
                      <span
                        key={a}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-4 w-4 text-amber-600" />
                  <span>Campus Advisory</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {snapshot.peakLabel}
                </p>
                <Link
                  href="/gates"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Compass className="h-4 w-4" />
                  <span>View Gate Auto Fair-Fares</span>
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
