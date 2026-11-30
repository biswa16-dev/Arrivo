export type StopZone = "academic" | "hostel" | "gate" | "hub";
export type VehicleType = "golf_cart" | "golf_bus" | "toy_train";
export type OccupancyLevel = "seats" | "standing" | "full" | "out_of_service";
export type ShuttleStatus =
  | "active"
  | "boarding"
  | "holding"
  | "charging"
  | "maintenance";
export type CrowdLevel = "low" | "moderate" | "crowded";
export type RickshawAvailability = "plentiful" | "limited" | "none";
export type DriverIssueType =
  | "gate_traffic"
  | "charging_window"
  | "schedule_pressure"
  | "illegal_parking"
  | "overcrowded_stop";

export interface StopDTO {
  stopId: string;
  name: string;
  code: string;
  zone: StopZone;
  x: number;
  y: number;
  lat: number;
  lng: number;
  isAccessible: boolean;
  hasDigitalBoard: boolean;
  amenities: string[];
}

export interface RouteDTO {
  routeId: string;
  name: string;
  shortCode: string;
  colorHex: string;
  description: string;
  loopDurationMins: number;
  headwayTargetMins: number;
  isActive: boolean;
  stopOrder: string[];
  polylinePoints: { x: number; y: number }[];
}

export interface ShuttleDTO {
  shuttleId: string;
  plateNumber: string;
  label: string;
  shortCode: string;
  vehicleType: VehicleType;
  farePerPersonInr: number;
  farePerLuggageInr: number;
  routeId: string;
  driverName: string;
  driverId?: string;
  capacity: number;
  wheelchairAccessible: boolean;
  occupancy: OccupancyLevel;
  status: ShuttleStatus;
  seekingPassengers?: number;
  fromStopId?: string;
  toStopId?: string;
  inBatteryBay?: boolean;
  progress: number;
  speedKmph: number;
  batteryPct: number;
  x: number;
  y: number;
  lat: number;
  lng: number;
  headingDeg: number;
  currentStopId?: string;
  nextStopId?: string;
  lastBroadcastAt?: string;
  lastPingAt: string;
}

export interface StopArrivalETA {
  shuttleId: string;
  shuttleLabel: string;
  vehicleType: VehicleType;
  farePerPersonInr: number;
  farePerLuggageInr: number;
  plateNumber: string;
  routeId: string;
  routeName: string;
  routeCode: string;
  routeColor: string;
  etaMins: number;
  etaSeconds: number;
  occupancy: OccupancyLevel;
  status: ShuttleStatus;
  driverName?: string;
  driverId?: string;
  seekingPassengers?: number;
  fromStopId?: string;
  toStopId?: string;
  inBatteryBay?: boolean;
  currentStopId?: string;
  lastBroadcastAt?: string;
  wheelchairAccessible: boolean;
  confidence: "live" | "scheduled";
  isBunchingLead?: boolean;
  isBunchingTrail?: boolean;
  trailingBackupMins?: number;
}

export interface StopCrowdSummary {
  stopId: string;
  level: CrowdLevel;
  estimatedWaiting: number;
  reportCount: number;
  lastUpdatedAt: string | null;
  safetyAdvisory: string | null;
}

export interface BunchingAlert {
  id: string;
  routeId: string;
  routeName: string;
  leadShuttleId: string;
  leadShuttleLabel: string;
  trailShuttleId: string;
  trailShuttleLabel: string;
  headwaySeconds: number;
  recommendedHoldSeconds: number;
  nextStopName: string;
  message: string;
}

export interface DriverLogDTO {
  id: string;
  shuttleId: string;
  driverName: string;
  routeId: string;
  issueType: DriverIssueType;
  severity: "low" | "medium" | "high";
  locationStopId: string;
  notes: string;
  resolved: boolean;
  createdAt: string;
}

export interface GateFare {
  destination: string;
  distanceKm: number;
  sharedMin: number;
  sharedMax: number;
  reservedMin: number;
  reservedMax: number;
  nightSurchargePct: number;
  typicalDurationMins: number;
}

export interface GateDTO {
  gateId: string;
  name: string;
  subtitle: string;
  connectedStopId: string;
  rickshawAvailability: RickshawAvailability;
  queueWaitMins: number;
  activeVehiclesCount: number;
  marshalOnDuty: boolean;
  safetyPhone: string;
  updatedAt: string;
  fares: GateFare[];
}

export type RideRequestStatus = "pending" | "seen" | "accepted" | "rejected";

export interface RideRequestDTO {
  id: string;
  passengerName: string;
  pickupStopId: string;
  destinationStopId: string;
  seatsRequested: number;
  status: RideRequestStatus;
  acceptedByDriverName?: string;
  acceptedByDriverId?: string;
  acceptedByShuttleId?: string;
  acceptedByShuttleLabel?: string;
  seenByDriverNames?: string[];
  rejectedByDriverIds?: string[];
  createdAt: string;
}

export interface TransitSnapshot {
  dbMode: "mongodb" | "memory-fallback";
  timestamp: string;
  isPeakWindow: boolean;
  peakLabel: string;
  simulationRunning: boolean;
  stops: StopDTO[];
  routes: RouteDTO[];
  shuttles: ShuttleDTO[];
  stopEtas: Record<string, StopArrivalETA[]>;
  stopCrowds: Record<string, StopCrowdSummary>;
  bunchingAlerts: BunchingAlert[];
  driverLogs: DriverLogDTO[];
  gates: GateDTO[];
  rideRequests: RideRequestDTO[];
}
