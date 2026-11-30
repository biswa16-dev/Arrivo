import { EventEmitter } from "events";
import { connectDB } from "@/lib/db";
import {
  CrowdReportModel,
  DriverLogModel,
  GateModel,
  RideRequestModel,
  RouteModel,
  ShuttleModel,
  StopModel,
} from "@/models";
import {
  SEED_DRIVER_LOGS,
  SEED_GATES,
  SEED_INITIAL_CROWDS,
  SEED_ROUTES,
  SEED_SHUTTLES,
  SEED_STOPS,
} from "@/lib/seedData";
import type {
  BunchingAlert,
  CrowdLevel,
  DriverIssueType,
  DriverLogDTO,
  GateDTO,
  OccupancyLevel,
  RideRequestDTO,
  RickshawAvailability,
  RouteDTO,
  ShuttleDTO,
  ShuttleStatus,
  StopArrivalETA,
  StopCrowdSummary,
  StopDTO,
  TransitSnapshot,
} from "@/types/transit";

interface MemoryCrowdItem {
  stopId: string;
  level: CrowdLevel;
  estimatedWaiting: number;
  reporterRole: "student" | "marshal" | "driver";
  note: string;
  createdAt: number;
  expiresAt: number;
}

interface EngineState {
  initialized: boolean;
  dbMode: "mongodb" | "memory-fallback";
  simulationRunning: boolean;
  stops: StopDTO[];
  routes: RouteDTO[];
  shuttles: ShuttleDTO[];
  gates: GateDTO[];
  driverLogs: DriverLogDTO[];
  rideRequests: RideRequestDTO[];
  memoryCrowds: MemoryCrowdItem[];
  boardingTicksLeft: Record<string, number>;
  lastBoardedStop: Record<string, string>;
  lastDbSyncAt: number;
  tickerStarted: boolean;
  emitter: EventEmitter;
}

declare global {
  // eslint-disable-next-line no-var
  var _transitEngineState: EngineState | undefined;
  // eslint-disable-next-line no-var
  var _transitTickerTimer: ReturnType<typeof setInterval> | undefined;
  // eslint-disable-next-line no-var
  var _arrivoLiveEmitter: EventEmitter | undefined;
}

const state: EngineState = global._transitEngineState || {
  initialized: false,
  dbMode: "memory-fallback",
  simulationRunning: true,
  stops: [],
  routes: [],
  shuttles: [],
  gates: [],
  driverLogs: [],
  rideRequests: [],
  memoryCrowds: [],
  boardingTicksLeft: {},
  lastBoardedStop: {},
  lastDbSyncAt: 0,
  tickerStarted: false,
  emitter: new EventEmitter(),
};

state.emitter.setMaxListeners(100);
global._transitEngineState = state;

if (!global._arrivoLiveEmitter) {
  global._arrivoLiveEmitter = new EventEmitter();
  global._arrivoLiveEmitter.setMaxListeners(100);
}

function getLiveEmitter(): EventEmitter {
  if (!global._arrivoLiveEmitter) {
    global._arrivoLiveEmitter = new EventEmitter();
    global._arrivoLiveEmitter.setMaxListeners(100);
  }
  return global._arrivoLiveEmitter;
}

function emitLiveSnapshot(snapshot: TransitSnapshot): void {
  getLiveEmitter().emit("snapshot", snapshot);
}

function computePolylinePoint(
  points: { x: number; y: number }[],
  progress: number
): { x: number; y: number; headingDeg: number } {
  if (!points || points.length < 2) {
    return { x: 250, y: 250, headingDeg: 0 };
  }

  const normalized = ((progress % 1) + 1) % 1;
  const segLengths: number[] = [];
  let totalLen = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen === 0) {
    return { x: points[0].x, y: points[0].y, headingDeg: 0 };
  }

  let target = normalized * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (target <= segLen || i === segLengths.length - 1) {
      const ratio = segLen === 0 ? 0 : target / segLen;
      const p1 = points[i];
      const p2 = points[i + 1];
      const x = p1.x + (p2.x - p1.x) * ratio;
      const y = p1.y + (p2.y - p1.y) * ratio;
      const headingDeg =
        (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      return { x, y, headingDeg };
    }
    target -= segLen;
  }

  return { x: points[0].x, y: points[0].y, headingDeg: 0 };
}

function mapXYToLatLng(x: number, y: number): { lat: number; lng: number } {
  const lat = 31.2602 - (y / 880) * 0.008;
  const lng = 75.702 + (x / 820) * 0.012;
  return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
}

/**
 * Finds approximate loop progress (0..1) for a stop on a route polyline.
 */
function getStopProgressOnRoute(stop: StopDTO, route: RouteDTO): number {
  const pts = route.polylinePoints;
  if (pts.length < 2) return 0;

  let bestDist = Infinity;
  let bestProgress = 0;
  let totalLen = 0;
  const segLengths: number[] = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLengths.push(len);
    totalLen += len;
  }

  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;
    const t =
      lenSq === 0
        ? 0
        : Math.max(0, Math.min(1, ((stop.x - p1.x) * dx + (stop.y - p1.y) * dy) / lenSq));
    const projX = p1.x + t * dx;
    const projY = p1.y + t * dy;
    const d = Math.hypot(stop.x - projX, stop.y - projY);
    if (d < bestDist) {
      bestDist = d;
      bestProgress = totalLen === 0 ? 0 : (acc + t * segLengths[i]) / totalLen;
    }
    acc += segLengths[i];
  }

  return bestProgress;
}

