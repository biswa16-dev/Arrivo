import { NextResponse } from "next/server";
import { submitCrowdReport } from "@/lib/transitEngine";
import type { CrowdLevel } from "@/types/transit";

export async function POST(
  req: Request,
  context: { params: Promise<{ stopId: string }> }
) {
  const { stopId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const level = body.level as CrowdLevel;

  if (!["low", "moderate", "crowded"].includes(level)) {
    return NextResponse.json(
      { error: "Invalid crowd level. Must be low, moderate, or crowded." },
      { status: 400 }
    );
  }

  const snapshot = await submitCrowdReport({
    stopId,
    level,
    reporterRole: body.reporterRole || "student",
    note: typeof body.note === "string" ? body.note.slice(0, 180) : "",
  });

  return NextResponse.json(snapshot);
}
