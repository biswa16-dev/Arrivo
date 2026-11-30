"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bus,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  Footprints,
  Monitor,
  Navigation,
  Send,
  User,
  Users,
} from "lucide-react";
import { GolfCartIcon } from "@/components/GolfCartIcon";
import { Navbar } from "@/components/Navbar";
import { SearchableStopSelect } from "@/components/SearchableStopSelect";
import {
  CrowdBadge,
  OccupancyBadge,
  VehicleTypeBadge,
} from "@/components/StatusBadges";
import { useTransitStream } from "@/hooks/useTransitStream";
import type { RideRequestDTO } from "@/types/transit";

export default function StopBoardPage({
  params,
}: {
  params: Promise<{ stopId: string }>;
}) {
  const { stopId } = use(params);
  const { snapshot, isConnected, submitRideRequest } = useTransitStream();
  const [clock, setClock] = useState("");

  // Passenger pickup & seat request form state
  const [passengerName, setPassengerName] = useState("");
  const [pickupStopId, setPickupStopId] = useState(stopId);
  const [destinationStopId, setDestinationStopId] = useState(
    stopId === "block-34" ? "main-gate" : "block-34"
  );
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);

  useEffect(() => {
    setPickupStopId(stopId);
    if (destinationStopId === stopId) {
      setDestinationStopId(stopId === "block-34" ? "main-gate" : "block-34");
    }
  }, [stopId, destinationStopId]);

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

  const stopNameMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const s of snapshot?.stops || []) {
      m[s.stopId] = s.name.split(" (")[0];
    }
    return m;
  }, [snapshot]);

  const activeRequest: RideRequestDTO | null = useMemo(() => {
    if (!snapshot || !activeRequestId) return null;
    return (
      (snapshot.rideRequests || []).find((r) => r.id === activeRequestId) ||
      null
    );
  }, [snapshot, activeRequestId]);

  // Compute live availability & nearest waiting referral for the passenger's chosen pickup/seats
  const pickupGuidance = useMemo(() => {
    if (!snapshot) return null;
    const pickupStop = snapshot.stops.find((s) => s.stopId === pickupStopId);
    if (!pickupStop) return null;

    const evalSeats = activeRequest?.seatsRequested || seatsRequested;
    const evalPickup = activeRequest?.pickupStopId || pickupStopId;
    const evalStop =
      snapshot.stops.find((s) => s.stopId === evalPickup) || pickupStop;

    // 1. Vehicles already waiting at evalPickup with seats
    const waitingHere = snapshot.shuttles.filter(
      (sh) =>
        sh.status === "boarding" &&
        sh.currentStopId === evalStop.stopId &&
        !sh.inBatteryBay &&
        sh.occupancy !== "full" &&
        (sh.seekingPassengers ?? 4) >= evalSeats
    );

    // 2. Incoming vehicles to evalPickup
    const incomingHere = (snapshot.stopEtas[evalStop.stopId] || []).filter(
      (a) =>
        !a.inBatteryBay &&
        a.occupancy !== "full" &&
        a.occupancy !== "out_of_service" &&
        (a.seekingPassengers ?? 4) >= evalSeats
    );

    const bestWaitEtaMins =
      waitingHere.length > 0
        ? 0
        : incomingHere.length > 0
        ? incomingHere[0].etaMins
        : null;

    // 3. Nearest alternate stop where a shuttle is ALREADY waiting for passengers
    let bestReferral: {
      stopId: string;
      stopCode: string;
      stopName: string;
      shuttleLabel: string;
      shuttleCode: string;
      seatsOpen: number;
      walkMeters: number;
      walkMins: number;
    } | null = null;

    if (waitingHere.length === 0) {
      let shortestWalkM = Infinity;
      for (const sh of snapshot.shuttles) {
        if (
          sh.status !== "boarding" ||
          !sh.currentStopId ||
          sh.currentStopId === evalStop.stopId ||
          sh.inBatteryBay ||
          sh.occupancy === "full" ||
          (sh.seekingPassengers ?? 4) < evalSeats
        ) {
          continue;
        }
        const altStop = snapshot.stops.find(
          (st) => st.stopId === sh.currentStopId
        );
        if (!altStop) continue;

        const meters = Math.round(
          Math.hypot(altStop.x - evalStop.x, altStop.y - evalStop.y) * 1.65
        );
        const walkMins = Math.max(1, Math.round(meters / 75));

        // Refer if within 6 mins walk and saves time vs waiting here
        if (
          meters <= 480 &&
          (bestWaitEtaMins === null || walkMins < bestWaitEtaMins) &&
          meters < shortestWalkM
        ) {
          shortestWalkM = meters;
          bestReferral = {
            stopId: altStop.stopId,
            stopCode: altStop.code,
            stopName: altStop.name.split(" (")[0],
            shuttleLabel: sh.label,
            shuttleCode: sh.shortCode,
            seatsOpen: sh.seekingPassengers ?? 4,
            walkMeters: meters,
            walkMins,
          };
        }
      }
    }

    return {
      evalStop,
      evalSeats,
      waitingHere,
      incomingHere,
      bestWaitEtaMins,
      bestReferral,
    };
  }, [snapshot, pickupStopId, seatsRequested, activeRequest]);

  async function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReqError(null);
    setSubmittingReq(true);
    const res = await submitRideRequest({
      passengerName,
      pickupStopId,
      destinationStopId,
      seatsRequested,
    });
    setSubmittingReq(false);
    if (!res.ok) {
      setReqError(res.error);
      return;
    }
    if (res.request) {
      setActiveRequestId(res.request.id);
    }
  }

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
            {/* Left 8 Cols: Passenger Ride Request + Live Guidance + Arrivals */}
            <div className="space-y-6 lg:col-span-8">
              {/* Passenger Ride & Seat Request Card */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-blue-700" />
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Request Pickup &amp; Check Nearest Waiting Shuttle
                      </h2>
                      <p className="text-xs text-slate-500">
                        Enter your details — notifies all active drivers
                        immediately &amp; finds the fastest pickup option.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleRequestSubmit} className="mt-4 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Passenger Name
                      </label>
                      <div className="relative">
                        <User className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={passengerName}
                          onChange={(e) => setPassengerName(e.target.value)}
                          placeholder="Enter your name"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Seats Needed
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={seatsRequested}
                          onChange={(e) =>
                            setSeatsRequested(
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setSeatsRequested(n)}
                              className={`rounded-xl px-3 py-2 font-mono text-xs font-bold transition ${
                                seatsRequested === n
                                  ? "bg-blue-700 text-white"
                                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              {n} {n === 1 ? "Seat" : "Seats"}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Searchable Pickup & Destination Dropdowns */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SearchableStopSelect
                      label="Pickup Location (Search + Select)"
                      stops={snapshot.stops}
                      value={pickupStopId}
                      onChange={setPickupStopId}
                      placeholder="Search pickup stop (e.g. Gate, Mall, B34)..."
                    />
                    <SearchableStopSelect
                      label="Destination (Search + Select)"
                      stops={snapshot.stops}
                      value={destinationStopId}
                      onChange={setDestinationStopId}
                      placeholder="Search destination stop..."
                    />
                  </div>

                  {reqError && (
                    <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      {reqError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {submittingReq
                      ? "Sending to Drivers..."
                      : "Submit Request & Update Stop Board"}
                  </button>
                </form>

                {/* Live Guidance & Request Status Result */}
                {pickupGuidance && (
                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                    {/* Active Request Live Rapido Status */}
                    {activeRequest && (
                      <div
                        className={`rounded-2xl border p-4 ${
                          activeRequest.status === "accepted"
                            ? "border-emerald-300 bg-emerald-50"
                            : activeRequest.status === "seen"
                            ? "border-blue-200 bg-blue-50/70"
                            : activeRequest.status === "rejected"
                            ? "border-rose-200 bg-rose-50/70"
                            : "border-amber-200 bg-amber-50/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {activeRequest.status === "accepted" ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            ) : activeRequest.status === "seen" ? (
                              <Eye className="h-5 w-5 text-blue-600" />
                            ) : (
                              <Clock className="h-5 w-5 text-amber-600" />
                            )}
                            <span className="text-sm font-bold text-slate-900">
                              Request for {activeRequest.passengerName} (
                              {activeRequest.seatsRequested}{" "}
                              {activeRequest.seatsRequested === 1
                                ? "seat"
                                : "seats"}
                              ):{" "}
                              {stopNameMap[activeRequest.pickupStopId]} →{" "}
                              {stopNameMap[activeRequest.destinationStopId]}
                            </span>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                              activeRequest.status === "accepted"
                                ? "bg-emerald-600 text-white"
                                : activeRequest.status === "seen"
                                ? "bg-blue-700 text-white"
                                : activeRequest.status === "rejected"
                                ? "bg-rose-600 text-white"
                                : "bg-amber-600 text-white"
                            }`}
                          >
                            {activeRequest.status === "accepted"
                              ? `Accepted by ${activeRequest.acceptedByDriverName} (${activeRequest.acceptedByShuttleLabel})`
                              : activeRequest.status === "seen"
                              ? `On Read · Seen by ${
                                  activeRequest.seenByDriverNames?.join(", ") ||
                                  "Driver"
                                }`
                              : activeRequest.status === "rejected"
                              ? "Declined — Check Other Vehicles"
                              : "Sent to All Drivers · Waiting"}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Wait Time Summary at Selected Pickup */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                      {pickupGuidance.waitingHere.length > 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                              ● Ready Now at {pickupGuidance.evalStop.code}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-slate-900">
                              {pickupGuidance.waitingHere[0].label} (
                              {pickupGuidance.waitingHere[0].shortCode}) is
                              already waiting with{" "}
                              {pickupGuidance.waitingHere[0].seekingPassengers ??
                                4}{" "}
                              seats open!
                            </p>
                          </div>
                          <span className="rounded-xl bg-teal-700 px-3 py-1.5 font-mono text-xs font-bold text-white">
                            0 min wait
                          </span>
                        </div>
                      ) : pickupGuidance.incomingHere.length > 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                              Next Suitable Vehicle for{" "}
                              {pickupGuidance.evalSeats}{" "}
                              {pickupGuidance.evalSeats === 1
                                ? "seat"
                                : "seats"}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-slate-900">
                              {pickupGuidance.incomingHere[0].shuttleLabel} (
                              {pickupGuidance.incomingHere[0].routeName})
                              arrives in ~
                              {pickupGuidance.incomingHere[0].etaMins} min
                            </p>
                          </div>
                          <span className="rounded-xl bg-blue-700 px-3 py-1.5 font-mono text-xs font-bold text-white">
                            ~{pickupGuidance.incomingHere[0].etaMins} min
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-slate-600">
                          No incoming shuttle with {pickupGuidance.evalSeats}+
                          free seats at {pickupGuidance.evalStop.code} right
                          now.
                        </p>
                      )}
                    </div>

                    {/* Smart Nearest Alternate Waiting Pickup Referral */}
                    {pickupGuidance.bestReferral && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-300 bg-teal-50 p-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 rounded-xl bg-white p-2 shadow-xs">
                            <Footprints className="h-5 w-5 text-teal-700" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                              Save Waiting Time — Walk to Nearest Waiting
                              Shuttle
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-slate-900">
                              Walk ~{pickupGuidance.bestReferral.walkMins} min (
                              {pickupGuidance.bestReferral.walkMeters}m) to{" "}
                              {pickupGuidance.bestReferral.stopName} (
                              {pickupGuidance.bestReferral.stopCode})
                            </p>
                            <p className="mt-0.5 text-xs text-slate-700">
                              <strong>
                                {pickupGuidance.bestReferral.shuttleLabel} (
                                {pickupGuidance.bestReferral.shuttleCode})
                              </strong>{" "}
                              is already waiting for passengers with{" "}
                              <strong>
                                {pickupGuidance.bestReferral.seatsOpen} seats
                              </strong>{" "}
                              open
                              {pickupGuidance.bestWaitEtaMins !== null
                                ? ` (vs. ${pickupGuidance.bestWaitEtaMins} min wait here)`
                                : ""}
                              .
                            </p>
                          </div>
                        </div>

                        <Link
                          href={`/board/${pickupGuidance.bestReferral.stopId}`}
                          className="shrink-0 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
                        >
                          Switch to {pickupGuidance.bestReferral.stopCode}
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Main Arrival Board Table */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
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

                {/* Latest Live Driver Broadcasts */}
                {(() => {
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
                                  {stopNameMap[b.fromStopId] || b.fromStopId} →{" "}
                                  {stopNameMap[b.toStopId] || b.toStopId}
                                </span>
                              )}
                              {b.currentStopId && !b.inBatteryBay && (
                                <span className="font-semibold text-emerald-700">
                                  Waiting:{" "}
                                  {stopNameMap[b.currentStopId] ||
                                    b.currentStopId}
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
                              {arr.vehicleType === "golf_cart" ? (
                                <GolfCartIcon className="h-4 w-4 text-teal-700" />
                              ) : (
                                <Bus className="h-4 w-4 text-slate-500" />
                              )}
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
            </div>

            {/* Right Sidebar: Active Requests + Platform Crowd + Amenities */}
            <aside className="space-y-6 lg:col-span-4">
              {/* Live Passenger Requests Feed */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Active Passenger Requests
                  </span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                    {(snapshot.rideRequests || []).length}
                  </span>
                </div>

                {(snapshot.rideRequests || []).length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No active pickup requests right now. Submit the form to ping
                    nearby drivers.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {(snapshot.rideRequests || []).slice(0, 5).map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            {r.passengerName} · {r.seatsRequested}{" "}
                            {r.seatsRequested === 1 ? "seat" : "seats"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              r.status === "accepted"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "seen"
                                ? "bg-blue-100 text-blue-800"
                                : r.status === "rejected"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {r.status === "seen" ? "On Read" : r.status}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-slate-600">
                          {stopNameMap[r.pickupStopId] || r.pickupStopId} →{" "}
                          {stopNameMap[r.destinationStopId] ||
                            r.destinationStopId}
                        </p>
                        {r.status === "accepted" && r.acceptedByDriverName && (
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 font-semibold text-emerald-700">
                            <span>✓ {r.acceptedByDriverName}</span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[11px] text-emerald-900">
                              <GolfCartIcon className="h-3.5 w-3.5" />
                              <span>
                                {(r.acceptedByShuttleLabel || "").replace(
                                  /\uFFFD/g,
                                  "·"
                                )}
                              </span>
                            </span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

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