export async function ensureInitialized(): Promise<void> {
  if (state.initialized && state.shuttles.length >= SEED_SHUTTLES.length) {
    if (!global._transitTickerTimer) {
      startSimulationTicker();
    }
    return;
  }

  const connected = await connectDB();
  if (connected) {
    state.dbMode = "mongodb";
    const [stopCount, shuttleCount] = await Promise.all([
      StopModel.countDocuments(),
      ShuttleModel.countDocuments(),
    ]);
    if (stopCount === 0) {
      await StopModel.insertMany(SEED_STOPS);
      await RouteModel.insertMany(SEED_ROUTES);
      await ShuttleModel.insertMany(SEED_SHUTTLES);
      await GateModel.insertMany(SEED_GATES);
      await DriverLogModel.insertMany(
        SEED_DRIVER_LOGS.map((l) => ({
          shuttleId: l.shuttleId,
          driverName: l.driverName,
          routeId: l.routeId,
          issueType: l.issueType,
          severity: l.severity,
          locationStopId: l.locationStopId,
          notes: l.notes,
          resolved: l.resolved,
        }))
      );
      const tenMinsFromNow = new Date(Date.now() + 10 * 60_000);
      await CrowdReportModel.insertMany(
        SEED_INITIAL_CROWDS.map((c) => ({
          ...c,
          expiresAt: tenMinsFromNow,
        }))
      );
    } else {
      // Sync stops & routes if coordinates shifted to the LPU Site Plan layout
      const existingMainGate: any = await StopModel.findOne({
        stopId: "main-gate",
      }).lean();
      if (
        (existingMainGate && existingMainGate.x !== 340) ||
        shuttleCount < SEED_SHUTTLES.length
      ) {
        await Promise.all([
          ...SEED_STOPS.map((st) =>
            StopModel.updateOne({ stopId: st.stopId }, { $set: st }, { upsert: true })
          ),
          ...SEED_ROUTES.map((rt) =>
            RouteModel.updateOne({ routeId: rt.routeId }, { $set: rt }, { upsert: true })
          ),
          ...SEED_SHUTTLES.map((sh) =>
            ShuttleModel.updateOne(
              { shuttleId: sh.shuttleId },
              {
                $set: {
                  plateNumber: sh.plateNumber,
                  label: sh.label,
                  shortCode: sh.shortCode,
                  vehicleType: sh.vehicleType,
                  farePerPersonInr: sh.farePerPersonInr,
                  farePerLuggageInr: sh.farePerLuggageInr,
                  capacity: sh.capacity,
                  status: sh.status,
                  speedKmph: sh.speedKmph,
                  currentStopId: sh.currentStopId || "",
                  nextStopId: sh.nextStopId || "",
                  progress: sh.progress,
                  x: sh.x,
                  y: sh.y,
                  lat: sh.lat,
                  lng: sh.lng,
                },
              },
              { upsert: true }
            )
          ),
        ]);
      }
    }

    await reloadFromMongo();
  } else {
    state.dbMode = "memory-fallback";
    state.stops = structuredClone(SEED_STOPS);
    state.routes = structuredClone(SEED_ROUTES);
    state.shuttles = structuredClone(SEED_SHUTTLES);
    state.gates = structuredClone(SEED_GATES);
    state.driverLogs = structuredClone(SEED_DRIVER_LOGS);
    const now = Date.now();
    state.memoryCrowds = SEED_INITIAL_CROWDS.map((c) => ({
      ...c,
      createdAt: now - 60_000,
      expiresAt: now + 9 * 60_000,
    }));
  }

  state.initialized = true;
  startSimulationTicker();
}

async function reloadFromMongo(): Promise<void> {
  const [stops, routes, shuttles, gates, logs, requests] = await Promise.all([
    StopModel.find().lean(),
    RouteModel.find().lean(),
    ShuttleModel.find().lean(),
    GateModel.find().lean(),
    DriverLogModel.find().sort({ createdAt: -1 }).limit(30).lean(),
    RideRequestModel.find({ expiresAt: { $gt: new Date() } })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
  ]);

  state.stops = stops.map((s: any) => ({
    stopId: s.stopId,
    name: s.name,
    code: s.code,
    zone: s.zone,
    x: s.x,
    y: s.y,
    lat: s.lat,
    lng: s.lng,
    isAccessible: Boolean(s.isAccessible),
    hasDigitalBoard: Boolean(s.hasDigitalBoard),
    amenities: s.amenities || [],
  }));

  state.routes = routes.map((r: any) => ({
    routeId: r.routeId,
    name: r.name,
    shortCode: r.shortCode,
    colorHex: r.colorHex,
    description: r.description,
    loopDurationMins: r.loopDurationMins,
    headwayTargetMins: r.headwayTargetMins,
    isActive: Boolean(r.isActive),
    stopOrder: r.stopOrder || [],
    polylinePoints: (r.polylinePoints || []).map((p: any) => ({
      x: p.x,
      y: p.y,
    })),
  }));

  state.shuttles = shuttles.map((sh: any) => ({
    shuttleId: sh.shuttleId,
    plateNumber: sh.plateNumber,
    label: sh.label,
    shortCode: sh.shortCode || sh.label.replace("Shuttle ", "S"),
    vehicleType: sh.vehicleType || "golf_cart",
    farePerPersonInr: sh.farePerPersonInr ?? 15,
    farePerLuggageInr: sh.farePerLuggageInr ?? 10,
    routeId: sh.routeId,
    driverName: sh.driverName,
    driverId: sh.driverId || "1001",
    capacity: sh.capacity,
    wheelchairAccessible: Boolean(sh.wheelchairAccessible),
    occupancy: sh.occupancy,
    status: sh.status,
    seekingPassengers:
      typeof sh.seekingPassengers === "number" ? sh.seekingPassengers : 4,
    fromStopId: sh.fromStopId || "",
    toStopId: sh.toStopId || "",
    inBatteryBay: Boolean(sh.inBatteryBay),
    progress: sh.progress,
    speedKmph: sh.speedKmph,
    batteryPct: sh.batteryPct,
    x: sh.x,
    y: sh.y,
    lat: sh.lat,
    lng: sh.lng,
    headingDeg: sh.headingDeg,
    currentStopId: sh.currentStopId || "",
    nextStopId: sh.nextStopId || "",
    lastBroadcastAt: sh.lastBroadcastAt
      ? new Date(sh.lastBroadcastAt).toISOString()
      : undefined,
    lastPingAt: new Date(sh.lastPingAt || Date.now()).toISOString(),
  }));

  state.gates = gates.map((g: any) => ({
    gateId: g.gateId,
    name: g.name,
    subtitle: g.subtitle,
    connectedStopId: g.connectedStopId,
    rickshawAvailability: g.rickshawAvailability,
    queueWaitMins: g.queueWaitMins,
    activeVehiclesCount: g.activeVehiclesCount,
    marshalOnDuty: Boolean(g.marshalOnDuty),
    safetyPhone: g.safetyPhone,
    updatedAt: new Date(g.updatedAt || Date.now()).toISOString(),
    fares: (g.fares || []).map((f: any) => ({
      destination: f.destination,
      distanceKm: f.distanceKm,
      sharedMin: f.sharedMin,
      sharedMax: f.sharedMax,
      reservedMin: f.reservedMin,
      reservedMax: f.reservedMax,
      nightSurchargePct: f.nightSurchargePct,
      typicalDurationMins: f.typicalDurationMins,
    })),
  }));

  state.driverLogs = logs.map((l: any) => ({
    id: String(l._id),
    shuttleId: l.shuttleId,
    driverName: l.driverName,
    routeId: l.routeId,
    issueType: l.issueType,
    severity: l.severity,
    locationStopId: l.locationStopId || "",
    notes: l.notes,
    resolved: Boolean(l.resolved),
    createdAt: new Date(l.createdAt || Date.now()).toISOString(),
  }));

  state.rideRequests = requests.map((r: any) => ({
    id: String(r._id),
    passengerName: r.passengerName,
    pickupStopId: r.pickupStopId,
    destinationStopId: r.destinationStopId,
    seatsRequested: r.seatsRequested,
    status: r.status,
    acceptedByDriverName: r.acceptedByDriverName || "",
    acceptedByDriverId: r.acceptedByDriverId || "",
    acceptedByShuttleId: r.acceptedByShuttleId || "",
    acceptedByShuttleLabel: r.acceptedByShuttleLabel || "",
    seenByDriverNames: r.seenByDriverNames || [],
    rejectedByDriverIds: r.rejectedByDriverIds || [],
    createdAt: new Date(r.createdAt || Date.now()).toISOString(),
  }));
}

