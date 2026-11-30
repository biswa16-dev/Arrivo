import { NextResponse, type NextRequest } from "next/server";

function getAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_URL || "";
  return raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function resolveCorsOrigin(requestOrigin: string | null): string | null {
  if (!requestOrigin) return null;
  const cleanOrigin = requestOrigin.replace(/\/+$/, "");
  const allowed = getAllowedOrigins();

  // Allow configured Vercel/custom frontend origins + local dev
  if (
    allowed.includes(cleanOrigin) ||
    cleanOrigin === "http://localhost:3000" ||
    cleanOrigin === "http://127.0.0.1:3000" ||
    cleanOrigin.endsWith(".vercel.app")
  ) {
    return cleanOrigin;
  }
  return allowed[0] || null;
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowedOrigin = resolveCorsOrigin(origin);

  if (request.method === "OPTIONS") {
    const res = new NextResponse(null, { status: 204 });
    if (allowedOrigin) {
      res.headers.set("Access-Control-Allow-Origin", allowedOrigin);
      res.headers.set("Access-Control-Allow-Credentials", "true");
      res.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PATCH, PUT, DELETE, OPTIONS"
      );
      res.headers.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
      );
      res.headers.set("Vary", "Origin");
    }
    return res;
  }

  const res = NextResponse.next();
  if (allowedOrigin) {
    res.headers.set("Access-Control-Allow-Origin", allowedOrigin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Vary", "Origin");
  }
  return res;
}

export const config = {
  matcher: ["/api/:path*"],
};
