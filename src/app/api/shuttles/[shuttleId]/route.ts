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

  const snapshot = await updateShuttleState({
    shuttleId,
    occupancy: body.occupancy,
    status: body.status,
    speedKmph: body.speedKmph,
    advanceTick: Boolean(body.advanceTick),
  });

  return NextResponse.json(snapshot);
}
