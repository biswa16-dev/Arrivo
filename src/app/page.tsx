"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  Footprints,
  IndianRupee,
  MapPin,
  Monitor,
  Navigation,
  Sparkles,
  Users,
} from "lucide-react";
import { CampusMap } from "@/components/CampusMap";
import { GolfCartIcon } from "@/components/GolfCartIcon";
import { Navbar, SafetyFooterNote } from "@/components/Navbar";
import { apiFetch } from "@/lib/apiClient";
import {
  CrowdBadge,
  OccupancyBadge,
  ShuttleStateBadge,
  VehicleTypeBadge,
} from "@/components/StatusBadges";
import { useTransitStream } from "@/hooks/useTransitStream";
import type { CrowdLevel } from "@/types/transit";

interface TripPlanResult {
  directMeters: number;
  walkMins: number;
  rideMins: number | null;
  totalShuttleMins: number | null;
  recommendation: "walk" | "shuttle" | "wait_trailing";
  headline: string;
  subtext: string;
}

export default function HomePage() {
  const { snapshot, isConnected, reportCrowd } = useTransitStream();

  const [selectedStopId, setSelectedStopId] = useState("block-34");
  const [activeRouteFilter, setActiveRouteFilter] = useState("all");
  const [activeVehicleFilter, setActiveVehicleFilter] = useState("all");
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [selectedShuttleId, setSelectedShuttleId] = useState<string | null>(
    null
  );

  const selectedShuttle = useMemo(() => {
    if (!snapshot || !selectedShuttleId) return null;
    return (
      snapshot.shuttles.find((s) => s.shuttleId === selectedShuttleId) || null
    );
  }, [snapshot, selectedShuttleId]);

  const stopNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const st of snapshot?.stops || []) {
      map[st.stopId] = st.name.split(" (")[0];
    }
    return map;
  }, [snapshot]);

  const boardingShuttles = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.shuttles.filter((s) => {
      const typeOk =
        activeVehicleFilter === "all" || s.vehicleType === activeVehicleFilter;
      const routeOk =
        activeRouteFilter === "all" || s.routeId === activeRouteFilter;
      return s.status === "boarding" && typeOk && routeOk;
    });
  }, [snapshot, activeVehicleFilter, activeRouteFilter]);

  const movingShuttles = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.shuttles.filter((s) => {
      const typeOk =
        activeVehicleFilter === "all" || s.vehicleType === activeVehicleFilter;
      const routeOk =
        activeRouteFilter === "all" || s.routeId === activeRouteFilter;
      return s.status !== "boarding" && typeOk && routeOk;
    });
  }, [snapshot, activeVehicleFilter, activeRouteFilter]);

  // Walk vs Wait trip planner state
  const [fromStopId, setFromStopId] = useState("main-gate");
  const [toStopId, setToStopId] = useState("block-34");
  const [tripPlan, setTripPlan] = useState<TripPlanResult | null>(null);
  const [crowdFeedbackMsg, setCrowdFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshot || fromStopId === toStopId) {
      setTripPlan(null);
      return;
    }

    const controller = new AbortController();
    apiFetch(
      `/api/trip-plan?from=${fromStopId}&to=${toStopId}&accessible=${accessibleOnly}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setTripPlan(data);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [snapshot, fromStopId, toStopId, accessibleOnly]);

  const selectedStop = useMemo(() => {
    return (
      snapshot?.stops.find((s) => s.stopId === selectedStopId) ||
      snapshot?.stops[0]
    );
  }, [snapshot, selectedStopId]);

  const stopArrivals = useMemo(() => {
    if (!snapshot || !selectedStop) return [];
    const list = snapshot.stopEtas[selectedStop.stopId] || [];
    return list.filter((a) => {
      const accessOk = !accessibleOnly || a.wheelchairAccessible;
      const typeOk =
        activeVehicleFilter === "all" || a.vehicleType === activeVehicleFilter;
      return accessOk && typeOk;
    });
  }, [snapshot, selectedStop, accessibleOnly, activeVehicleFilter]);

  const selectedCrowd = selectedStop
    ? snapshot?.stopCrowds[selectedStop.stopId]
    : undefined;

  async function handleCrowdSubmit(level: CrowdLevel) {
    if (!selectedStop) return;
    await reportCrowd(selectedStop.stopId, level, "student");
    setCrowdFeedbackMsg(
      `Updated ${selectedStop.code} crowd signal to "${level}"`
    );
    setTimeout(() => setCrowdFeedbackMsg(null), 3000);
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar
        isConnected={isConnected}
        dbMode={snapshot?.dbMode}
        bunchingCount={snapshot?.bunchingAlerts.length || 0}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Top Editorial Header + Peak/Stagger Intelligence */}
        <section className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Intra-Campus &amp; Last-Mile Predictability Aid</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              LPU Live Shuttle &amp; Stop Crowd Radar
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Check real-time shuttle arrival estimates, stop-level crowd
              density, bunching backups, and walk-vs-wait advice before leaving
              your block or hostel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAccessibleOnly((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                accessibleOnly
                  ? "border-blue-600 bg-blue-700 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <GolfCartIcon className="h-4 w-4" />
              <span>Easy-Ride / Low-Effort Mode</span>
            </button>

            <Link
              href="/gates"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>Gate E-Rickshaw Fares</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Live Intelligence Banners (Peak + Bunching + Flat Campus Fare) */}
        {snapshot && (
          <section className="mb-6 grid gap-3 md:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
              <IndianRupee className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                  Flat Intra-Campus Fare
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  ₹15 / person · ₹10 / luggage
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Same flat rate anywhere inside campus — Golf Carts, Golf
                  Buses &amp; 1 Toy Train.
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-3 rounded-2xl border p-4 ${
                snapshot.isPeakWindow
                  ? "border-amber-200 bg-amber-50/70"
                  : "border-slate-200 bg-slate-50/70"
              }`}
            >
              <Clock
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  snapshot.isPeakWindow ? "text-amber-600" : "text-blue-700"
                }`}
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Demand &amp; Stagger Nudge
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {snapshot.peakLabel}
                </p>
              </div>
            </div>

            {snapshot.bunchingAlerts.length > 0 ? (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Bunching Detected ({snapshot.bunchingAlerts.length})
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-800">
                    {snapshot.bunchingAlerts[0].message}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Headway Spacing Optimal
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-800">
                    All active services are maintaining healthy 4–6 min loop
                    intervals.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Main Workspace Split */}
        {!snapshot ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-[460px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50 lg:col-span-7" />
            <div className="h-[460px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50 lg:col-span-5" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Route Filters + Interactive Campus Map */}
            <div className="space-y-4 lg:col-span-7">
              {/* Route & Service Type Filter Bar */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveRouteFilter("all")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      activeRouteFilter === "all"
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    All Loops ({snapshot.shuttles.length})
                  </button>
                  {snapshot.routes.map((r) => (
                    <button
                      key={r.routeId}
                      type="button"
                      onClick={() => setActiveRouteFilter(r.routeId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        activeRouteFilter === r.routeId
                          ? "bg-slate-900 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: r.colorHex }}
                      />
                      {r.shortCode} · {r.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ["all", `All Services (${snapshot.shuttles.length})`],
                      [
                        "golf_cart",
                        `Golf Carts (${
                          snapshot.shuttles.filter(
                            (s) => s.vehicleType === "golf_cart"
                          ).length
                        })`,
                      ],
                      [
                        "golf_bus",
                        `Golf Buses (${
                          snapshot.shuttles.filter(
                            (s) => s.vehicleType === "golf_bus"
                          ).length
                        })`,
                      ],
                      [
                        "toy_train",
                        `Toy Train (${
                          snapshot.shuttles.filter(
                            (s) => s.vehicleType === "toy_train"
                          ).length
                        })`,
                      ],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setActiveVehicleFilter(val)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        activeVehicleFilter === val
                          ? "bg-blue-700 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <CampusMap
                stops={snapshot.stops}
                routes={snapshot.routes}
                shuttles={snapshot.shuttles}
                stopCrowds={snapshot.stopCrowds}
                selectedStopId={selectedStop?.stopId || ""}
                activeRouteFilter={activeRouteFilter}
                activeVehicleFilter={activeVehicleFilter}
                accessibleOnly={accessibleOnly}
                onSelectStop={(id) => {
                  setSelectedStopId(id);
                  setSelectedShuttleId(null);
                }}
                onSelectShuttle={(sh) => setSelectedShuttleId(sh.shuttleId)}
              />

              {/* Selected Shuttle Quick Telemetry Card */}
              {selectedShuttle && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${
                        selectedShuttle.status === "boarding"
                          ? "bg-teal-700"
                          : "bg-slate-900"
                      }`}
                    >
                      {selectedShuttle.vehicleType === "golf_cart" ? (
                        <GolfCartIcon className="h-5 w-5" />
                      ) : (
                        <Bus className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {selectedShuttle.label}
                        </span>
                        <VehicleTypeBadge
                          vehicleType={selectedShuttle.vehicleType}
                        />
                        <ShuttleStateBadge
                          status={selectedShuttle.status}
                          stopName={
                            selectedShuttle.status === "boarding"
                              ? stopNameMap[selectedShuttle.currentStopId || ""]
                              : stopNameMap[selectedShuttle.nextStopId || ""]
                          }
                        />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Driver: {selectedShuttle.driverName} · Live GPS:{" "}
                        <span className="font-mono">
                          {selectedShuttle.lat.toFixed(4)},{" "}
                          {selectedShuttle.lng.toFixed(4)}
                        </span>{" "}
                        · Speed: {selectedShuttle.speedKmph} km/h
                      </p>
                    </div>
                  </div>
                  <OccupancyBadge occupancy={selectedShuttle.occupancy} />
                </div>
              )}

              {/* Quick Stop Pills */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Jump to Campus Stop
                </p>
                <div className="flex flex-wrap gap-2">
                  {snapshot.stops.map((st) => {
                    const crowd = snapshot.stopCrowds[st.stopId];
                    const active = st.stopId === selectedStop?.stopId;
                    return (
                      <button
                        key={st.stopId}
                        type="button"
                        onClick={() => setSelectedStopId(st.stopId)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                          active
                            ? "border-blue-700 bg-blue-700 text-white shadow-xs"
                            : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            crowd?.level === "crowded"
                              ? "bg-rose-500"
                              : crowd?.level === "moderate"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                        />
                        <span className="font-mono font-bold">{st.code}</span>
                        <span>{st.name.split(" (")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Stop Live Arrivals, Crowd Check-In & Walk vs Wait */}
            <div className="space-y-5 lg:col-span-5">
              {/* Stop Arrival Board Card */}
              {selectedStop && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {selectedStop.code}
                        </span>
                        <h2 className="text-lg font-bold text-slate-900">
                          {selectedStop.name}
                        </h2>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {selectedCrowd && (
                          <CrowdBadge
                            level={selectedCrowd.level}
                            waiting={selectedCrowd.estimatedWaiting}
                          />
                        )}
                        {selectedStop.isAccessible && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                            <GolfCartIcon className="h-3.5 w-3.5" />
                            Golf Cart Bay
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      href={`/board/${selectedStop.stopId}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Monitor className="h-3.5 w-3.5 text-blue-700" />
                      <span>Kiosk Board</span>
                    </Link>
                  </div>

                  {/* Safety Advisory if stop is crowded */}
                  {selectedCrowd?.safetyAdvisory && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span className="font-medium">
                        {selectedCrowd.safetyAdvisory}
                      </span>
                    </div>
                  )}

                  {/* Upcoming Shuttles List */}
                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <span>Next Arrivals</span>
                      <span>ETA &amp; Load</span>
                    </div>

                    {stopArrivals.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                        No matching shuttles currently active for this filter.
                      </div>
                    ) : (
                      stopArrivals.map((arr) => (
                        <div
                          key={`${arr.shuttleId}-${arr.routeId}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/50 p-3 transition-colors hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold text-white"
                                style={{ backgroundColor: arr.routeColor }}
                              >
                                {arr.routeCode}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {arr.shuttleLabel}
                              </span>
                              <VehicleTypeBadge vehicleType={arr.vehicleType} />
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                                ₹{arr.farePerPersonInr}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <OccupancyBadge occupancy={arr.occupancy} />
                              {arr.isBunchingLead &&
                                arr.occupancy === "full" &&
                                arr.trailingBackupMins && (
                                  <span className="text-[11px] font-semibold text-blue-700">
                                    Backup in ~{arr.trailingBackupMins}m
                                  </span>
                                )}
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="font-mono text-2xl font-bold tracking-tight text-slate-900">
                              {arr.etaMins}
                              <span className="ml-0.5 text-xs font-semibold text-slate-500">
                                min
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-emerald-700">
                              ● {arr.confidence === "live" ? "Live GPS" : "Sched"}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* One-Tap Crowd Check-In */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <Users className="h-3.5 w-3.5 text-blue-700" />
                        Report Stop Crowd Now
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Auto-expires in 10m
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleCrowdSubmit("low")}
                        className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-2 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        Low (&lt;10)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCrowdSubmit("moderate")}
                        className="rounded-xl border border-amber-200 bg-amber-50/80 px-2 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                      >
                        Moderate (10–25)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCrowdSubmit("crowded")}
                        className="rounded-xl border border-rose-200 bg-rose-50/80 px-2 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
                      >
                        Crowded (25+)
                      </button>
                    </div>

                    {crowdFeedbackMsg && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        ✓ {crowdFeedbackMsg}
                      </p>
                    )}
                  </div>
                </section>
              )}

              {/* Walk vs Wait Smart Trip Planner */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-blue-700" />
                    <h3 className="text-base font-bold text-slate-900">
                      Walk vs. Wait Decision Aid
                    </h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    Smart Nudge
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      From Stop
                    </label>
                    <select
                      value={fromStopId}
                      onChange={(e) => setFromStopId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          {s.code} · {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      To Destination
                    </label>
                    <select
                      value={toStopId}
                      onChange={(e) => setToStopId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          {s.code} · {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {fromStopId === toStopId ? (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    Select two different stops to compare walking vs. shuttle.
                  </p>
                ) : tripPlan ? (
                  <div
                    className={`mt-4 rounded-xl border p-4 ${
                      tripPlan.recommendation === "walk"
                        ? "border-teal-200 bg-teal-50/70"
                        : tripPlan.recommendation === "wait_trailing"
                        ? "border-amber-200 bg-amber-50/70"
                        : "border-blue-200 bg-blue-50/70"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg bg-white p-2 shadow-xs">
                        {tripPlan.recommendation === "walk" ? (
                          <Footprints className="h-4 w-4 text-teal-700" />
                        ) : (
                          <Bus className="h-4 w-4 text-blue-700" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {tripPlan.headline}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {tripPlan.subtext}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-[11px] font-semibold text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {tripPlan.directMeters}m
                          </span>
                          <span>Walk: {tripPlan.walkMins}m</span>
                          {tripPlan.totalShuttleMins !== null && (
                            <span>Shuttle Total: {tripPlan.totalShuttleMins}m</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>
            </div>
          </div>
        )}

        {/* Live Fleet Tracker: Latest Driver Broadcast + Waiting vs. On the Move */}
        {snapshot && (
          <div className="mt-8 space-y-6">
            {(() => {
              const latestBroadcasts = [...snapshot.shuttles]
                .filter((s) => Boolean(s.lastBroadcastAt))
                .sort(
                  (a, b) =>
                    new Date(b.lastBroadcastAt || 0).getTime() -
                    new Date(a.lastBroadcastAt || 0).getTime()
                );
              const latest = latestBroadcasts[0];
              if (!latest) return null;
              return (
                <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-700 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                        ● Latest Driver Live Broadcast
                      </span>
                      <span className="font-bold text-slate-900">
                        {latest.label} ({latest.shortCode})
                      </span>
                      <VehicleTypeBadge vehicleType={latest.vehicleType} />
                      <span className="text-xs font-semibold text-slate-700">
                        Driver: {latest.driverName}{" "}
                        {latest.driverId && (
                          <span className="font-mono text-blue-800">
                            #{latest.driverId}
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {latest.inBatteryBay ? (
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-bold text-amber-900">
                          ⚡ In Battery Bay
                        </span>
                      ) : (
                        <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-bold text-teal-800">
                          Seeking {latest.seekingPassengers ?? 0} passengers
                        </span>
                      )}
                      {latest.fromStopId && latest.toStopId && (
                        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-semibold text-slate-700">
                          {stopNameMap[latest.fromStopId] || latest.fromStopId}{" "}
                          → {stopNameMap[latest.toStopId] || latest.toStopId}
                        </span>
                      )}
                      {latest.currentStopId && !latest.inBatteryBay && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                          Waiting at{" "}
                          {stopNameMap[latest.currentStopId] ||
                            latest.currentStopId}
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="grid gap-6 lg:grid-cols-12">
              {/* Waiting for Passengers Now */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/30 p-5 shadow-xs lg:col-span-5">
                <div className="mb-4 flex items-center justify-between border-b border-teal-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-600 animate-pulse" />
                    <h2 className="text-base font-bold text-slate-900">
                      Waiting for Passengers Now ({boardingShuttles.length})
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-teal-800">
                    Boardable Right Now
                  </span>
                </div>

                {boardingShuttles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-teal-200 bg-white p-5 text-center text-xs text-slate-500">
                    All vehicles are currently moving between stops — watch the
                    live locations on the right.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {boardingShuttles.map((sh) => {
                      const stopLabel =
                        stopNameMap[sh.currentStopId || ""] || "Campus Stop";
                      return (
                        <div
                          key={sh.shuttleId}
                          onClick={() => {
                            if (sh.currentStopId)
                              setSelectedStopId(sh.currentStopId);
                            setSelectedShuttleId(sh.shuttleId);
                          }}
                          className="cursor-pointer rounded-xl border border-teal-200 bg-white p-4 shadow-2xs transition hover:border-teal-400"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-teal-700 px-2 py-0.5 font-mono text-xs font-bold text-white">
                                {sh.shortCode}
                              </span>
                              <span className="font-bold text-slate-900">
                                {sh.label}
                              </span>
                              <VehicleTypeBadge vehicleType={sh.vehicleType} />
                            </div>
                            <OccupancyBadge occupancy={sh.occupancy} />
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-teal-800">
                              ● Waiting at {stopLabel}
                            </span>
                            <span className="font-mono font-semibold text-slate-700">
                              Seeking {sh.seekingPassengers ?? 4} seats
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span>
                              Driver: {sh.driverName}
                              {sh.driverId ? ` (#${sh.driverId})` : ""}
                            </span>
                            <span className="font-mono">
                              {sh.fromStopId && sh.toStopId
                                ? `${stopNameMap[sh.fromStopId] || sh.fromStopId} → ${stopNameMap[sh.toStopId] || sh.toStopId}`
                                : `Next → ${stopNameMap[sh.nextStopId || ""] || "Loop"}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Other Shuttles Live Locations */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-blue-700" />
                    <h2 className="text-base font-bold text-slate-900">
                      Live Moving Vehicle Locations ({movingShuttles.length})
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500">
                    Real-time GPS &amp; driver status
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {movingShuttles.map((sh) => {
                    const route = snapshot.routes.find(
                      (r) => r.routeId === sh.routeId
                    );
                    return (
                      <div
                        key={sh.shuttleId}
                        onClick={() => setSelectedShuttleId(sh.shuttleId)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-blue-300 hover:bg-white"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold text-white"
                              style={{
                                backgroundColor: route?.colorHex || "#1d4ed8",
                              }}
                            >
                              {sh.shortCode}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {sh.label}
                            </span>
                          </div>
                          <OccupancyBadge occupancy={sh.occupancy} />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <VehicleTypeBadge vehicleType={sh.vehicleType} />
                          <ShuttleStateBadge
                            status={sh.status}
                            stopName={stopNameMap[sh.nextStopId || ""]}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                          <span>
                            {sh.driverName}
                            {sh.driverId ? ` (#${sh.driverId})` : ""}
                          </span>
                          <span className="font-semibold text-teal-700">
                            {sh.inBatteryBay
                              ? "Battery Bay"
                              : `Seeking ${sh.seekingPassengers ?? 4}`}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11px] text-slate-600">
                          <span className="font-mono">
                            {sh.fromStopId && sh.toStopId
                              ? `${stopNameMap[sh.fromStopId] || sh.fromStopId} → ${stopNameMap[sh.toStopId] || sh.toStopId}`
                              : `${sh.lat.toFixed(4)}, ${sh.lng.toFixed(4)}`}
                          </span>
                          <span className="font-mono font-semibold text-slate-800">
                            {sh.speedKmph} km/h
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <SafetyFooterNote />
    </div>
  );
}
