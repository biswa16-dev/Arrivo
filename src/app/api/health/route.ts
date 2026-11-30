import { NextResponse } from "next/server";
import { getTransitSnapshot } from "@/lib/transitEngine";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getTransitSnapshot();
  return NextResponse.json({
    status: "ok",
    service: "arrivo-backend",
    dbMode: snapshot.dbMode,
    stops: snapshot.stops.length,
    shuttles: snapshot.shuttles.length,
    timestamp: snapshot.timestamp,
  });
}