function findNextStopForShuttle(
  shuttle: ShuttleDTO,
  route: RouteDTO
): string {
  let bestStopId = route.stopOrder[0] || "";
  let bestDelta = Infinity;
  for (const sid of route.stopOrder) {
    const st = state.stops.find((s) => s.stopId === sid);
    if (!st) continue;
    let delta = getStopProgressOnRoute(st, route) - shuttle.progress;
    if (delta <= 0.01) delta += 1;
    if (delta < bestDelta) {
      bestDelta = delta;
      bestStopId = sid;
    }
  }
  return bestStopId;
}

function startSimulationTicker(): void {
  if (global._transitTickerTimer) {
    clearInterval(global._transitTickerTimer);
  }
  state.tickerStarted = true;

  // Seed initial boarding dwell timers for vehicles starting in "boarding"
  for (const sh of state.shuttles) {
    if (sh.status === "boarding" && !state.boardingTicksLeft[sh.shuttleId]) {
      state.boardingTicksLeft[sh.shuttleId] = 4;
      if (sh.currentStopId) state.lastBoardedStop[sh.shuttleId] = sh.currentStopId;
    }
  }

  global._transitTickerTimer = setInterval(async () => {
    if (!state.simulationRunning || !state.initialized) return;

    const dtSeconds = 2;
    for (const shuttle of state.shuttles) {
      const route = state.routes.find((r) => r.routeId === shuttle.routeId);
      if (!route) continue;

      if (shuttle.status === "boarding") {
        const left =
          state.boardingTicksLeft[shuttle.shuttleId] ?? 4;
        if (left > 1) {
          state.boardingTicksLeft[shuttle.shuttleId] = left - 1;
          shuttle.speedKmph = 0;
          shuttle.lastPingAt = new Date().toISOString();
          continue;
        }
        // Finish boarding and depart
        shuttle.status = "active";
        shuttle.currentStopId = "";
        shuttle.speedKmph = shuttle.vehicleType === "toy_train" ? 15 : 19;
        shuttle.nextStopId = findNextStopForShuttle(shuttle, route);
      }

      if (shuttle.status !== "active") continue;

      const loopSeconds = route.loopDurationMins * 60;
      const speedFactor = Math.max(12, shuttle.speedKmph) / 18;
      const deltaProgress = (dtSeconds / loopSeconds) * speedFactor;

      shuttle.progress = (shuttle.progress + deltaProgress) % 1;
      const pos = computePolylinePoint(route.polylinePoints, shuttle.progress);
      shuttle.x = Math.round(pos.x * 10) / 10;
      shuttle.y = Math.round(pos.y * 10) / 10;
      shuttle.headingDeg = Math.round(pos.headingDeg);
      const geo = mapXYToLatLng(shuttle.x, shuttle.y);
      shuttle.lat = geo.lat;
      shuttle.lng = geo.lng;
      shuttle.nextStopId = findNextStopForShuttle(shuttle, route);
      shuttle.lastPingAt = new Date().toISOString();

      // Check if shuttle arrived at a route stop to wait for passengers
      for (const sid of route.stopOrder) {
        if (state.lastBoardedStop[shuttle.shuttleId] === sid) continue;
        const stop = state.stops.find((s) => s.stopId === sid);
        if (!stop) continue;
        const dist = Math.hypot(shuttle.x - stop.x, shuttle.y - stop.y);
        if (dist <= 18) {
          shuttle.status = "boarding";
          shuttle.currentStopId = stop.stopId;
          shuttle.x = stop.x;
          shuttle.y = stop.y;
          shuttle.lat = stop.lat;
          shuttle.lng = stop.lng;
          shuttle.speedKmph = 0;
          shuttle.nextStopId = findNextStopForShuttle(shuttle, route);
          state.boardingTicksLeft[shuttle.shuttleId] = 4; // 8s boarding dwell
          state.lastBoardedStop[shuttle.shuttleId] = stop.stopId;
          break;
        }
      }
    }

    // Periodically persist telemetry to MongoDB every 10s
    if (state.dbMode === "mongodb" && Date.now() - state.lastDbSyncAt > 10_000) {
      state.lastDbSyncAt = Date.now();
      Promise.all(
        state.shuttles.map((s) =>
          ShuttleModel.updateOne(
            { shuttleId: s.shuttleId },
            {
              $set: {
                status: s.status,
                speedKmph: s.speedKmph,
                currentStopId: s.currentStopId || "",
                nextStopId: s.nextStopId || "",
                progress: s.progress,
                x: s.x,
                y: s.y,
                lat: s.lat,
                lng: s.lng,
                headingDeg: s.headingDeg,
                lastPingAt: new Date(s.lastPingAt),
              },
            }
          )
        )
      ).catch(() => {});
    }

    const snapshot = await getTransitSnapshot();
    emitLiveSnapshot(snapshot);
  }, 2000);
}

