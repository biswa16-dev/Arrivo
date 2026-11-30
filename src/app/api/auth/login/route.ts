import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  const result = await authenticateUser({
    email: String(body.email || ""),
    password: String(body.password || ""),
    role: body.role === "driver" ? "driver" : "passenger",
    driverId: body.driverId ? String(body.driverId) : undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const isProd = process.env.NODE_ENV === "production";
  const token = createSessionToken(result.user);
  const res = NextResponse.json({ user: result.user });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}
