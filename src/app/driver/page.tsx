"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  Bus,
  ClipboardList,
  Gauge,
  KeyRound,
  Lock,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { Navbar, SafetyFooterNote } from "@/components/Navbar";
import {
  OccupancyBadge,
  ShuttleStateBadge,
  VehicleTypeBadge,
} from "@/components/StatusBadges";
import { useAuth } from "@/hooks/useAuth";
import { useTransitStream } from "@/hooks/useTransitStream";
import type {
  DriverIssueType,
  OccupancyLevel,
  ShuttleStatus,
} from "@/types/transit";

export default function DriverPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const {
    snapshot,
    isConnected,
    updateShuttle,
    submitDriverLog,
  } = useTransitStream();

  const [selectedShuttleId, setSelectedShuttleId] = useState("sh-102");
  const [issueType, setIssueType] = useState<DriverIssueType>("gate_traffic");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [locationStopId, setLocationStopId] = useState("main-gate");
  const [notes, setNotes] = useState("");
  const [logSavedMsg, setLogSavedMsg] = useState<string | null>(null);

  const shuttle =
    snapshot?.shuttles.find((s) => s.shuttleId === selectedShuttleId) ||
    snapshot?.shuttles[0];

  const route = snapshot?.routes.find((r) => r.routeId === shuttle?.routeId);

  async function handleOccupancy(occupancy: OccupancyLevel) {
    if (!shuttle) return;
    await updateShuttle(shuttle.shuttleId, { occupancy });
  }

  async function handleStatus(status: ShuttleStatus) {
    if (!shuttle) return;
    await updateShuttle(shuttle.shuttleId, { status });
  }

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!shuttle || !notes.trim()) return;
    const ok = await submitDriverLog({
      shuttleId: shuttle.shuttleId,
      issueType,
      severity,
      locationStopId,
      notes: notes.trim(),
    });
    if (ok) {
      setNotes("");
      setLogSavedMsg("Constraint logged & shared with Transport Office.");
      setTimeout(() => setLogSavedMsg(null), 3500);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900">
      <Navbar
        isConnected={isConnected}
        dbMode={snapshot?.dbMode}
        bunchingCount={snapshot?.bunchingAlerts.length || 0}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <section className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Bus className="h-3.5 w-3.5" />
              <span>Zero-Distraction Driver Companion</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Driver Telemetry &amp; Constraint Log
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Oversized tap controls for drivers — broadcast occupancy,
              boarding state, and surface route pressures.
            </p>
          </div>

          {snapshot && (
            <div className="w-full sm:w-64">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Active Vehicle
              </label>
              <select
                value={shuttle?.shuttleId || ""}
                onChange={(e) => setSelectedShuttleId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 shadow-2xs focus:border-blue-600 focus:outline-none"
              >
                {snapshot.shuttles.map((s) => (
                  <option key={s.shuttleId} value={s.shuttleId}>
                    {s.label} · {s.driverName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>

        {authLoading ? (
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : !user || user.role !== "driver" ? (
          <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              {user?.role === "passenger" ? (
                <ShieldAlert className="h-7 w-7 text-rose-600" />
              ) : (
                <Lock className="h-7 w-7 text-teal-700" />
              )}
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              {user?.role === "passenger"
                ? "Driver Mode Restricted"
                : "Driver Authentication Required"}
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              {user?.role === "passenger"
                ? `You are signed in as a Passenger (${user.email}). Passengers cannot access Driver Mode — only verified campus drivers with a 4-digit Driver ID can open driver controls.`
                : "Sign in or sign up as a Driver with your 4-digit Driver ID to access cabin occupancy, boarding toggles, and constraint logging."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {user?.role === "passenger" ? (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
                  >
                    <KeyRound className="h-4 w-4" />
                    Switch to Driver Account
                  </button>
                  <Link
                    href="/"
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Back to Live Campus
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
                >
                  <KeyRound className="h-4 w-4" />
                  Driver Login / Sign up (4-Digit ID)
                </button>
              )}
            </div>
          </section>
        ) : !snapshot || !shuttle ? (
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 7 Cols: Large Tap Controls */}
            <div className="space-y-6 lg:col-span-7">
              {/* Vehicle Status Summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {route?.name}
                    </p>
                    <h3 className="flex flex-wrap items-center gap-2 text-xl font-bold text-slate-900">
                      <span>{shuttle.label}</span>
                      <VehicleTypeBadge vehicleType={shuttle.vehicleType} />
                      <ShuttleStateBadge
                        status={shuttle.status}
                        stopName={
                          snapshot.stops
                            .find(
                              (st) =>
                                st.stopId ===
                                (shuttle.status === "boarding"
                                  ? shuttle.currentStopId
                                  : shuttle.nextStopId)
                            )
                            ?.name.split(" (")[0]
                        }
                      />
                    </h3>
                  </div>
                  <OccupancyBadge occupancy={shuttle.occupancy} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <Gauge className="h-3.5 w-3.5" />
                      Speed
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                      {shuttle.speedKmph} km/h
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <BatteryCharging className="h-3.5 w-3.5" />
                      Battery
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                      {shuttle.batteryPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Loop Progress
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                      {Math.round(shuttle.progress * 100)}%
                    </p>
                  </div>
                </div>

                {/* Big 1-Tap Occupancy Toggles */}
                <div className="mt-6">
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    1-Tap Cabin Occupancy Broadcast
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ["seats", "Seats Available", "border-emerald-300 bg-emerald-50 text-emerald-900"],
                        ["standing", "Standing Room", "border-amber-300 bg-amber-50 text-amber-900"],
                        ["full", "Full · Skip Stop", "border-rose-300 bg-rose-50 text-rose-900"],
                        ["out_of_service", "Break / Charging", "border-slate-300 bg-slate-100 text-slate-800"],
                      ] as [OccupancyLevel, string, string][]
                    ).map(([occ, label, activeCls]) => {
                      const active = shuttle.occupancy === occ;
                      return (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => handleOccupancy(occ)}
                          className={`rounded-2xl border-2 px-4 py-4 text-left text-sm font-bold transition-all ${
                            active
                              ? `${activeCls} ring-2 ring-slate-900/10`
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vehicle Operational State */}
                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleStatus("boarding")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      shuttle.status === "boarding"
                        ? "bg-teal-700 text-white"
                        : "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                    }`}
                  >
                    <Bus className="h-4 w-4" />
                    Waiting for Passengers
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("active")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      shuttle.status === "active"
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <PlayCircle className="h-4 w-4" />
                    Depart / Moving
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("holding")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      shuttle.status === "holding"
                        ? "bg-amber-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <PauseCircle className="h-4 w-4" />
                    Hold for Headway
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("charging")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      shuttle.status === "charging"
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <BatteryCharging className="h-4 w-4" />
                    Charging Bay
                  </button>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Driver Constraint & Empathy Log */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-blue-700" />
                <h3 className="text-lg font-bold text-slate-900">
                  Log Route / Timing Pressure
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Reports go directly to the Transport Office so schedule &amp;
                infrastructure constraints are addressed.
              </p>

              <form onSubmit={handleLogSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Constraint Type
                  </label>
                  <select
                    value={issueType}
                    onChange={(e) =>
                      setIssueType(e.target.value as DriverIssueType)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                  >
                    <option value="gate_traffic">
                      Gate Traffic / Security Bottleneck
                    </option>
                    <option value="overcrowded_stop">
                      Unsafe Stop Overcrowding
                    </option>
                    <option value="illegal_parking">
                      Blocked Lane / Auto Parking
                    </option>
                    <option value="schedule_pressure">
                      Unrealistic Loop Timing Pressure
                    </option>
                    <option value="charging_window">
                      Battery / Charging Bay Delay
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Location Stop
                    </label>
                    <select
                      value={locationStopId}
                      onChange={(e) => setLocationStopId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          {s.code} · {s.name.split(" (")[0]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Severity
                    </label>
                    <select
                      value={severity}
                      onChange={(e) =>
                        setSeverity(
                          e.target.value as "low" | "medium" | "high"
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Brief Details
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Visitor cars blocking Main Gate entry lane for 5 mins..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  <Send className="h-4 w-4" />
                  Submit Constraint Log
                </button>

                {logSavedMsg && (
                  <p className="text-xs font-semibold text-emerald-700">
                    ✓ {logSavedMsg}
                  </p>
                )}
              </form>
            </div>
          </div>
        )}
      </main>

      <SafetyFooterNote />
      <AuthModal
        open={authModalOpen}
        initialMode="login"
        initialRole="driver"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
