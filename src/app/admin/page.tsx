"use client";

import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  Pause,
  Play,
  Users,
} from "lucide-react";
import { Navbar, SafetyFooterNote } from "@/components/Navbar";
import {
  CrowdBadge,
  OccupancyBadge,
  ShuttleStateBadge,
  VehicleTypeBadge,
} from "@/components/StatusBadges";
import { useTransitStream } from "@/hooks/useTransitStream";

export default function AdminDashboardPage() {
  const {
    snapshot,
    isConnected,
    updateShuttle,
    resolveDriverLog,
    toggleSimulation,
  } = useTransitStream();

  const activeShuttlesCount =
    snapshot?.shuttles.filter((s) => s.status === "active").length || 0;
  const crowdedStopsCount = snapshot
    ? Object.values(snapshot.stopCrowds).filter((c) => c.level === "crowded")
        .length
    : 0;
  const openLogsCount =
    snapshot?.driverLogs.filter((l) => !l.resolved).length || 0;

  return (
    <div className="min-h-screen bg-slate-50/40 text-slate-900">
      <Navbar
        isConnected={isConnected}
        dbMode={snapshot?.dbMode}
        bunchingCount={snapshot?.bunchingAlerts.length || 0}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <section className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
              <LayoutDashboard className="h-3.5 w-3.5 text-blue-700" />
              <span>LPU Transport Office Command</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Fleet Control Tower &amp; Bottleneck Analytics
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor loop headways, resolve bunching, inspect stop-level
              demand peaks, and act on driver constraint logs.
            </p>
          </div>

          {snapshot && (
            <button
              type="button"
              onClick={() => toggleSimulation(!snapshot.simulationRunning)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold shadow-2xs transition ${
                snapshot.simulationRunning
                  ? "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  : "border-blue-700 bg-blue-700 text-white hover:bg-blue-800"
              }`}
            >
              {snapshot.simulationRunning ? (
                <>
                  <Pause className="h-4 w-4 text-amber-600" />
                  <span>Pause Live Telemetry Sim</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Resume Live Telemetry Sim</span>
                </>
              )}
            </button>
          )}
        </section>

        {!snapshot ? (
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : (
          <div className="space-y-6">
            {/* KPI Strip */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Active Fleet
                </p>
                <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                  {activeShuttlesCount}
                  <span className="ml-1 text-sm font-sans font-medium text-slate-500">
                    / {snapshot.shuttles.length} shuttles
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Bunching Alerts
                </p>
                <p
                  className={`mt-2 font-mono text-3xl font-extrabold ${
                    snapshot.bunchingAlerts.length > 0
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }`}
                >
                  {snapshot.bunchingAlerts.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Crowded Stops
                </p>
                <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                  {crowdedStopsCount}
                  <span className="ml-1 text-sm font-sans font-medium text-slate-500">
                    / {snapshot.stops.length} stops
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Open Driver Constraints
                </p>
                <p className="mt-2 font-mono text-3xl font-extrabold text-amber-600">
                  {openLogsCount}
                </p>
              </div>
            </section>

            {/* Fleet Table + Stop Crowd Bar Chart */}
            <section className="grid gap-6 lg:grid-cols-12">
              {/* Live Fleet Control Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bus className="h-5 w-5 text-blue-700" />
                    <h2 className="text-base font-bold text-slate-900">
                      Live Fleet Telemetry &amp; Overrides
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">
                    Real-time fleet state
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-2.5 pr-3">Shuttle</th>
                        <th className="py-2.5 px-3">Live Status &amp; GPS</th>
                        <th className="py-2.5 px-3">Occupancy</th>
                        <th className="py-2.5 px-3">Battery</th>
                        <th className="py-2.5 pl-3 text-right">Dispatch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {snapshot.shuttles.map((s) => {
                        const targetStop = snapshot.stops.find(
                          (st) =>
                            st.stopId ===
                            (s.status === "boarding"
                              ? s.currentStopId
                              : s.nextStopId)
                        );
                        return (
                          <tr
                            key={s.shuttleId}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-slate-900">
                                  {s.label}
                                </p>
                                <VehicleTypeBadge vehicleType={s.vehicleType} />
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {s.driverName} · {s.plateNumber}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <ShuttleStateBadge
                                status={s.status}
                                stopName={targetStop?.name.split(" (")[0]}
                              />
                              <p className="mt-1 font-mono text-[10px] text-slate-400">
                                {s.lat.toFixed(4)}, {s.lng.toFixed(4)} ·{" "}
                                {s.speedKmph} km/h
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <OccupancyBadge occupancy={s.occupancy} />
                            </td>
                            <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                              {s.batteryPct}%
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  updateShuttle(s.shuttleId, {
                                    status:
                                      s.status === "active"
                                        ? "boarding"
                                        : s.status === "boarding"
                                        ? "holding"
                                        : "active",
                                  })
                                }
                                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                                  s.status === "active"
                                    ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                                    : s.status === "boarding"
                                    ? "bg-teal-700 text-white"
                                    : "bg-amber-600 text-white"
                                }`}
                              >
                                {s.status === "active"
                                  ? "Board"
                                  : s.status === "boarding"
                                  ? "Hold"
                                  : "Resume"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Stop Demand Bar Chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
                <div className="mb-4 flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Stop-Level Queue Pressure
                  </h2>
                </div>

                <div className="space-y-3">
                  {snapshot.stops.map((stop) => {
                    const crowd = snapshot.stopCrowds[stop.stopId];
                    const waiting = crowd?.estimatedWaiting ?? 5;
                    const pct = Math.min(100, Math.round((waiting / 40) * 100));
                    const barColor =
                      crowd?.level === "crowded"
                        ? "bg-rose-500"
                        : crowd?.level === "moderate"
                        ? "bg-amber-500"
                        : "bg-emerald-500";

                    return (
                      <div key={stop.stopId}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            <span className="mr-1.5 font-mono text-slate-400">
                              {stop.code}
                            </span>
                            {stop.name.split(" (")[0]}
                          </span>
                          <CrowdBadge
                            level={crowd?.level || "low"}
                            waiting={waiting}
                          />
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Driver Constraint Logs Queue */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-blue-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Driver Constraints &amp; Field Observations
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  Surfaces hidden route &amp; timing pressures
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {snapshot.driverLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${
                      log.resolved
                        ? "border-slate-200 bg-slate-50/70 opacity-75"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            log.severity === "high"
                              ? "bg-rose-100 text-rose-800"
                              : log.severity === "medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {log.issueType.replaceAll("_", " ")}
                        </span>
                        {log.resolved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Open
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 text-sm font-medium text-slate-800">
                        {log.notes}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        Driver: <strong>{log.driverName}</strong> ·{" "}
                        {log.shuttleId.toUpperCase()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => resolveDriverLog(log.id, !log.resolved)}
                      className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                    >
                      {log.resolved ? "Reopen Issue" : "Mark Resolved"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <SafetyFooterNote />
    </div>
  );
}
