import { NextResponse } from "next/server";
import { updateGateAvailability } from "@/lib/transitEngine";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ gateId: string }> }
) {
  const { gateId } = await context.params;
  const body = await req.json().catch(() => ({}));

  if (!["plentiful", "limited", "none"].includes(body.rickshawAvailability)) {
    return NextResponse.json(
      { error: "Invalid rickshawAvailability value." },
      { status: 400 }
    );
  }

  const snapshot = await updateGateAvailability({
    gateId,
    rickshawAvailability: body.rickshawAvailability,
    queueWaitMins: body.queueWaitMins,
    activeVehiclesCount: body.activeVehiclesCount,
  });

  return NextResponse.json(snapshot);
}
