import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  createDriverLog,
  toggleDriverLogResolved,
} from "@/lib/transitEngine";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "driver") {
    return NextResponse.json(
      { error: "Driver authentication required to submit driver logs." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  if (!body.shuttleId || !body.issueType || !body.notes) {
    return NextResponse.json(
      { error: "shuttleId, issueType, and notes are required." },
      { status: 400 }
    );
  }

  const snapshot = await createDriverLog({
    shuttleId: body.shuttleId,
    issueType: body.issueType,
    severity: body.severity || "medium",
    locationStopId: body.locationStopId || "",
    notes: String(body.notes).slice(0, 320),
  });

  return NextResponse.json(snapshot, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.logId || typeof body.resolved !== "boolean") {
    return NextResponse.json(
      { error: "logId and resolved boolean are required." },
      { status: 400 }
    );
  }

  const snapshot = await toggleDriverLogResolved(body.logId, body.resolved);
  return NextResponse.json(snapshot);
}
