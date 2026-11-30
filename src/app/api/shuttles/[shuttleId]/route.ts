import { NextResponse } from "next/server";
import { updateShuttleState } from "@/lib/transitEngine";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ shuttleId: string }> }
) {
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
