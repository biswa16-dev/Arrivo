import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { updateShuttleState } from "@/lib/transitEngine";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ shuttleId: string }> }
) {
  const user = await getSessionUser();
  if (user && user.role === "passenger") {
    return NextResponse.json(
      { error: "Passengers cannot modify shuttle operational state." },
      { status: 403 }
    );
  }

  const { shuttleId } = await context.params;
  const body = await req.json().catch(() => ({}));

  if (body.driverId && !/^\d{4}$/.test(String(body.driverId).trim())) {
    return NextResponse.json(
      { error: "Driver ID must be exactly 4 digits." },
      { status: 400 }
    );
  }

  const snapshot = await updateShuttleState({
    shuttleId,
    occupancy: body.occupancy,
    status: body.status,
    speedKmph: body.speedKmph,
    advanceTick: Boolean(body.advanceTick),
    driverName: body.driverName,
    driverId: body.driverId,
    seekingPassengers:
      typeof body.seekingPassengers === "number"
        ? body.seekingPassengers
        : undefined,
    fromStopId: body.fromStopId,
    toStopId: body.toStopId,
    inBatteryBay:
      typeof body.inBatteryBay === "boolean" ? body.inBatteryBay : undefined,
    waitingStopId: body.waitingStopId,
    isBroadcast: Boolean(body.isBroadcast),
  });

  return NextResponse.json(snapshot);
}
