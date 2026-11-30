import { NextResponse } from "next/server";
import { getTransitSnapshot, toggleSimulation } from "@/lib/transitEngine";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getTransitSnapshot();
  return NextResponse.json(snapshot);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (typeof body.simulationRunning === "boolean") {
    const snapshot = await toggleSimulation(body.simulationRunning);
    return NextResponse.json(snapshot);
  }
  const snapshot = await getTransitSnapshot();
  return NextResponse.json(snapshot);
}
