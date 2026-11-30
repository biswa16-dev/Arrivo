import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { respondToRideRequest } from "@/lib/transitEngine";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ requestId: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "driver") {
    return NextResponse.json(
      { error: "Only authenticated drivers can respond to ride requests." },
      { status: 403 }
    );
  }

  const { requestId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const action = body.action;

  if (!["accept", "seen", "reject"].includes(action)) {
    return NextResponse.json(
      { error: "Action must be accept, seen, or reject." },
      { status: 400 }
    );
  }

  const snapshot = await respondToRideRequest({
    requestId,
    action,
    driverName: body.driverName || user.name,
    driverId: body.driverId || user.driverId || "1001",
    shuttleId: body.shuttleId || "",
    shuttleLabel: body.shuttleLabel || "",
  });

  return NextResponse.json(snapshot);
}
