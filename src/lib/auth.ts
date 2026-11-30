import crypto from "crypto";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models";
import type { AuthUserDTO, UserRole } from "@/types/auth";

export const SESSION_COOKIE_NAME = "arrivo_session";

const AUTH_SECRET =
  process.env.AUTH_SECRET || "arrivo-lpu-campus-transit-dev-secret-2026";

interface StoredMemoryUser {
  userId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  driverId?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var _memoryUsers: StoredMemoryUser[] | undefined;
  // eslint-disable-next-line no-var
  var _usersSeeded: boolean | undefined;
}

const memoryUsers: StoredMemoryUser[] = global._memoryUsers || [];
global._memoryUsers = memoryUsers;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSessionToken(user: AuthUserDTO): string {
  const payload = Buffer.from(
    JSON.stringify({
      ...user,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): AuthUserDTO | null {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", AUTH_SECRET)
      .update(payload)
      .digest("base64url");
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as AuthUserDTO & { exp?: number };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return {
      userId: parsed.userId,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      driverId: parsed.driverId,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUserDTO | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

async function ensureSeededUsers(mongoReady: boolean): Promise<void> {
  if (global._usersSeeded) return;

  const seedAccounts = [
    {
      name: "Rajesh Sharma",
      email: "driver@lpu.in",
      passwordHash: hashPassword("driver123"),
      role: "driver" as UserRole,
      driverId: "1001",
    },
    {
      name: "Aarav Verma",
      email: "student@lpu.in",
      passwordHash: hashPassword("student123"),
      role: "passenger" as UserRole,
    },
  ];

  if (mongoReady) {
    const count = await UserModel.countDocuments();
    if (count === 0) {
      await UserModel.insertMany(seedAccounts);
    }
  } else if (memoryUsers.length === 0) {
    seedAccounts.forEach((u, idx) =>
      memoryUsers.push({
        userId: `mem-user-${idx + 1}`,
        ...u,
      })
    );
  }

  global._usersSeeded = true;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  driverId?: string;
}): Promise<{ ok: true; user: AuthUserDTO } | { ok: false; error: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const role: UserRole = input.role === "driver" ? "driver" : "passenger";
  const driverId = input.driverId?.trim();

  if (name.length < 2) {
    return { ok: false, error: "Please enter your full name." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  if (role === "driver") {
    if (!driverId || !/^\d{4}$/.test(driverId)) {
      return {
        ok: false,
        error: "Drivers must enter a valid 4-digit Driver ID (e.g. 1001).",
      };
    }
  }

  const mongoReady = await connectDB();
  await ensureSeededUsers(mongoReady);
  const passwordHash = hashPassword(input.password);

  if (mongoReady) {
    const existingEmail = await UserModel.findOne({ email }).lean();
    if (existingEmail) {
      return { ok: false, error: "An account with this email already exists." };
    }
    if (role === "driver" && driverId) {
      const existingDriver = await UserModel.findOne({ driverId }).lean();
      if (existingDriver) {
        return {
          ok: false,
          error: `Driver ID #${driverId} is already registered.`,
        };
      }
    }

    const created = await UserModel.create({
      name,
      email,
      passwordHash,
      role,
      ...(role === "driver" ? { driverId } : {}),
    });

    return {
      ok: true,
      user: {
        userId: String(created._id),
        name: created.name,
        email: created.email,
        role: created.role,
        driverId: created.driverId || undefined,
      },
    };
  }

  // Memory fallback
  if (memoryUsers.some((u) => u.email === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  if (role === "driver" && driverId && memoryUsers.some((u) => u.driverId === driverId)) {
    return { ok: false, error: `Driver ID #${driverId} is already registered.` };
  }

  const memUser: StoredMemoryUser = {
    userId: `mem-user-${Date.now()}`,
    name,
    email,
    passwordHash,
    role,
    ...(role === "driver" ? { driverId } : {}),
  };
  memoryUsers.push(memUser);

  return {
    ok: true,
    user: {
      userId: memUser.userId,
      name: memUser.name,
      email: memUser.email,
      role: memUser.role,
      driverId: memUser.driverId,
    },
  };
}

export async function authenticateUser(input: {
  email: string;
  password: string;
  role: UserRole;
  driverId?: string;
}): Promise<{ ok: true; user: AuthUserDTO } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const role: UserRole = input.role === "driver" ? "driver" : "passenger";
  const driverId = input.driverId?.trim();

  if (!email || !input.password) {
    return { ok: false, error: "Email and password are required." };
  }

  if (role === "driver" && (!driverId || !/^\d{4}$/.test(driverId))) {
    return {
      ok: false,
      error: "Please enter your 4-digit Driver ID to sign in as a driver.",
    };
  }

  const mongoReady = await connectDB();
  await ensureSeededUsers(mongoReady);

  let found: StoredMemoryUser | null = null;

  if (mongoReady) {
    const doc: any = await UserModel.findOne({ email }).lean();
    if (doc) {
      found = {
        userId: String(doc._id),
        name: doc.name,
        email: doc.email,
        passwordHash: doc.passwordHash,
        role: doc.role,
        driverId: doc.driverId || undefined,
      };
    }
  } else {
    found = memoryUsers.find((u) => u.email === email) || null;
  }

  if (!found || !verifyPassword(input.password, found.passwordHash)) {
    return { ok: false, error: "Invalid email or password." };
  }

  if (role === "passenger" && found.role === "driver") {
    return {
      ok: false,
      error:
        "Driver accounts must select Driver and enter their 4-digit Driver ID.",
    };
  }

  if (role === "driver") {
    if (found.role !== "driver") {
      return {
        ok: false,
        error:
          "This account is registered as a Passenger and cannot log in as a Driver.",
      };
    }
    if (found.driverId !== driverId) {
      return {
        ok: false,
        error: "4-digit Driver ID does not match this driver account.",
      };
    }
  }

  return {
    ok: true,
    user: {
      userId: found.userId,
      name: found.name,
      email: found.email,
      role: found.role,
      driverId: found.driverId,
    },
  };
}
