"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, apiUrl } from "@/lib/apiClient";
import type {
  CrowdLevel,
  DriverIssueType,
  OccupancyLevel,
  RickshawAvailability,
  ShuttleStatus,
  TransitSnapshot,
} from "@/types/transit";

export function useTransitStream() {
  const [snapshot, setSnapshot] = useState<TransitSnapshot | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await apiFetch("/api/snapshot", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load transit snapshot");
      const data = (await res.json()) as TransitSnapshot;
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    }
  }, []);

  useEffect(() => {
    fetchSnapshot();

    const source = new EventSource(apiUrl("/api/stream"), {
      withCredentials: true,
    });
    source.onopen = () => {
      setIsConnected(true);
      setError(null);
    };
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as TransitSnapshot;
        setSnapshot((prev) => ({
          ...data,
          rideRequests: data.rideRequests ?? prev?.rideRequests ?? [],
        }));
        setIsConnected(true);
      } catch {
        // Ignore heartbeat / malformed frames
      }
    };
    source.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      source.close();
    };
  }, [fetchSnapshot]);

  const reportCrowd = useCallback(
    async (
      stopId: string,
      level: CrowdLevel,
      reporterRole: "student" | "marshal" | "driver" = "student",
      note = ""
    ) => {
      const res = await apiFetch(`/api/stops/${stopId}/crowd`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, reporterRole, note }),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
      }
    },
    []
  );

  const updateShuttle = useCallback(
    async (
      shuttleId: string,
      payload: {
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
      }
    ) => {
      const res = await apiFetch(`/api/shuttles/${shuttleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
        return true;
      }
      return false;
    },
    []
  );

  const submitDriverLog = useCallback(
    async (payload: {
      shuttleId: string;
      issueType: DriverIssueType;
      severity: "low" | "medium" | "high";
      locationStopId?: string;
      notes: string;
    }) => {
      const res = await apiFetch("/api/driver/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
        return true;
      }
      return false;
    },
    []
  );

  const resolveDriverLog = useCallback(
    async (logId: string, resolved: boolean) => {
      const res = await apiFetch("/api/driver/logs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId, resolved }),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
      }
    },
    []
  );

  const updateGate = useCallback(
    async (gateId: string, rickshawAvailability: RickshawAvailability) => {
      const res = await apiFetch(`/api/gates/${gateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rickshawAvailability }),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
      }
    },
    []
  );

  const toggleSimulation = useCallback(async (running: boolean) => {
    const res = await apiFetch("/api/snapshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulationRunning: running }),
    });
    if (res.ok) {
      const data = (await res.json()) as TransitSnapshot;
      setSnapshot(data);
    }
  }, []);

  const submitRideRequest = useCallback(
    async (payload: {
      passengerName: string;
      pickupStopId: string;
      destinationStopId: string;
      seatsRequested: number;
    }) => {
      const res = await apiFetch("/api/ride-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.snapshot) {
        setSnapshot(data.snapshot as TransitSnapshot);
        return { ok: true as const, request: data.request };
      }
      return {
        ok: false as const,
        error: data.error || "Could not submit ride request.",
      };
    },
    []
  );

  const respondRideRequest = useCallback(
    async (
      requestId: string,
      payload: {
        action: "accept" | "seen" | "reject";
        driverName?: string;
        driverId?: string;
        shuttleId?: string;
        shuttleLabel?: string;
      }
    ) => {
      const res = await apiFetch(`/api/ride-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as TransitSnapshot;
        setSnapshot(data);
        return true;
      }
      return false;
    },
    []
  );

  return {
    snapshot,
    isConnected,
    error,
    reportCrowd,
    updateShuttle,
    submitDriverLog,
    resolveDriverLog,
    updateGate,
    toggleSimulation,
    submitRideRequest,
    respondRideRequest,
  };
}
