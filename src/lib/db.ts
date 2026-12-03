import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lpu_shuttle_pulse";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  failedAt: number | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global._mongooseCache || {
  conn: null,
  promise: null,
  failedAt: null,
};

global._mongooseCache = cached;

/**
 * Connects to MongoDB via Mongoose with short timeout and graceful fallback detection.
 * Returns true if MongoDB is connected, false if unreachable (allowing safe fallback).
 */
export async function connectDB(): Promise<boolean> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return true;
  }

  // Avoid hammering an unreachable local MongoDB on every request (retry every 30s)
  if (cached.failedAt && Date.now() - cached.failedAt < 30_000) {
    return false;
  }

  const isLocalUri =
    MONGODB_URI.includes("127.0.0.1") || MONGODB_URI.includes("localhost");
  const timeoutMs = isLocalUri ? 2000 : 8000;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: timeoutMs,
      connectTimeoutMS: timeoutMs,
    });
  }

  try {
    cached.conn = await cached.promise;
    cached.failedAt = null;
    return true;
  } catch {
    cached.promise = null;
    cached.conn = null;
    cached.failedAt = Date.now();
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