export function subscribeToSnapshots(
  listener: (snapshot: TransitSnapshot) => void
): () => void {
  const emitter = getLiveEmitter();
  emitter.on("snapshot", listener);
  return () => {
    emitter.off("snapshot", listener);
  };
}

function detectPeakWindow(): { isPeakWindow: boolean; peakLabel: string } {
  const hour = new Date().getHours();
  if (hour >= 8 && hour < 10) {
    return {
      isPeakWindow: true,
      peakLabel: "Morning Class Peak (8:30–10:00 AM) — Stagger departures by 10m",
    };
  }
  if (hour >= 12 && hour < 14) {
    return {
      isPeakWindow: true,
      peakLabel: "Midday Lunch Transition — High Uni Mall & Block 34 load",
    };
  }
  if (hour >= 16 && hour < 18) {
    return {
      isPeakWindow: true,
      peakLabel: "Evening Dispersal Peak (4:30–6:00 PM) — Hostels & Gates busy",
    };
  }
  return {
    isPeakWindow: false,
    peakLabel: "Steady Campus Flow — Normal 5–6 min loop headways",
  };
}

function computeBunchingAlerts(): BunchingAlert[] {
  const alerts: BunchingAlert[] = [];

  for (const route of state.routes) {
    const active = state.shuttles
      .filter(
        (s) =>
          s.routeId === route.routeId &&
          (s.status === "active" || s.status === "boarding")
      )
      .sort((a, b) => a.progress - b.progress);

    if (active.length < 2) continue;
    const loopSec = route.loopDurationMins * 60;

    for (let i = 0; i < active.length; i++) {
      const trail = active[i];
      const lead = active[(i + 1) % active.length];
      let gapProgress = lead.progress - trail.progress;
      if (gapProgress < 0) gapProgress += 1;

      const headwaySeconds = Math.round(gapProgress * loopSec);
      if (headwaySeconds < 120) {
        const nextStopId =
          route.stopOrder[
            Math.floor(trail.progress * route.stopOrder.length) %
              route.stopOrder.length
          ];
        const nextStop = state.stops.find((st) => st.stopId === nextStopId);
        const holdSec = Math.max(60, 180 - headwaySeconds);

        alerts.push({
          id: `bunch-${route.routeId}-${lead.shuttleId}-${trail.shuttleId}`,
          routeId: route.routeId,
          routeName: route.name,
          leadShuttleId: lead.shuttleId,
          leadShuttleLabel: lead.label,
          trailShuttleId: trail.shuttleId,
          trailShuttleLabel: trail.label,
          headwaySeconds,
          recommendedHoldSeconds: holdSec,
          nextStopName: nextStop?.name || "Next Stop",
          message: `${lead.label} & ${trail.label} are only ${Math.max(
            1,
            Math.round(headwaySeconds / 60)
          )} min apart on ${route.name}. Hold ${trail.label} for ${Math.round(
            holdSec / 60
          )} min at ${nextStop?.code || "next stop"} to restore spacing.`,
        });
      }
    }
  }

  return alerts;
}

