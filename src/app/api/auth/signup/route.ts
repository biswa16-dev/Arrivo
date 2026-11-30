import { NextResponse } from "next/server";
import {
  createSessionToken,
  registerUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  const result = await registerUser({
    name: String(body.name || ""),
    email: String(body.email || ""),
    password: String(body.password || ""),
    role: body.role === "driver" ? "driver" : "passenger",
    driverId: body.driverId ? String(body.driverId) : undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const isProd = process.env.NODE_ENV === "production";
  const token = createSessionToken(result.user);
  const res = NextResponse.json({ user: result.user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}
