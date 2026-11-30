import { NextResponse } from "next/server";
import { createRideRequest } from "@/lib/transitEngine";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const passengerName = String(body.passengerName || "").trim();
  const pickupStopId = String(body.pickupStopId || "").trim();
  const destinationStopId = String(body.destinationStopId || "").trim();
  const seatsRequested = Number(body.seatsRequested || 1);

  if (passengerName.length < 2) {
    return NextResponse.json(
      { error: "Please enter your name (at least 2 characters)." },
      { status: 400 }
    );
  }
  if (!pickupStopId || !destinationStopId || pickupStopId === destinationStopId) {
    return NextResponse.json(
      { error: "Please select two different Pickup and Destination stops." },
      { status: 400 }
    );
  }

  const result = await createRideRequest({
    passengerName,
    pickupStopId,
    destinationStopId,
    seatsRequested,
  });

  return NextResponse.json(result, { status: 201 });
}
