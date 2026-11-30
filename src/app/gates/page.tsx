"use client";

import { useState } from "react";
import {
  Bus,
  Clock,
  Compass,
  IndianRupee,
  Moon,
  PhoneCall,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { Navbar, SafetyFooterNote } from "@/components/Navbar";
import { RickshawBadge } from "@/components/StatusBadges";
import { useTransitStream } from "@/hooks/useTransitStream";
import type { RickshawAvailability } from "@/types/transit";

export default function GatesPage() {
  const { snapshot, isConnected, updateGate } = useTransitStream();
  const [nightModeFare, setNightModeFare] = useState(false);
  const [selectedGateId, setSelectedGateId] = useState("main-gate-nh44");

  const activeGate =
    snapshot?.gates.find((g) => g.gateId === selectedGateId) ||
    snapshot?.gates[0];

  function applyNight(price: number, surchargePct: number) {
    return nightModeFare
      ? Math.round(price * (1 + surchargePct / 100))
      : price;
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar
        isConnected={isConnected}
        dbMode={snapshot?.dbMode}
        bunchingCount={snapshot?.bunchingAlerts.length || 0}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <section className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Compass className="h-3.5 w-3.5" />
              <span>Outside-Gate Last-Mile Transparency</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Campus Gates: E-Rickshaw Availability &amp; Fair-Fare Guide
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Verified standard fare benchmarks and live auto/e-rickshaw queue
              status outside LPU gates — eliminating price guesswork and
              stranding.
            </p>
          </div>

          {/* Day / Night Fare Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setNightModeFare(false)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                !nightModeFare
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              Day (6 AM – 9 PM)
            </button>
            <button
              type="button"
              onClick={() => setNightModeFare(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                nightModeFare
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600"
              }`}
            >
              <Moon className="h-3.5 w-3.5 text-blue-400" />
              Night (+20–25%)
            </button>
          </div>
        </section>

        {!snapshot ? (
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
        ) : (
          <>
            {/* Inside Campus Flat-Fare Card */}
            <section className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
                    <Bus className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                      Inside LPU Campus — Fixed Flat Rate (Any Distance)
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">
                      Golf Carts · Golf Buses · 1 Toy Train
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Wherever you travel inside campus, the intra-campus fare
                      never changes by distance.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Per Person
                    </p>
                    <p className="font-mono text-lg font-extrabold text-blue-700">
                      ₹15
                    </p>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Per Luggage
                    </p>
                    <p className="font-mono text-lg font-extrabold text-slate-900">
                      ₹10
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Gate Overview Cards */}
            <section className="mb-8 grid gap-4 md:grid-cols-3">
              {snapshot.gates.map((gate) => {
                const isSelected = gate.gateId === activeGate?.gateId;
                return (
                  <div
                    key={gate.gateId}
                    onClick={() => setSelectedGateId(gate.gateId)}
                    className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/30 ring-2 ring-blue-100"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        {gate.name}
                      </h2>
                      <RickshawBadge availability={gate.rickshawAvailability} />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {gate.subtitle}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Autos Ready
                        </p>
                        <p className="font-mono text-base font-bold text-slate-900">
                          {gate.activeVehiclesCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Wait Est.
                        </p>
                        <p className="font-mono text-base font-bold text-slate-900">
                          {gate.queueWaitMins}m
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Marshal
                        </p>
                        <p className="text-xs font-bold text-slate-800 mt-1">
                          {gate.marshalOnDuty ? "On Duty" : "Unmanned"}
                        </p>
                      </div>
                    </div>

                    {/* Quick Marshal / Crowd Update */}
                    <div
                      className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] font-semibold text-slate-500">
                        Update Gate Status:
                      </span>
                      <div className="flex gap-1">
                        {(
                          [
                            ["plentiful", "Many"],
                            ["limited", "Few"],
                            ["none", "None"],
                          ] as [RickshawAvailability, string][]
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateGate(gate.gateId, val)}
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                              gate.rickshawAvailability === val
                                ? "bg-slate-900 text-white"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Fair-Fare Reference Table */}
            {activeGate && (
              <section className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        Fair-Fare Reference: {activeGate.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Agree on fare before boarding. Show this card to
                        prevent arbitrary peak surcharges.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      <IndianRupee className="h-3.5 w-3.5" />
                      {nightModeFare ? "Night Tariff Active" : "Standard Day Tariff"}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-3 pr-4">Destination</th>
                          <th className="py-3 px-4">Distance / Time</th>
                          <th className="py-3 px-4">Shared (Per Seat)</th>
                          <th className="py-3 pl-4">Full Auto (Reserved)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeGate.fares.map((fare) => (
                          <tr
                            key={fare.destination}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="py-3.5 pr-4 font-semibold text-slate-900">
                              {fare.destination}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              <span className="font-mono font-semibold text-slate-800">
                                {fare.distanceKm} km
                              </span>{" "}
                              · ~{fare.typicalDurationMins} min
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800">
                                ₹{applyNight(fare.sharedMin, fare.nightSurchargePct)}
                                –₹{applyNight(fare.sharedMax, fare.nightSurchargePct)}
                              </span>
                            </td>
                            <td className="py-3.5 pl-4">
                              <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
                                ₹{applyNight(fare.reservedMin, fare.nightSurchargePct)}
                                –₹{applyNight(fare.reservedMax, fare.nightSurchargePct)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Safety & Boarding Guidelines Card */}
                <aside className="space-y-4 lg:col-span-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <ShieldCheck className="h-5 w-5 text-blue-700" />
                      <span>Safe Gate Boarding Checklist</span>
                    </div>
                    <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
                      <li className="flex items-start gap-2">
                        <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
                        <span>
                          Prefer <strong>shared e-rickshaws</strong> from the
                          lit marshal bay during evening peaks.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
                        <span>
                          Confirm shared vs. reserved rate before stepping
                          outside the gate barrier.
                        </span>
                      </li>
                    </ul>

                    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Gate Security &amp; Transport Helpline
                      </p>
                      <p className="mt-1 flex items-center gap-2 font-mono text-sm font-bold text-slate-900">
                        <PhoneCall className="h-4 w-4 text-emerald-600" />
                        {activeGate.safetyPhone}
                      </p>
                    </div>
                  </div>
                </aside>
              </section>
            )}
          </>
        )}
      </main>

      <SafetyFooterNote />
    </div>
  );
}
