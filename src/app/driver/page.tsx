"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  Bus,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  Gauge,
  KeyRound,
  Lock,
  MapPin,
  Navigation,
  PauseCircle,
  PlayCircle,
  Radio,
  Send,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { GolfCartIcon } from "@/components/GolfCartIcon";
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
  VehicleType,
} from "@/types/transit";

export default function DriverPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const {
    snapshot,
    isConnected,
    updateShuttle,
    submitDriverLog,
    respondRideRequest,
  } = useTransitStream();

  // Broadcast form states
  const [vehicleType, setVehicleType] = useState<VehicleType>("golf_cart");
  const [selectedShuttleId, setSelectedShuttleId] = useState("sh-102");
  const [driverName, setDriverName] = useState("");
  const [driverId, setDriverId] = useState("");
  const [seekingPassengers, setSeekingPassengers] = useState<number>(6);
  const [fromStopId, setFromStopId] = useState("main-gate");
  const [toStopId, setToStopId] = useState("block-34");
  const [waitingStopId, setWaitingStopId] = useState("main-gate");
  const [inBatteryBay, setInBatteryBay] = useState(false);
  const [broadcastSavedMsg, setBroadcastSavedMsg] = useState<string | null>(
    null
  );
  const [broadcastErr, setBroadcastErr] = useState<string | null>(null);
  const [broadcasting, setBroadcasting] = useState(false);

  // Constraint log states
  const [issueType, setIssueType] = useState<DriverIssueType>("gate_traffic");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [locationStopId, setLocationStopId] = useState("main-gate");
  const [notes, setNotes] = useState("");
  const [logSubmitting, setLogSubmitting] = useState(false);
  const [logSavedMsg, setLogSavedMsg] = useState<string | null>(null);
  const [logErrMsg, setLogErrMsg] = useState<string | null>(null);

  // Pre-fill authenticated driver's name & 4-digit Driver ID
  useEffect(() => {
    if (user?.role === "driver") {
      setDriverName((prev) => prev || user.name);
      setDriverId((prev) => prev || user.driverId || "");
    }
  }, [user]);

  const vehiclesByType = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.shuttles.filter((s) => s.vehicleType === vehicleType);
  }, [snapshot, vehicleType]);

  // Keep selectedShuttleId synced when vehicleType dropdown changes
  useEffect(() => {
    if (
      vehiclesByType.length > 0 &&
      !vehiclesByType.some((v) => v.shuttleId === selectedShuttleId)
    ) {
      setSelectedShuttleId(vehiclesByType[0].shuttleId);
    }
  }, [vehiclesByType, selectedShuttleId]);

  const shuttle =
    snapshot?.shuttles.find((s) => s.shuttleId === selectedShuttleId) ||
    snapshot?.shuttles[0];

  const route = snapshot?.routes.find((r) => r.routeId === shuttle?.routeId);

  async function handleBroadcastSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!shuttle) return;
    setBroadcastErr(null);

    if (!driverName.trim()) {
      setBroadcastErr("Please enter your driver name.");
      return;
    }
    if (!/^\d{4}$/.test(driverId.trim())) {
      setBroadcastErr("Please enter your 4-digit Driver ID.");
      return;
    }

    setBroadcasting(true);
    const targetStatus: ShuttleStatus = inBatteryBay
      ? "charging"
      : waitingStopId === "moving"
      ? "active"
      : "boarding";

    const ok = await updateShuttle(shuttle.shuttleId, {
      driverName: driverName.trim(),
      driverId: driverId.trim(),
      seekingPassengers: inBatteryBay ? 0 : seekingPassengers,
      fromStopId,
      toStopId,
      inBatteryBay,
      waitingStopId:
        waitingStopId === "moving" ? undefined : waitingStopId,
      status: targetStatus,
      isBroadcast: true,
    });
    setBroadcasting(false);

    if (ok) {
      setBroadcastSavedMsg(
        `Broadcast sent! ${shuttle.label} is now live on Campus Hub & all Stop Boards.`
      );
      setTimeout(() => setBroadcastSavedMsg(null), 5000);
    } else {
      setBroadcastErr("Failed to broadcast update. Check your Driver ID.");
    }
  }

  async function handleOccupancy(occupancy: OccupancyLevel) {
    if (!shuttle) return;
    await updateShuttle(shuttle.shuttleId, { occupancy });
  }

  async function handleStatus(status: ShuttleStatus) {
    if (!shuttle) return;
    await updateShuttle(shuttle.shuttleId, {
      status,
      inBatteryBay: status === "charging",
    });
  }

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!shuttle || !notes.trim()) return;

    setLogSubmitting(true);
    setLogErrMsg(null);
    setLogSavedMsg(null);

    const stopObj = snapshot?.stops.find((s) => s.stopId === locationStopId);
    const stopDisplay = stopObj
      ? `${stopObj.code} · ${stopObj.name}`
      : locationStopId;

    const web3Key =
      process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY ||
      "7d44ee4f-72ed-40d4-add3-e0cb15423c13";

    const [mongoOk, w3Result] = await Promise.all([
      submitDriverLog({
        shuttleId: shuttle.shuttleId,
        issueType,
        severity,
        locationStopId,
        notes: notes.trim(),
      }),
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: web3Key,
          subject: `[Arrivo LPU] Driver Constraint — ${issueType.replaceAll(
            "_",
            " "
          )} (${severity.toUpperCase()})`,
          from_name: `${driverName || shuttle.driverName} (${shuttle.label})`,
          driver_name: driverName || shuttle.driverName,
          driver_id: driverId || shuttle.driverId || "N/A",
          vehicle: `${shuttle.label} (${shuttle.shortCode} · ${shuttle.plateNumber})`,
          constraint_type: issueType.replaceAll("_", " "),
          location_stop: stopDisplay,
          severity: severity.toUpperCase(),
          message: notes.trim(),
          botcheck: "",
        }),
      })
        .then(async (r) => {
          const data = await r.json().catch(() => ({}));
          return Boolean(r.ok && data.success);
        })
        .catch(() => false),
    ]);

    setLogSubmitting(false);

    if (mongoOk || w3Result) {
      setNotes("");
      setLogSavedMsg("Report submitted to Transport Office.");
      setTimeout(() => setLogSavedMsg(null), 5000);
    } else {
      setLogErrMsg("Could not submit constraint report. Please try again.");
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
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Radio className="h-3.5 w-3.5" />
              <span>Driver Live Broadcast &amp; Telemetry</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Driver Portal — Live Route, Seats &amp; Waiting Status
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select your Golf Cart, Golf Bus, or Toy Train, enter your Driver
              ID &amp; trip details, and publish simultaneously to the Live
              Campus &amp; Stop Kiosk Boards.
            </p>
          </div>

          {user?.role === "driver" && (
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                Authenticated Driver
              </p>
              <p className="text-sm font-bold text-slate-900">
                {user.name}{" "}
                <span className="font-mono text-teal-800">
                  #{user.driverId}
                </span>
              </p>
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
                : "Sign in or sign up as a Driver with your 4-digit Driver ID to broadcast your vehicle, route, passenger capacity, and waiting location."}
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
            {/* Left 7 Cols: Driver Live Broadcast Form + Quick Toggles */}
            <div className="space-y-6 lg:col-span-7">
              {/* Primary Live Broadcast Form */}
              <form
                onSubmit={handleBroadcastSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <Radio className="h-5 w-5 text-teal-700" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Broadcast Trip &amp; Waiting Status
                    </h2>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                    Syncs Live to Stop Boards
                  </span>
                </div>

                {/* Step 1: Vehicle Type Dropdown & Vehicle Unit */}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Vehicle Type
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) =>
                        setVehicleType(e.target.value as VehicleType)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      <option value="golf_cart">Golf Cart (7 Units)</option>
                      <option value="golf_bus">Golf Bus (4 Units)</option>
                      <option value="toy_train">Toy Train (1 Unit)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Select Vehicle Unit
                    </label>
                    <select
                      value={shuttle.shuttleId}
                      onChange={(e) => setSelectedShuttleId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      {vehiclesByType.map((v) => (
                        <option key={v.shuttleId} value={v.shuttleId}>
                          {v.shortCode} · {v.label} ({v.plateNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Step 2: Driver Name & 4-Digit Driver ID */}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Driver Name
                    </label>
                    <input
                      type="text"
                      required
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      4-Digit Driver ID
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={driverId}
                      onChange={(e) =>
                        setDriverId(
                          e.target.value.replace(/\D/g, "").slice(0, 4)
                        )
                      }
                      placeholder="e.g. 1001"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm font-bold tracking-widest text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Step 3: Seeking How Many Passengers + Battery Bay Toggle */}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <Users className="h-3.5 w-3.5 text-teal-700" />
                      Seeking Passengers (Seats Open)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={shuttle.capacity}
                        disabled={inBatteryBay}
                        value={inBatteryBay ? 0 : seekingPassengers}
                        onChange={(e) =>
                          setSeekingPassengers(
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-base font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none disabled:opacity-50"
                      />
                      <div className="flex flex-wrap gap-1">
                        {[0, 2, 4, 6, 8].map((n) => (
                          <button
                            key={n}
                            type="button"
                            disabled={inBatteryBay}
                            onClick={() => setSeekingPassengers(n)}
                            className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition disabled:opacity-40 ${
                              !inBatteryBay && seekingPassengers === n
                                ? "bg-teal-700 text-white"
                                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {n === 0 ? "Full" : `+${n}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <BatteryCharging className="h-3.5 w-3.5 text-amber-600" />
                      Battery Bay Status
                    </label>
                    <button
                      type="button"
                      onClick={() => setInBatteryBay((v) => !v)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                        inBatteryBay
                          ? "border-amber-400 bg-amber-50 text-amber-900"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span>
                        {inBatteryBay
                          ? "Yes — Parked in Battery Bay"
                          : "No — Active on Campus"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          inBatteryBay
                            ? "bg-amber-600 text-white"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {inBatteryBay ? "Charging" : "Ready"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Step 4: Moving From -> To & Current Waiting Location */}
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <Navigation className="h-3.5 w-3.5 text-blue-700" />
                      Moving From
                    </label>
                    <select
                      value={fromStopId}
                      onChange={(e) => setFromStopId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          {s.code} · {s.name.split(" (")[0]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <Navigation className="h-3.5 w-3.5 text-teal-700" />
                      Moving To
                    </label>
                    <select
                      value={toStopId}
                      onChange={(e) => setToStopId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          {s.code} · {s.name.split(" (")[0]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-rose-600" />
                      Waiting Location
                    </label>
                    <select
                      value={waitingStopId}
                      onChange={(e) => setWaitingStopId(e.target.value)}
                      disabled={inBatteryBay}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none disabled:opacity-50"
                    >
                      {snapshot.stops.map((s) => (
                        <option key={s.stopId} value={s.stopId}>
                          Waiting at {s.code} ({s.name.split(" (")[0]})
                        </option>
                      ))}
                      <option value="moving">
                        Already Moving (In Transit)
                      </option>
                    </select>
                  </div>
                </div>

                {broadcastErr && (
                  <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {broadcastErr}
                  </p>
                )}

                {broadcastSavedMsg && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{broadcastSavedMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={broadcasting}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60"
                >
                  <Radio className="h-4 w-4" />
                  {broadcasting
                    ? "Broadcasting Live..."
                    : "Submit & Broadcast to Live Campus + Stop Boards"}
                </button>
              </form>

              {/* Vehicle Quick Status & Cabin Controls */}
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
                      Seeking Seats
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-teal-700">
                      {shuttle.seekingPassengers ?? 0}
                    </p>
                  </div>
                </div>

                {/* Big 1-Tap Occupancy Toggles */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Quick Occupancy Override
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {(
                      [
                        ["seats", "Seats Open", "border-emerald-300 bg-emerald-50 text-emerald-900"],
                        ["standing", "Standing", "border-amber-300 bg-amber-50 text-amber-900"],
                        ["full", "Full", "border-rose-300 bg-rose-50 text-rose-900"],
                        ["out_of_service", "Battery Bay", "border-slate-300 bg-slate-100 text-slate-800"],
                      ] as [OccupancyLevel, string, string][]
                    ).map(([occ, label, activeCls]) => {
                      const active = shuttle.occupancy === occ;
                      return (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => handleOccupancy(occ)}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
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
                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleStatus("boarding")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      shuttle.status === "boarding"
                        ? "bg-teal-700 text-white"
                        : "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                    }`}
                  >
                    <Bus className="h-3.5 w-3.5" />
                    Waiting for Passengers
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("active")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      shuttle.status === "active"
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Depart / Moving
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("holding")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      shuttle.status === "holding"
                        ? "bg-amber-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus("charging")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      shuttle.status === "charging"
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <BatteryCharging className="h-3.5 w-3.5" />
                    Battery Bay
                  </button>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Rapido-Style Incoming Passenger Requests + Constraint Log */}
            <div className="space-y-6 lg:col-span-5">
              {/* Incoming Passenger Requests (Rapido-style) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-700" />
                    <h3 className="text-base font-bold text-slate-900">
                      Passenger Ride Requests
                    </h3>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-xs font-bold text-teal-800">
                    {
                      (snapshot.rideRequests || []).filter(
                        (r) => r.status === "pending" || r.status === "seen"
                      ).length
                    }{" "}
                    Open
                  </span>
                </div>

                {(snapshot.rideRequests || []).length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No passenger pickup requests yet. Requests submitted on Stop
                    Boards appear here live.
                  </p>
                ) : (
                  <div className="mt-3 max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                    {(snapshot.rideRequests || []).slice(0, 8).map((reqItem) => {
                      const pickupName =
                        snapshot.stops
                          .find((st) => st.stopId === reqItem.pickupStopId)
                          ?.name.split(" (")[0] || reqItem.pickupStopId;
                      const destName =
                        snapshot.stops
                          .find((st) => st.stopId === reqItem.destinationStopId)
                          ?.name.split(" (")[0] || reqItem.destinationStopId;

                      return (
                        <div
                          key={reqItem.id}
                          className={`rounded-xl border p-3.5 text-xs ${
                            reqItem.status === "accepted"
                              ? "border-emerald-200 bg-emerald-50/50"
                              : reqItem.status === "rejected"
                              ? "border-slate-200 bg-slate-50 opacity-65"
                              : reqItem.status === "seen"
                              ? "border-blue-200 bg-blue-50/40"
                              : "border-amber-200 bg-amber-50/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {reqItem.passengerName} · {reqItem.seatsRequested}{" "}
                              {reqItem.seatsRequested === 1 ? "seat" : "seats"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                reqItem.status === "accepted"
                                  ? "bg-emerald-600 text-white"
                                  : reqItem.status === "seen"
                                  ? "bg-blue-700 text-white"
                                  : reqItem.status === "rejected"
                                  ? "bg-rose-600 text-white"
                                  : "bg-amber-600 text-white"
                              }`}
                            >
                              {reqItem.status === "seen"
                                ? "On Read"
                                : reqItem.status}
                            </span>
                          </div>

                          <p className="mt-1 font-mono text-[11px] font-semibold text-slate-700">
                            {pickupName} → {destName}
                          </p>

                          {reqItem.status === "accepted" ? (
                            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 font-semibold text-emerald-700">
                              <span>
                                ✓ Taken by {reqItem.acceptedByDriverName}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[11px] text-emerald-900">
                                <GolfCartIcon className="h-3.5 w-3.5" />
                                <span>
                                  {(
                                    reqItem.acceptedByShuttleLabel || ""
                                  ).replace(/\uFFFD/g, "·")}
                                </span>
                              </span>
                            </p>
                          ) : (
                            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  respondRideRequest(reqItem.id, {
                                    action: "accept",
                                    driverName:
                                      driverName ||
                                      user.name ||
                                      shuttle.driverName,
                                    driverId:
                                      driverId || user.driverId || "1001",
                                    shuttleId: shuttle.shuttleId,
                                    shuttleLabel: `${shuttle.shortCode} - ${shuttle.label}`,
                                  })
                                }
                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 px-2 py-1.5 text-[11px] font-bold text-white transition hover:bg-teal-800"
                              >
                                <Check className="h-3 w-3" />
                                Take Ride
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  respondRideRequest(reqItem.id, {
                                    action: "seen",
                                    driverName:
                                      driverName ||
                                      user.name ||
                                      shuttle.driverName,
                                    driverId:
                                      driverId || user.driverId || "1001",
                                  })
                                }
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 bg-white px-2 py-1.5 text-[11px] font-bold text-blue-700 transition hover:bg-blue-50"
                              >
                                <Eye className="h-3 w-3" />
                                On Read
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  respondRideRequest(reqItem.id, {
                                    action: "reject",
                                    driverName:
                                      driverName ||
                                      user.name ||
                                      shuttle.driverName,
                                    driverId:
                                      driverId || user.driverId || "1001",
                                  })
                                }
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50"
                              >
                                <X className="h-3 w-3" />
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Driver Constraint Log */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs h-fit">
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
                  disabled={logSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {logSubmitting
                    ? "Submitting report..."
                    : "Submit Constraint Log"}
                </button>

                {logErrMsg && (
                  <p className="text-xs font-semibold text-rose-700">
                    {logErrMsg}
                  </p>
                )}

                {logSavedMsg && (
                  <p className="text-xs font-semibold text-emerald-700">
                    ✓ {logSavedMsg}
                  </p>
                )}
              </form>
              </div>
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
