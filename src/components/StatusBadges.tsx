import { Bus, TrainFront } from "lucide-react";
import { GolfCartIcon } from "@/components/GolfCartIcon";
import type {
  CrowdLevel,
  OccupancyLevel,
  RickshawAvailability,
  ShuttleStatus,
  VehicleType,
} from "@/types/transit";

export function ShuttleStateBadge({
  status,
  stopName,
}: {
  status: ShuttleStatus;
  stopName?: string;
}) {
  if (status === "boarding") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
        <span className="h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
        <span>
          Waiting for Passengers{stopName ? ` · ${stopName}` : ""}
        </span>
      </span>
    );
  }
  if (status === "holding") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Holding for Spacing
      </span>
    );
  }
  if (status === "charging" || status === "maintenance") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Charging / Off-Loop
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
      <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
      <span>Moving{stopName ? ` → ${stopName}` : " · Live"}</span>
    </span>
  );
}

export function VehicleTypeBadge({
  vehicleType,
}: {
  vehicleType: VehicleType;
}) {
  const map: Record<VehicleType, { label: string; cls: string }> = {
    golf_cart: {
      label: "Golf Cart",
      cls: "border-teal-200 bg-teal-50 text-teal-800",
    },
    golf_bus: {
      label: "Golf Bus",
      cls: "border-blue-200 bg-blue-50 text-blue-800",
    },
    toy_train: {
      label: "Toy Train",
      cls: "border-purple-200 bg-purple-50 text-purple-800",
    },
  };
  const cfg = map[vehicleType] || map.golf_cart;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${cfg.cls}`}
    >
      {vehicleType === "golf_cart" ? (
        <GolfCartIcon className="h-3.5 w-3.5" />
      ) : vehicleType === "toy_train" ? (
        <TrainFront className="h-3.5 w-3.5" />
      ) : (
        <Bus className="h-3.5 w-3.5" />
      )}
      <span>{cfg.label}</span>
    </span>
  );
}

export function OccupancyBadge({ occupancy }: { occupancy: OccupancyLevel }) {
  const styles: Record<
    OccupancyLevel,
    { label: string; dot: string; box: string }
  > = {
    seats: {
      label: "Seats Available",
      dot: "bg-emerald-500",
      box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    standing: {
      label: "Standing Room",
      dot: "bg-amber-500",
      box: "border-amber-200 bg-amber-50 text-amber-800",
    },
    full: {
      label: "Full · Skip Stop",
      dot: "bg-rose-500",
      box: "border-rose-200 bg-rose-50 text-rose-800",
    },
    out_of_service: {
      label: "Charging / Break",
      dot: "bg-slate-400",
      box: "border-slate-200 bg-slate-100 text-slate-600",
    },
  };

  const cfg = styles[occupancy];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.box}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function CrowdBadge({
  level,
  waiting,
}: {
  level: CrowdLevel;
  waiting?: number;
}) {
  const styles: Record<
    CrowdLevel,
    { label: string; dot: string; box: string }
  > = {
    low: {
      label: "Low Crowd",
      dot: "bg-emerald-500",
      box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    moderate: {
      label: "Moderate Queue",
      dot: "bg-amber-500",
      box: "border-amber-200 bg-amber-50 text-amber-800",
    },
    crowded: {
      label: "Crowded · Caution",
      dot: "bg-rose-500",
      box: "border-rose-200 bg-rose-50 text-rose-800",
    },
  };

  const cfg = styles[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.box}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      <span>{cfg.label}</span>
      {typeof waiting === "number" && (
        <span className="font-mono text-[11px] opacity-80">~{waiting}</span>
      )}
    </span>
  );
}

export function RickshawBadge({
  availability,
}: {
  availability: RickshawAvailability;
}) {
  const styles: Record<
    RickshawAvailability,
    { label: string; box: string; dot: string }
  > = {
    plentiful: {
      label: "Plentiful Autos",
      box: "border-emerald-200 bg-emerald-50 text-emerald-800",
      dot: "bg-emerald-500",
    },
    limited: {
      label: "Limited Autos",
      box: "border-amber-200 bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
    },
    none: {
      label: "No Autos at Gate",
      box: "border-rose-200 bg-rose-50 text-rose-800",
      dot: "bg-rose-500",
    },
  };

  const cfg = styles[availability];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.box}`}
    >
      <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