async function getStopCrowdMap(): Promise<Record<string, StopCrowdSummary>> {
  const now = Date.now();
  let items: MemoryCrowdItem[] = [];

  if (state.dbMode === "mongodb") {
    const docs = await CrowdReportModel.find({
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .lean();
    items = docs.map((d: any) => ({
      stopId: d.stopId,
      level: d.level,
      estimatedWaiting: d.estimatedWaiting,
      reporterRole: d.reporterRole,
      note: d.note || "",
      createdAt: new Date(d.createdAt).getTime(),
      expiresAt: new Date(d.expiresAt).getTime(),
    }));
  } else {
    state.memoryCrowds = state.memoryCrowds.filter((c) => c.expiresAt > now);
    items = state.memoryCrowds;
  }

  const map: Record<string, StopCrowdSummary> = {};
  for (const stop of state.stops) {
    const stopReports = items.filter((r) => r.stopId === stop.stopId);
    if (stopReports.length === 0) {
      map[stop.stopId] = {
        stopId: stop.stopId,
        level: stop.zone === "hub" ? "moderate" : "low",
        estimatedWaiting: stop.zone === "hub" ? 11 : 5,
        reportCount: 0,
        lastUpdatedAt: null,
        safetyAdvisory: null,
      };
      continue;
    }

    const scoreMap: Record<CrowdLevel, number> = {
      low: 1,
      moderate: 2,
      crowded: 3,
    };
    const avgScore =
      stopReports.reduce((acc, r) => acc + scoreMap[r.level], 0) /
      stopReports.length;
    const avgWaiting = Math.round(
      stopReports.reduce((acc, r) => acc + r.estimatedWaiting, 0) /
        stopReports.length
    );

    const level: CrowdLevel =
      avgScore >= 2.4 ? "crowded" : avgScore >= 1.5 ? "moderate" : "low";

    map[stop.stopId] = {
      stopId: stop.stopId,
      level,
      estimatedWaiting: avgWaiting,
      reportCount: stopReports.length,
      lastUpdatedAt: new Date(stopReports[0].createdAt).toISOString(),
      safetyAdvisory:
        level === "crowded"
          ? "High platform density — queue in marked lane & check trailing shuttle"
          : null,
    };
  }

  return map;
}

function computeStopEtas(
  bunchingAlerts: BunchingAlert[]
): Record<string, StopArrivalETA[]> {
  const result: Record<string, StopArrivalETA[]> = {};

  for (const stop of state.stops) {
    const arrivals: StopArrivalETA[] = [];

    for (const route of state.routes) {
      if (!route.stopOrder.includes(stop.stopId)) continue;
      const stopProg = getStopProgressOnRoute(stop, route);
      const loopSeconds = route.loopDurationMins * 60;

      const routeShuttles = state.shuttles.filter(
        (s) => s.routeId === route.routeId && s.status !== "maintenance"
      );

      for (const sh of routeShuttles) {
        let delta = stopProg - sh.progress;
        if (delta < 0) delta += 1;
        const speedFactor = sh.status === "active" ? sh.speedKmph / 18 : 0.65;
        const etaSeconds = Math.max(
          20,
          Math.round((delta * loopSeconds) / Math.max(0.4, speedFactor))
        );
        const etaMins = Math.max(1, Math.round(etaSeconds / 60));

        const leadAlert = bunchingAlerts.find(
          (b) => b.leadShuttleId === sh.shuttleId
        );
        const trailAlert = bunchingAlerts.find(
          (b) => b.trailShuttleId === sh.shuttleId
        );

        arrivals.push({
          shuttleId: sh.shuttleId,
          shuttleLabel: sh.label,
          vehicleType: sh.vehicleType,
          farePerPersonInr: sh.farePerPersonInr,
          farePerLuggageInr: sh.farePerLuggageInr,
          plateNumber: sh.plateNumber,
          routeId: route.routeId,
          routeName: route.name,
          routeCode: route.shortCode,
          routeColor: route.colorHex,
          etaMins,
          etaSeconds,
          occupancy: sh.occupancy,
          status: sh.status,
          driverName: sh.driverName,
          driverId: sh.driverId,
          seekingPassengers: sh.seekingPassengers,
          fromStopId: sh.fromStopId,
          toStopId: sh.toStopId,
          inBatteryBay: sh.inBatteryBay,
          currentStopId: sh.currentStopId,
          lastBroadcastAt: sh.lastBroadcastAt,
          wheelchairAccessible: sh.wheelchairAccessible,
          confidence: sh.status === "active" ? "live" : "scheduled",
          isBunchingLead: Boolean(leadAlert),
          isBunchingTrail: Boolean(trailAlert),
          trailingBackupMins: leadAlert
            ? etaMins + Math.max(1, Math.round(leadAlert.headwaySeconds / 60))
            : undefined,
        });
      }
    }

    arrivals.sort((a, b) => a.etaSeconds - b.etaSeconds);
    result[stop.stopId] = arrivals.slice(0, 5);
  }

  return result;
}

async function getLiveRideRequests(): Promise<RideRequestDTO[]> {
  if (state.dbMode === "mongodb") {
    const docs = await RideRequestModel.find({
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();
    state.rideRequests = docs.map((r: any) => ({
      id: String(r._id),
      passengerName: r.passengerName,
      pickupStopId: r.pickupStopId,
      destinationStopId: r.destinationStopId,
      seatsRequested: r.seatsRequested,
      status: r.status,
      acceptedByDriverName: r.acceptedByDriverName || "",
      acceptedByDriverId: r.acceptedByDriverId || "",
      acceptedByShuttleId: r.acceptedByShuttleId || "",
      acceptedByShuttleLabel: String(r.acceptedByShuttleLabel || "").replace(
        /\uFFFD/g,
        "·"
      ),
      seenByDriverNames: r.seenByDriverNames || [],
      rejectedByDriverIds: r.rejectedByDriverIds || [],
      createdAt: new Date(r.createdAt || Date.now()).toISOString(),
    }));
  }
  return Array.isArray(state.rideRequests) ? state.rideRequests : [];
}

export async function getTransitSnapshot(): Promise<TransitSnapshot> {
  await ensureInitialized();
  const bunchingAlerts = computeBunchingAlerts();
  const [stopCrowds, rideRequests] = await Promise.all([
    getStopCrowdMap(),
    getLiveRideRequests(),
  ]);
  const stopEtas = computeStopEtas(bunchingAlerts);
  const peak = detectPeakWindow();

  return {
    dbMode: state.dbMode,
    timestamp: new Date().toISOString(),
    isPeakWindow: peak.isPeakWindow,
    peakLabel: peak.peakLabel,
    simulationRunning: state.simulationRunning,
    stops: state.stops,
    routes: state.routes,
    shuttles: state.shuttles,
    stopEtas,
    stopCrowds,
    bunchingAlerts,
    driverLogs: state.driverLogs,
    gates: state.gates,
    rideRequests,
  };
}

export async function submitCrowdReport(input: {
  stopId: string;
  level: CrowdLevel;
  reporterRole?: "student" | "marshal" | "driver";
  note?: string;
}): Promise<TransitSnapshot> {
  await ensureInitialized();
  const waitMap: Record<CrowdLevel, number> = {
    low: 5,
    moderate: 15,
    crowded: 32,
  };
  const now = Date.now();
  const expiresAt = new Date(now + 10 * 60_000);

  if (state.dbMode === "mongodb") {
    await CrowdReportModel.create({
      stopId: input.stopId,
      level: input.level,
      estimatedWaiting: waitMap[input.level],
      reporterRole: input.reporterRole || "student",
      note: input.note || "",
      expiresAt,
    });
  } else {
    state.memoryCrowds.unshift({
      stopId: input.stopId,
      level: input.level,
      estimatedWaiting: waitMap[input.level],
      reporterRole: input.reporterRole || "student",
      note: input.note || "",
      createdAt: now,
      expiresAt: expiresAt.getTime(),
    });
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export async function updateShuttleState(input: {
  shuttleId: string;
  occupancy?: OccupancyLevel;
  status?: ShuttleStatus;
  speedKmph?: number;
  advanceTick?: boolean;
  driverName?: string;
  driverId?: string;
  seekingPassengers?: number;
  fromStopId?: string;
  toStopId?: string;
  inBatteryBay?: boolean;
  waitingStopId?: string;
  isBroadcast?: boolean;
}): Promise<TransitSnapshot> {
  await ensureInitialized();
  const shuttle = state.shuttles.find((s) => s.shuttleId === input.shuttleId);
  if (shuttle) {
    const route = state.routes.find((r) => r.routeId === shuttle.routeId);
    if (input.driverName) shuttle.driverName = input.driverName.trim();
    if (input.driverId) shuttle.driverId = input.driverId.trim();
    if (typeof input.seekingPassengers === "number") {
      shuttle.seekingPassengers = Math.max(0, input.seekingPassengers);
    }
    if (typeof input.fromStopId === "string") shuttle.fromStopId = input.fromStopId;
    if (typeof input.toStopId === "string") shuttle.toStopId = input.toStopId;
    if (typeof input.inBatteryBay === "boolean") {
      shuttle.inBatteryBay = input.inBatteryBay;
    }

    if (input.occupancy) {
      shuttle.occupancy = input.occupancy;
    } else if (typeof input.seekingPassengers === "number" && !input.inBatteryBay) {
      shuttle.occupancy =
        input.seekingPassengers === 0
          ? "full"
          : input.seekingPassengers >= 3
          ? "seats"
          : "standing";
    }

    if (input.inBatteryBay) {
      shuttle.status = "charging";
      shuttle.occupancy = "out_of_service";
      shuttle.seekingPassengers = 0;
      shuttle.speedKmph = 0;
      if (input.waitingStopId) {
        shuttle.currentStopId = input.waitingStopId;
      }
    } else if (input.status) {
      shuttle.status = input.status;
      if (input.status === "boarding") {
        let targetStop = input.waitingStopId
          ? state.stops.find((s) => s.stopId === input.waitingStopId)
          : undefined;
        if (!targetStop) {
          let nearestId = shuttle.nextStopId || route?.stopOrder[0] || "";
          let bestDist = Infinity;
          for (const sid of route?.stopOrder || []) {
            const st = state.stops.find((s) => s.stopId === sid);
            if (!st) continue;
            const d = Math.hypot(st.x - shuttle.x, st.y - shuttle.y);
            if (d < bestDist) {
              bestDist = d;
              nearestId = st.stopId;
            }
          }
          targetStop = state.stops.find((s) => s.stopId === nearestId);
        }
        if (targetStop) {
          shuttle.currentStopId = targetStop.stopId;
          shuttle.x = targetStop.x;
          shuttle.y = targetStop.y;
          shuttle.lat = targetStop.lat;
          shuttle.lng = targetStop.lng;
          if (route) {
            shuttle.progress = getStopProgressOnRoute(targetStop, route);
          }
        }
        shuttle.nextStopId =
          input.toStopId ||
          (route ? findNextStopForShuttle(shuttle, route) : shuttle.nextStopId);
        shuttle.speedKmph = 0;
        state.boardingTicksLeft[shuttle.shuttleId] = 15; // 30s manual boarding hold
      } else if (input.status === "active") {
        shuttle.currentStopId = "";
        shuttle.speedKmph = shuttle.vehicleType === "toy_train" ? 15 : 19;
        shuttle.nextStopId =
          input.toStopId ||
          (route ? findNextStopForShuttle(shuttle, route) : shuttle.nextStopId);
      } else {
        shuttle.speedKmph = 0;
      }
    } else if (input.waitingStopId) {
      const waitStop = state.stops.find((s) => s.stopId === input.waitingStopId);
      if (waitStop) {
        shuttle.status = "boarding";
        shuttle.currentStopId = waitStop.stopId;
        shuttle.x = waitStop.x;
        shuttle.y = waitStop.y;
        shuttle.lat = waitStop.lat;
        shuttle.lng = waitStop.lng;
        shuttle.speedKmph = 0;
        state.boardingTicksLeft[shuttle.shuttleId] = 15;
      }
    }

    if (typeof input.speedKmph === "number") shuttle.speedKmph = input.speedKmph;
    if (input.advanceTick && route) {
      shuttle.progress = (shuttle.progress + 0.04) % 1;
      const pos = computePolylinePoint(route.polylinePoints, shuttle.progress);
      shuttle.x = Math.round(pos.x * 10) / 10;
      shuttle.y = Math.round(pos.y * 10) / 10;
      shuttle.headingDeg = Math.round(pos.headingDeg);
      const geo = mapXYToLatLng(shuttle.x, shuttle.y);
      shuttle.lat = geo.lat;
      shuttle.lng = geo.lng;
      shuttle.nextStopId = findNextStopForShuttle(shuttle, route);
    }

    const nowIso = new Date().toISOString();
    if (input.isBroadcast) {
      shuttle.lastBroadcastAt = nowIso;
    }
    shuttle.lastPingAt = nowIso;

    if (state.dbMode === "mongodb") {
      await ShuttleModel.updateOne(
        { shuttleId: shuttle.shuttleId },
        {
          $set: {
            driverName: shuttle.driverName,
            driverId: shuttle.driverId || "",
            seekingPassengers: shuttle.seekingPassengers ?? 0,
            fromStopId: shuttle.fromStopId || "",
            toStopId: shuttle.toStopId || "",
            inBatteryBay: Boolean(shuttle.inBatteryBay),
            occupancy: shuttle.occupancy,
            status: shuttle.status,
            speedKmph: shuttle.speedKmph,
            currentStopId: shuttle.currentStopId || "",
            nextStopId: shuttle.nextStopId || "",
            progress: shuttle.progress,
            x: shuttle.x,
            y: shuttle.y,
            lat: shuttle.lat,
            lng: shuttle.lng,
            headingDeg: shuttle.headingDeg,
            ...(shuttle.lastBroadcastAt
              ? { lastBroadcastAt: new Date(shuttle.lastBroadcastAt) }
              : {}),
            lastPingAt: new Date(shuttle.lastPingAt),
          },
        }
      );
    }
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export async function createDriverLog(input: {
  shuttleId: string;
  issueType: DriverIssueType;
  severity: "low" | "medium" | "high";
  locationStopId?: string;
  notes: string;
}): Promise<TransitSnapshot> {
  await ensureInitialized();
  const shuttle = state.shuttles.find((s) => s.shuttleId === input.shuttleId);
  const logEntry = {
    shuttleId: input.shuttleId,
    driverName: shuttle?.driverName || "Campus Driver",
    routeId: shuttle?.routeId || "route-blue",
    issueType: input.issueType,
    severity: input.severity,
    locationStopId: input.locationStopId || "",
    notes: input.notes,
    resolved: false,
  };

  if (state.dbMode === "mongodb") {
    const created = await DriverLogModel.create(logEntry);
    state.driverLogs.unshift({
      id: String(created._id),
      ...logEntry,
      createdAt: new Date(created.createdAt).toISOString(),
    });
  } else {
    state.driverLogs.unshift({
      id: `log-${Date.now()}`,
      ...logEntry,
      createdAt: new Date().toISOString(),
    });
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export async function toggleDriverLogResolved(
  logId: string,
  resolved: boolean
): Promise<TransitSnapshot> {
  await ensureInitialized();
  const target = state.driverLogs.find((l) => l.id === logId);
  if (target) target.resolved = resolved;

  if (state.dbMode === "mongodb") {
    await DriverLogModel.updateOne({ _id: logId }, { $set: { resolved } }).catch(
      () => {}
    );
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export async function updateGateAvailability(input: {
  gateId: string;
  rickshawAvailability: RickshawAvailability;
  queueWaitMins?: number;
  activeVehiclesCount?: number;
}): Promise<TransitSnapshot> {
  await ensureInitialized();
  const gate = state.gates.find((g) => g.gateId === input.gateId);
  if (gate) {
    gate.rickshawAvailability = input.rickshawAvailability;
    if (typeof input.queueWaitMins === "number") {
      gate.queueWaitMins = input.queueWaitMins;
    } else {
      gate.queueWaitMins =
        input.rickshawAvailability === "plentiful"
          ? 2
          : input.rickshawAvailability === "limited"
          ? 6
          : 15;
    }
    if (typeof input.activeVehiclesCount === "number") {
      gate.activeVehiclesCount = input.activeVehiclesCount;
    } else {
      gate.activeVehiclesCount =
        input.rickshawAvailability === "plentiful"
          ? 16
          : input.rickshawAvailability === "limited"
          ? 5
          : 0;
    }
    gate.updatedAt = new Date().toISOString();

    if (state.dbMode === "mongodb") {
      await GateModel.updateOne(
        { gateId: gate.gateId },
        {
          $set: {
            rickshawAvailability: gate.rickshawAvailability,
            queueWaitMins: gate.queueWaitMins,
            activeVehiclesCount: gate.activeVehiclesCount,
          },
        }
      );
    }
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export async function toggleSimulation(
  running: boolean
): Promise<TransitSnapshot> {
  await ensureInitialized();
  state.simulationRunning = running;
  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

export function planTrip(
  fromStopId: string,
  toStopId: string,
  accessibleOnly: boolean,
  snapshot: TransitSnapshot
) {
  const fromStop = snapshot.stops.find((s) => s.stopId === fromStopId);
  const toStop = snapshot.stops.find((s) => s.stopId === toStopId);
  if (!fromStop || !toStop || fromStopId === toStopId) return null;

  // Approximate campus distance in meters (~1.4m per SVG unit)
  const directMeters = Math.round(
    Math.hypot(toStop.x - fromStop.x, toStop.y - fromStop.y) * 1.65
  );
  const walkMins = Math.max(2, Math.round(directMeters / 75));

  // Find direct routes connecting both stops
  const matchingRoutes = snapshot.routes.filter(
    (r) => r.stopOrder.includes(fromStopId) && r.stopOrder.includes(toStopId)
  );

  const etas = (snapshot.stopEtas[fromStopId] || []).filter((e) => {
    const routeMatch = matchingRoutes.some((r) => r.routeId === e.routeId);
    const accessOk = !accessibleOnly || e.wheelchairAccessible;
    return routeMatch && accessOk && e.occupancy !== "out_of_service";
  });

  const bestArrival = etas.find((e) => e.occupancy !== "full") || etas[0];
  const rideMins = bestArrival
    ? Math.max(2, Math.round((directMeters * 1.25) / 280))
    : null;
  const totalShuttleMins =
    bestArrival && rideMins !== null ? bestArrival.etaMins + rideMins : null;

  const crowd = snapshot.stopCrowds[fromStopId];
  let recommendation: "walk" | "shuttle" | "wait_trailing" = "shuttle";
  let headline = "";
  let subtext = "";

  if (accessibleOnly && bestArrival) {
    recommendation = "shuttle";
    headline = `Take accessible ${bestArrival.shuttleLabel} (${bestArrival.routeName})`;
    subtext = `Arrives in ${bestArrival.etaMins} min · Step-free boarding available`;
  } else if (totalShuttleMins === null || walkMins <= totalShuttleMins - 1) {
    recommendation = "walk";
    headline = `Walking is faster (${walkMins} min walk)`;
    subtext =
      totalShuttleMins !== null
        ? `Shuttle wait + ride takes ~${totalShuttleMins} min (${directMeters}m walk).`
        : `No direct non-full shuttle right now — ${directMeters}m direct walk.`;
  } else if (
    bestArrival &&
    bestArrival.occupancy === "full" &&
    bestArrival.trailingBackupMins
  ) {
    recommendation = "wait_trailing";
    headline = `Skip packed ${bestArrival.shuttleLabel} — take trailing shuttle in ${bestArrival.trailingBackupMins} min`;
    subtext = `Bunching detected: a less-crowded shuttle is right behind.`;
  } else if (bestArrival) {
    recommendation = "shuttle";
    headline = `Take ${bestArrival.routeCode} (${bestArrival.shuttleLabel}) in ${bestArrival.etaMins} min`;
    subtext = `Flat ₹${bestArrival.farePerPersonInr}/person (₹${bestArrival.farePerLuggageInr}/luggage) · Total ~${totalShuttleMins}m vs ${walkMins}m walk · Stop crowd: ${
      crowd?.level || "low"
    }`;
  }

  return {
    fromStop,
    toStop,
    directMeters,
    walkMins,
    bestArrival: bestArrival || null,
    rideMins,
    totalShuttleMins,
    recommendation,
    headline,
    subtext,
  };
}

export async function createRideRequest(input: {
  passengerName: string;
  pickupStopId: string;
  destinationStopId: string;
  seatsRequested: number;
}): Promise<{ snapshot: TransitSnapshot; request: RideRequestDTO }> {
  await ensureInitialized();
  if (!Array.isArray(state.rideRequests)) state.rideRequests = [];

  const expiresAt = new Date(Date.now() + 30 * 60_000);
  const payload = {
    passengerName: input.passengerName.trim(),
    pickupStopId: input.pickupStopId,
    destinationStopId: input.destinationStopId,
    seatsRequested: Math.max(1, Math.min(20, input.seatsRequested)),
    status: "pending" as const,
    acceptedByDriverName: "",
    acceptedByDriverId: "",
    acceptedByShuttleId: "",
    acceptedByShuttleLabel: "",
    seenByDriverNames: [] as string[],
    rejectedByDriverIds: [] as string[],
  };

  let createdReq: RideRequestDTO;
  if (state.dbMode === "mongodb") {
    const doc = await RideRequestModel.create({
      ...payload,
      expiresAt,
    });
    createdReq = {
      id: String(doc._id),
      ...payload,
      createdAt: new Date(doc.createdAt).toISOString(),
    };
  } else {
    createdReq = {
      id: `req-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
  }

  state.rideRequests.unshift(createdReq);
  if (state.rideRequests.length > 25) {
    state.rideRequests = state.rideRequests.slice(0, 25);
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return { snapshot, request: createdReq };
}

export async function respondToRideRequest(input: {
  requestId: string;
  action: "accept" | "seen" | "reject";
  driverName: string;
  driverId: string;
  shuttleId?: string;
  shuttleLabel?: string;
}): Promise<TransitSnapshot> {
  await ensureInitialized();
  if (!Array.isArray(state.rideRequests)) state.rideRequests = [];

  const reqItem = state.rideRequests.find((r) => r.id === input.requestId);
  if (reqItem) {
    if (input.action === "accept") {
      reqItem.status = "accepted";
      reqItem.acceptedByDriverName = input.driverName;
      reqItem.acceptedByDriverId = input.driverId;
      reqItem.acceptedByShuttleId = input.shuttleId || "";
      reqItem.acceptedByShuttleLabel = String(
        input.shuttleLabel || "Campus Vehicle"
      ).replace(/\uFFFD/g, "·");
    } else if (input.action === "seen") {
      if (reqItem.status === "pending") {
        reqItem.status = "seen";
      }
      const list = reqItem.seenByDriverNames || [];
      if (!list.includes(input.driverName)) {
        reqItem.seenByDriverNames = [...list, input.driverName];
      }
    } else if (input.action === "reject") {
      const rej = reqItem.rejectedByDriverIds || [];
      if (!rej.includes(input.driverId)) {
        reqItem.rejectedByDriverIds = [...rej, input.driverId];
      }
      if (reqItem.status !== "accepted") {
        reqItem.status = "rejected";
      }
    }

    if (state.dbMode === "mongodb") {
      await RideRequestModel.updateOne(
        { _id: reqItem.id },
        {
          $set: {
            status: reqItem.status,
            acceptedByDriverName: reqItem.acceptedByDriverName || "",
            acceptedByDriverId: reqItem.acceptedByDriverId || "",
            acceptedByShuttleId: reqItem.acceptedByShuttleId || "",
            acceptedByShuttleLabel: reqItem.acceptedByShuttleLabel || "",
            seenByDriverNames: reqItem.seenByDriverNames || [],
            rejectedByDriverIds: reqItem.rejectedByDriverIds || [],
          },
        }
      ).catch(() => {});
    }
  }

  const snapshot = await getTransitSnapshot();
  emitLiveSnapshot(snapshot);
  return snapshot;
}

