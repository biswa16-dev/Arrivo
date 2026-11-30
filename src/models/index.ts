import mongoose, { Schema, type InferSchemaType } from "mongoose";

const StopSchema = new Schema(
  {
    stopId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    zone: {
      type: String,
      enum: ["academic", "hostel", "gate", "hub"],
      default: "academic",
    },
    x: { type: Number, required: true }, // Normalized campus map X (0..1000)
    y: { type: Number, required: true }, // Normalized campus map Y (0..640)
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    isAccessible: { type: Boolean, default: true },
    hasDigitalBoard: { type: Boolean, default: true },
    amenities: [{ type: String }],
  },
  { timestamps: true }
);

const RouteSchema = new Schema(
  {
    routeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    shortCode: { type: String, required: true },
    colorHex: { type: String, required: true },
    description: { type: String, required: true },
    loopDurationMins: { type: Number, required: true },
    headwayTargetMins: { type: Number, default: 6 },
    isActive: { type: Boolean, default: true },
    stopOrder: [{ type: String, required: true }],
    polylinePoints: [
      {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
      },
    ],
  },
  { timestamps: true }
);

const ShuttleSchema = new Schema(
  {
    shuttleId: { type: String, required: true, unique: true, index: true },
    plateNumber: { type: String, required: true },
    label: { type: String, required: true },
    shortCode: { type: String, default: "GC1" },
    vehicleType: {
      type: String,
      enum: ["golf_cart", "golf_bus", "toy_train"],
      default: "golf_cart",
    },
    farePerPersonInr: { type: Number, default: 15 },
    farePerLuggageInr: { type: Number, default: 10 },
    routeId: { type: String, required: true, index: true },
    driverName: { type: String, required: true },
    driverId: { type: String, default: "1001" },
    driverPin: { type: String, default: "1234" },
    capacity: { type: Number, default: 28 },
    wheelchairAccessible: { type: Boolean, default: true },
    occupancy: {
      type: String,
      enum: ["seats", "standing", "full", "out_of_service"],
      default: "seats",
    },
    status: {
      type: String,
      enum: ["active", "boarding", "holding", "charging", "maintenance"],
      default: "active",
    },
    seekingPassengers: { type: Number, default: 4 },
    fromStopId: { type: String, default: "" },
    toStopId: { type: String, default: "" },
    inBatteryBay: { type: Boolean, default: false },
    currentStopId: { type: String, default: "" },
    nextStopId: { type: String, default: "" },
    lastBroadcastAt: { type: Date },
    progress: { type: Number, default: 0 }, // 0..1 loop position
    speedKmph: { type: Number, default: 18 },
    batteryPct: { type: Number, default: 84 },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    headingDeg: { type: Number, default: 0 },
    lastPingAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const CrowdReportSchema = new Schema(
  {
    stopId: { type: String, required: true, index: true },
    level: {
      type: String,
      enum: ["low", "moderate", "crowded"],
      required: true,
    },
    estimatedWaiting: { type: Number, default: 8 },
    reporterRole: {
      type: String,
      enum: ["student", "marshal", "driver"],
      default: "student",
    },
    note: { type: String, default: "" },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // MongoDB TTL index auto-cleans expired crowd signals
    },
  },
  { timestamps: true }
);

const DriverLogSchema = new Schema(
  {
    shuttleId: { type: String, required: true, index: true },
    driverName: { type: String, required: true },
    routeId: { type: String, required: true },
    issueType: {
      type: String,
      enum: [
        "gate_traffic",
        "charging_window",
        "schedule_pressure",
        "illegal_parking",
        "overcrowded_stop",
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    locationStopId: { type: String, default: "" },
    notes: { type: String, required: true },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const GateSchema = new Schema(
  {
    gateId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    subtitle: { type: String, required: true },
    connectedStopId: { type: String, required: true },
    rickshawAvailability: {
      type: String,
      enum: ["plentiful", "limited", "none"],
      default: "plentiful",
    },
    queueWaitMins: { type: Number, default: 2 },
    activeVehiclesCount: { type: Number, default: 12 },
    marshalOnDuty: { type: Boolean, default: true },
    safetyPhone: { type: String, default: "+91-1824-517000" },
    fares: [
      {
        destination: { type: String, required: true },
        distanceKm: { type: Number, required: true },
        sharedMin: { type: Number, required: true },
        sharedMax: { type: Number, required: true },
        reservedMin: { type: Number, required: true },
        reservedMax: { type: Number, required: true },
        nightSurchargePct: { type: Number, default: 20 },
        typicalDurationMins: { type: Number, required: true },
      },
    ],
  },
  { timestamps: true }
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["passenger", "driver"],
      required: true,
      default: "passenger",
    },
    driverId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const RideRequestSchema = new Schema(
  {
    passengerName: { type: String, required: true, trim: true },
    pickupStopId: { type: String, required: true, index: true },
    destinationStopId: { type: String, required: true },
    seatsRequested: { type: Number, required: true, min: 1, max: 20 },
    status: {
      type: String,
      enum: ["pending", "seen", "accepted", "rejected"],
      default: "pending",
    },
    acceptedByDriverName: { type: String, default: "" },
    acceptedByDriverId: { type: String, default: "" },
    acceptedByShuttleId: { type: String, default: "" },
    acceptedByShuttleLabel: { type: String, default: "" },
    seenByDriverNames: [{ type: String }],
    rejectedByDriverIds: [{ type: String }],
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

export type StopDoc = InferSchemaType<typeof StopSchema>;
export type RouteDoc = InferSchemaType<typeof RouteSchema>;
export type ShuttleDoc = InferSchemaType<typeof ShuttleSchema>;
export type CrowdReportDoc = InferSchemaType<typeof CrowdReportSchema>;
export type DriverLogDoc = InferSchemaType<typeof DriverLogSchema>;
export type GateDoc = InferSchemaType<typeof GateSchema>;
export type UserDoc = InferSchemaType<typeof UserSchema>;
export type RideRequestDoc = InferSchemaType<typeof RideRequestSchema>;

export const StopModel =
  mongoose.models.Stop || mongoose.model("Stop", StopSchema);
export const RouteModel =
  mongoose.models.Route || mongoose.model("Route", RouteSchema);
export const ShuttleModel =
  mongoose.models.Shuttle || mongoose.model("Shuttle", ShuttleSchema);
export const CrowdReportModel =
  mongoose.models.CrowdReport ||
  mongoose.model("CrowdReport", CrowdReportSchema);
export const DriverLogModel =
  mongoose.models.DriverLog || mongoose.model("DriverLog", DriverLogSchema);
export const GateModel =
  mongoose.models.Gate || mongoose.model("Gate", GateSchema);
export const UserModel =
  mongoose.models.User || mongoose.model("User", UserSchema);
export const RideRequestModel =
  mongoose.models.RideRequest ||
  mongoose.model("RideRequest", RideRequestSchema);
