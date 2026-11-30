import { NextResponse } from "next/server";
import { getTransitSnapshot, planTrip } from "@/lib/transitEngine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "main-gate";
  const to = searchParams.get("to") || "block-34";
  const accessible = searchParams.get("accessible") === "true";

  const snapshot = await getTransitSnapshot();
  const plan = planTrip(from, to, accessible, snapshot);

  if (!plan) {
    return NextResponse.json(
      { error: "Select two distinct campus stops." },
      { status: 400 }
    );
  }

  return NextResponse.json(plan);
}
