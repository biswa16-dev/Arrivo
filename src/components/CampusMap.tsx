"use client";

import { Users } from "lucide-react";
import { GolfCartIcon } from "@/components/GolfCartIcon";
import type {
  RouteDTO,
  ShuttleDTO,
  StopCrowdSummary,
  StopDTO,
} from "@/types/transit";

interface CampusMapProps {
  stops: StopDTO[];
  routes: RouteDTO[];
  shuttles: ShuttleDTO[];
  stopCrowds: Record<string, StopCrowdSummary>;
  selectedStopId: string;
  activeRouteFilter: string;
  activeVehicleFilter?: string;
  accessibleOnly: boolean;
  onSelectStop: (stopId: string) => void;
  onSelectShuttle?: (shuttle: ShuttleDTO) => void;
}

export function CampusMap({
  stops,
  routes,
  shuttles,
  stopCrowds,
  selectedStopId,
  activeRouteFilter,
  activeVehicleFilter = "all",
  accessibleOnly,
  onSelectStop,
  onSelectShuttle,
}: CampusMapProps) {
  const visibleRoutes =
    activeRouteFilter === "all"
      ? routes
      : routes.filter((r) => r.routeId === activeRouteFilter);

  const visibleShuttles = shuttles.filter((s) => {
    const routeMatch =
      activeRouteFilter === "all" || s.routeId === activeRouteFilter;
    const typeMatch =
      activeVehicleFilter === "all" || s.vehicleType === activeVehicleFilter;
    const accessMatch = !accessibleOnly || s.wheelchairAccessible;
    return routeMatch && typeMatch && accessMatch;
  });

  const crowdStroke: Record<string, string> = {
    low: "#10b981",
    moderate: "#f59e0b",
    crowded: "#ef4444",
  };

  const occupancyFill: Record<string, string> = {
    seats: "#059669",
    standing: "#d97706",
    full: "#dc2626",
    out_of_service: "#64748b",
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Map Top Overlay Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold uppercase tracking-wider text-slate-500">
            LPU Official Site Plan · Live Loops
          </span>
          {routes.map((route) => (
            <span
              key={route.routeId}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: route.colorHex }}
              />
              {route.shortCode}: {route.name}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3 text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-rose-500" />
            Stop Ring = Crowd
          </span>
          {accessibleOnly && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
              <GolfCartIcon className="h-3.5 w-3.5" />
              Easy-Ride Filter
            </span>
          )}
        </div>
      </div>

      {/* LPU Architectural Site Plan SVG */}
      <div className="relative bg-gradient-to-b from-slate-50/40 to-white p-2 sm:p-4">
        <svg
          viewBox="0 0 820 880"
          className="mx-auto h-auto max-h-[640px] w-full select-none"
          role="img"
          aria-label="LPU Campus Site Plan Live Shuttle Map"
        >
          <defs>
            <pattern
              id="lpu-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="1"
              />
            </pattern>
            <filter
              id="soft-shadow"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3"
                floodColor="#0f172a"
                floodOpacity="0.14"
              />
            </filter>
          </defs>

          {/* Crisp White Canvas Grid */}
          <rect width="820" height="880" fill="url(#lpu-grid)" rx="16" />

          {/* North Compass Rose (Left Margin matching LPU Site Plan) */}
          <g transform="translate(68, 355)">
            <circle
              r="22"
              fill="#ffffff"
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <polygon points="0,-14 5,2 0,-2 -5,2" fill="#0f172a" />
            <text
              y="14"
              textAnchor="middle"
              className="fill-slate-600 text-[9px] font-bold tracking-widest"
            >
              N
            </text>
            <text
              y="36"
              textAnchor="middle"
              className="fill-slate-400 text-[8px] font-semibold uppercase tracking-wider"
            >
              SITE PLAN
            </text>
          </g>

          {/* ================= CAMPUS ARCHITECTURAL SECTORS ================= */}

          {/* 1. UPPER-NORTH SECTOR: Blocks 51-55, Gurudwara, Charitable Hospital & Boys Hostels 45-47 */}
          <g>
            {/* Main North-West Campus Zone (51-55 + Gurudwara) */}
            <polygon
              points="40,125 185,48 310,220 205,280 95,210"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            {/* Semicircular Academic Blocks 53, 54, 55 */}
            <path
              d="M 75 150 A 55 55 0 0 1 170 115 L 155 140 A 28 28 0 0 0 103 158 Z"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            <text x="108" y="138" className="fill-slate-600 text-[9px] font-bold font-mono">
              55 · 54 · 53 (Acad 1–3)
            </text>
            {/* Boys Hostel 5 & 6 (51, 52) */}
            <rect
              x="125"
              y="188"
              width="34"
              height="52"
              rx="4"
              transform="rotate(-32 142 214)"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            <text x="130" y="218" className="fill-slate-600 text-[9px] font-bold font-mono">
              52
            </text>
            <rect
              x="162"
              y="222"
              width="34"
              height="44"
              rx="4"
              transform="rotate(-32 179 244)"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            <text x="167" y="247" className="fill-slate-600 text-[9px] font-bold font-mono">
              51
            </text>
            <text
              x="165"
              y="286"
              transform="rotate(-24 165 286)"
              className="fill-slate-500 text-[8.5px] font-bold uppercase tracking-wider"
            >
              Gurudwara
            </text>

            {/* Charitable Hospital (Top North) */}
            <rect
              x="195"
              y="32"
              width="105"
              height="24"
              rx="6"
              fill="#ecfdf5"
              stroke="#a7f3d0"
            />
            <text
              x="247"
              y="47"
              textAnchor="middle"
              className="fill-emerald-800 text-[8.5px] font-bold uppercase"
            >
              Charitable Hospital
            </text>

            {/* North-East Hostel Cluster: 45, 46, 47 (BH 2, 3, 4) */}
            <polygon
              points="285,180 430,115 485,205 340,268"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            <rect
              x="335"
              y="148"
              width="78"
              height="24"
              rx="4"
              transform="rotate(-24 374 160)"
              fill="#ffffff"
              stroke="#94a3b8"
            />
            <text x="366" y="164" className="fill-slate-600 text-[9px] font-bold font-mono">
              47 (BH4)
            </text>
            <rect
              x="345"
              y="206"
              width="42"
              height="26"
              rx="4"
              transform="rotate(-24 366 219)"
              fill="#ffffff"
              stroke="#94a3b8"
            />
            <text x="355" y="222" className="fill-slate-600 text-[9px] font-bold font-mono">
              45
            </text>
            <rect
              x="398"
              y="185"
              width="46"
              height="26"
              rx="4"
              transform="rotate(-24 421 198)"
              fill="#ffffff"
              stroke="#94a3b8"
            />
            <text x="411" y="201" className="fill-slate-600 text-[9px] font-bold font-mono">
              46
            </text>

            {/* 43 Boys Hostel 1 + Hockey & Basketball */}
            <rect
              x="408"
              y="258"
              width="44"
              height="36"
              rx="6"
              transform="rotate(-24 430 276)"
              fill="#ffffff"
              stroke="#94a3b8"
            />
            <text x="422" y="280" className="fill-slate-600 text-[9px] font-bold font-mono">
              43
            </text>
            <rect
              x="468"
              y="222"
              width="76"
              height="48"
              rx="6"
              transform="rotate(-24 506 246)"
              fill="#ecfdf5"
              stroke="#a7f3d0"
            />
            <text
              x="505"
              y="250"
              textAnchor="middle"
              transform="rotate(-24 505 250)"
              className="fill-emerald-800 text-[8.5px] font-bold uppercase"
            >
              Hockey &amp; Courts
            </text>

            {/* 39-42 Staff Residence & STP Neck */}
            <rect
              x="325"
              y="296"
              width="82"
              height="42"
              rx="8"
              transform="rotate(-24 366 317)"
              fill="#f0fdf4"
              stroke="#bbf7d0"
            />
            <text
              x="366"
              y="320"
              textAnchor="middle"
              transform="rotate(-24 366 320)"
              className="fill-emerald-800 text-[8px] font-semibold"
            >
              41–42 Staff Res
            </text>
          </g>

          {/* 2. CENTRAL ACADEMIC WEDGE (Blocks 25-38 + Central Lawn 23-24 + LSB 20 + GH 5-6) */}
          <g>
            {/* Main Central Campus Polygon */}
            <polygon
              points="155,342 365,342 465,425 295,548 250,492"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            {/* Central Green Park (Blocks 19, 23, 24) */}
            <polygon
              points="280,430 405,392 435,442 308,495"
              fill="#ecfdf5"
              stroke="#a7f3d0"
              strokeWidth="1.2"
            />
            <text
              x="360"
              y="445"
              textAnchor="middle"
              className="fill-emerald-800 text-[9px] font-bold"
            >
              23–24 Central Lawn · 19 Audi
            </text>

            {/* Top Row Engineering Wedge: 34, 33, 36, 37, 38 */}
            <rect x="176" y="348" width="175" height="24" rx="4" fill="#ffffff" stroke="#94a3b8" />
            <text x="264" y="364" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">
              34 · 33 · 36 · 35 · 37 · 38 (CSE &amp; Engg)
            </text>

            {/* Middle Row Academic Wedge: 30-32 Admin, 29-25 Engg */}
            <rect x="208" y="382" width="155" height="24" rx="4" fill="#ffffff" stroke="#94a3b8" />
            <text x="285" y="398" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">
              31–30 Admin · 29–25 Engineering
            </text>

            {/* East Wing: 21-22 Girls Hostel 5 & 6 + 20 LSB */}
            <rect
              x="448"
              y="366"
              width="78"
              height="48"
              rx="6"
              transform="rotate(-24 487 390)"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="1.3"
            />
            <text x="486" y="393" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">
              21–22 GH 5–6
            </text>
            <rect
              x="466"
              y="436"
              width="46"
              height="38"
              rx="6"
              transform="rotate(-20 489 455)"
              fill="#ffffff"
              stroke="#94a3b8"
            />
            <text x="488" y="458" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">
              20 LSB
            </text>
          </g>

          {/* 3. LOWER-CENTRAL SPINE: Block 13-14 (West), Mall 15-17, Girls Hostel 1-4 (09-12) */}
          <g>
            {/* West Side: 14 Business & 13 Polytechnic */}
            <rect x="216" y="468" width="32" height="44" rx="4" transform="rotate(-18 232 490)" fill="#ffffff" stroke="#94a3b8" />
            <text x="232" y="494" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">14</text>
            <rect x="228" y="520" width="28" height="24" rx="4" transform="rotate(-18 242 532)" fill="#ffffff" stroke="#94a3b8" />
            <text x="242" y="536" textAnchor="middle" className="fill-slate-700 text-[8.5px] font-bold font-mono">13</text>

            {/* East Side: 17 Mall-II, 15-16 Lovely Mall */}
            <rect x="292" y="502" width="66" height="38" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="325" y="525" textAnchor="middle" className="fill-blue-800 text-[8.5px] font-bold">17 Mall-II</text>
            <rect x="288" y="548" width="94" height="30" rx="5" transform="rotate(-22 335 563)" fill="#ffffff" stroke="#94a3b8" />
            <text x="335" y="566" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">15–16 Lovely Mall</text>

            {/* 09-12 Girls Hostel 1-4 */}
            <rect x="305" y="588" width="95" height="62" rx="8" transform="rotate(-22 352 619)" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="352" y="622" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">09–12 GH 1–4</text>
          </g>

          {/* 4. SOUTH ENTRANCE SECTOR: 05-08 Hospital/Pharmacy, 01-04 Main Gate */}
          <g>
            {/* 06-08 Hospital & Pharmacy */}
            <rect x="218" y="645" width="76" height="46" rx="6" transform="rotate(-22 256 668)" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="256" y="670" textAnchor="middle" className="fill-slate-700 text-[8.5px] font-bold font-mono">06–08 Hospital</text>

            {/* 04 LIT Engineering & 01-03 LIM/Café/Audi */}
            <rect x="275" y="705" width="64" height="48" rx="6" transform="rotate(-22 307 729)" fill="#ffffff" stroke="#94a3b8" />
            <text x="307" y="732" textAnchor="middle" className="fill-slate-700 text-[9px] font-bold font-mono">04 LIT</text>

            <rect x="215" y="768" width="54" height="32" rx="5" transform="rotate(-22 242 784)" fill="#ffffff" stroke="#94a3b8" />
            <text x="242" y="788" textAnchor="middle" className="fill-slate-700 text-[8.5px] font-bold font-mono">01–03</text>

            {/* Main Gate Entrance Plaza */}
            <circle cx="340" cy="792" r="24" fill="#eff6ff" stroke="#bfdbfe" strokeDasharray="4 3" />
          </g>

          {/* 5. EAST BOUNDARY & LAW GATE CORRIDOR */}
          <g>
            <path
              d="M 578 55 L 558 375 L 585 520 L 585 830"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <rect
              x="560"
              y="428"
              width="95"
              height="54"
              rx="10"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeDasharray="4 4"
            />
            <text
              x="607"
              y="482"
              textAnchor="middle"
              className="fill-slate-500 text-[8.5px] font-bold uppercase"
            >
              East Corridor
            </text>
          </g>

          {/* 6. NATIONAL HIGHWAY 1 (NH-1 / NH-44) AT BOTTOM */}
          <g>
            <path
              d="M 35 848 Q 410 826 785 846"
              fill="none"
              stroke="#0f172a"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d="M 35 848 Q 410 826 785 846"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeDasharray="10 8"
            />
            <text
              x="165"
              y="851"
              textAnchor="middle"
              className="fill-white text-[9px] font-bold tracking-wider"
            >
              ← TOWARDS PHAGWARA
            </text>
            <text
              x="410"
              y="842"
              textAnchor="middle"
              className="fill-amber-300 text-[9.5px] font-extrabold tracking-widest"
            >
              NATIONAL HIGHWAY 1 (NH-44)
            </text>
            <text
              x="655"
              y="850"
              textAnchor="middle"
              className="fill-white text-[9px] font-bold tracking-wider"
            >
              TOWARDS JALANDHAR →
            </text>
          </g>

          {/* ================= LIVE SHUTTLE ROUTE POLYLINES ================= */}
          {visibleRoutes.map((route) => {
            const pathData = route.polylinePoints
              .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`)
              .join(" ");
            return (
              <g key={route.routeId}>
                <path
                  d={pathData}
                  fill="none"
                  stroke={route.colorHex}
                  strokeOpacity="0.14"
                  strokeWidth="11"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path
                  d={pathData}
                  fill="none"
                  stroke={route.colorHex}
                  strokeOpacity="0.82"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={
                    route.routeId === "route-amber" ? "8 6" : undefined
                  }
                />
              </g>
            );
          })}

          {/* ================= CAMPUS STOP NODES ================= */}
          {stops.map((stop) => {
            const isSelected = stop.stopId === selectedStopId;
            const crowd = stopCrowds[stop.stopId];
            const ringColor = crowd ? crowdStroke[crowd.level] : "#10b981";
            const dimmed = accessibleOnly && !stop.isAccessible;

            return (
              <g
                key={stop.stopId}
                transform={`translate(${stop.x}, ${stop.y})`}
                onClick={() => onSelectStop(stop.stopId)}
                className="cursor-pointer transition-opacity"
                style={{ opacity: dimmed ? 0.35 : 1 }}
              >
                {crowd?.level === "crowded" && (
                  <circle
                    r="21"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2"
                    className="animate-pulse-ring"
                  />
                )}

                {isSelected && (
                  <circle
                    r="20"
                    fill="#1d4ed8"
                    fillOpacity="0.14"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                  />
                )}

                <circle
                  r="13"
                  fill="#ffffff"
                  stroke={ringColor}
                  strokeWidth="3.2"
                  filter="url(#soft-shadow)"
                />
                <text
                  textAnchor="middle"
                  dy="3.5"
                  className="fill-slate-800 text-[9px] font-bold font-mono"
                >
                  {stop.code}
                </text>

                {/* Stop Name Pill */}
                <g transform="translate(0, 23)">
                  <rect
                    x="-54"
                    y="-8.5"
                    width="108"
                    height="17"
                    rx="5"
                    fill={isSelected ? "#0f172a" : "#ffffff"}
                    stroke={isSelected ? "#0f172a" : "#e2e8f0"}
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    dy="3"
                    className={`text-[9px] font-semibold ${
                      isSelected ? "fill-white" : "fill-slate-700"
                    }`}
                  >
                    {stop.name.length > 19
                      ? `${stop.name.slice(0, 18)}…`
                      : stop.name}
                  </text>
                </g>
              </g>
            );
          })}

          {/* ================= LIVE SHUTTLE MARKERS ================= */}
          {visibleShuttles.map((shuttle) => {
            const route = routes.find((r) => r.routeId === shuttle.routeId);
            const occColor = occupancyFill[shuttle.occupancy] || "#1d4ed8";
            const isBoarding = shuttle.status === "boarding";

            return (
              <g
                key={shuttle.shuttleId}
                transform={`translate(${shuttle.x}, ${shuttle.y})`}
                onClick={() => onSelectShuttle?.(shuttle)}
                className="cursor-pointer transition-all duration-700 ease-linear"
              >
                {isBoarding && (
                  <circle
                    r="23"
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth="2.5"
                    className="animate-pulse-ring"
                  />
                )}
                <g filter="url(#soft-shadow)">
                  {/* Compact Circular Transport Badge */}
                  <circle
                    r="15"
                    fill={isBoarding ? "#0f766e" : "#0f172a"}
                    stroke={route?.colorHex || "#ffffff"}
                    strokeWidth="2.5"
                  />
                  <circle
                    r="13.5"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.85"
                    strokeWidth="1.2"
                  />

                  {/* Small Respective Transport Silhouette Icon */}
                  <g
                    transform="translate(-8.5, -8.5) scale(0.71)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {shuttle.vehicleType === "golf_cart" && (
                      <>
                        <path d="M5 6h11l2 2" />
                        <path d="M7 6v6" />
                        <path d="M15 6l1.5 6" />
                        <path d="M4 12h14l2 2.5V17H4v-5z" />
                        <circle cx="7.5" cy="18" r="1.8" fill="#ffffff" />
                        <circle cx="16.5" cy="18" r="1.8" fill="#ffffff" />
                      </>
                    )}
                    {shuttle.vehicleType === "golf_bus" && (
                      <>
                        <rect x="3" y="5" width="18" height="12" rx="2.5" />
                        <path d="M3 11h18" />
                        <path d="M9 5v6" />
                        <path d="M15 5v6" />
                        <circle cx="7.5" cy="17.5" r="1.8" fill="#ffffff" />
                        <circle cx="16.5" cy="17.5" r="1.8" fill="#ffffff" />
                      </>
                    )}
                    {shuttle.vehicleType === "toy_train" && (
                      <>
                        <path d="M4 15V9h6V6h6v9H4z" />
                        <path d="M6 6v3" />
                        <path d="M18 15l2.5 2H4" />
                        <circle cx="7" cy="18" r="1.7" fill="#ffffff" />
                        <circle cx="12" cy="18" r="1.7" fill="#ffffff" />
                        <circle cx="17" cy="18" r="1.7" fill="#ffffff" />
                      </>
                    )}
                  </g>

                  {/* Occupancy Indicator Dot */}
                  <circle
                    cx="11"
                    cy="-11"
                    r="4"
                    fill={occColor}
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />

                  {/* Tiny Unit Code Tag */}
                  <rect
                    x="-13"
                    y="12"
                    width="26"
                    height="11"
                    rx="3.5"
                    fill={isBoarding ? "#0f766e" : "#ffffff"}
                    stroke={isBoarding ? "#0f766e" : "#cbd5e1"}
                    strokeWidth="0.9"
                  />
                  <text
                    x="0"
                    y="20"
                    textAnchor="middle"
                    className={`text-[7.5px] font-bold font-mono ${
                      isBoarding ? "fill-white" : "fill-slate-800"
                    }`}
                  >
                    {shuttle.shortCode}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Map Bottom Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-2.5 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
            <span className="h-3 w-3 rounded-full bg-teal-700" />
            Waiting for Passengers
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <span className="h-3 w-3 rounded-full bg-slate-900" />
            Moving Live
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Seats
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Standing
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Full
          </span>
        </div>
        <span className="font-semibold text-slate-700">
          7 Golf Carts (GC) · 4 Golf Buses (GB) · 1 Toy Train (TT) · ₹15/person
        </span>
      </div>
    </div>
  );
}
