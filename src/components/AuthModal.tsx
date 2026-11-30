"use client";

import { useEffect, useState } from "react";
import { Bus, KeyRound, Lock, Mail, User, Users, X } from "lucide-react";
import { ArrivoLogo } from "@/components/ArrivoLogo";
import { notifyAuthChanged } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/apiClient";
import type { UserRole } from "@/types/auth";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "signup";
  initialRole?: UserRole;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({
  open,
  initialMode = "login",
  initialRole = "passenger",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [driverId, setDriverId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setRole(initialRole);
      setError(null);
    }
  }, [open, initialMode, initialRole]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (role === "driver" && !/^\d{4}$/.test(driverId.trim())) {
      setError("Please enter your 4-digit Driver ID (e.g. 1001).");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const res = await apiFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: mode === "signup" ? name : undefined,
          email,
          password,
          role,
          driverId: role === "driver" ? driverId.trim() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      notifyAuthChanged();
      onSuccess?.();
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoRole: UserRole) {
    setRole(demoRole);
    setMode("login");
    setError(null);
    if (demoRole === "driver") {
      setEmail("driver@lpu.in");
      setPassword("driver123");
      setDriverId("1001");
    } else {
      setEmail("student@lpu.in");
      setPassword("student123");
      setDriverId("");
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <ArrivoLogo size={40} />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === "signup" ? "Create Arrivo Account" : "Sign in to Arrivo"}
            </h2>
            <p className="text-xs text-slate-500">
              Choose your role to access campus transit
            </p>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="mt-5 grid grid-cols-2 rounded-full border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-full py-1.5 text-xs font-bold transition ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`rounded-full py-1.5 text-xs font-bold transition ${
              mode === "signup"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            Sign up
          </button>
        </div>

        {/* Role Selector: Passenger vs Driver */}
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            I am a
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRole("passenger");
                setError(null);
              }}
              className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                role === "passenger"
                  ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <Users
                className={`h-4 w-4 ${
                  role === "passenger" ? "text-blue-700" : "text-slate-500"
                }`}
              />
              <span className="mt-1.5 text-xs font-bold text-slate-900">
                Passenger
              </span>
              <span className="text-[11px] text-slate-500">
                Live map, stops &amp; fares
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRole("driver");
                setError(null);
              }}
              className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                role === "driver"
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <Bus
                className={`h-4 w-4 ${
                  role === "driver" ? "text-teal-700" : "text-slate-500"
                }`}
              />
              <span className="mt-1.5 text-xs font-bold text-slate-900">
                Driver
              </span>
              <span className="text-[11px] text-slate-500">
                Full portal + Driver Mode
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  role === "driver" ? "driver@lpu.in" : "student@lpu.in"
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {role === "driver" && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
              <label className="mb-1 flex items-center justify-between text-xs font-bold text-teal-900">
                <span>4-Digit Driver ID</span>
                <span className="font-mono text-[11px] font-medium text-teal-700">
                  Required for Drivers
                </span>
              </label>
              <div className="relative">
                <KeyRound className="absolute top-2.5 left-3 h-4 w-4 text-teal-600" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={driverId}
                  onChange={(e) =>
                    setDriverId(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="e.g. 1001"
                  className="w-full rounded-xl border border-teal-200 bg-white py-2 pr-3 pl-9 font-mono text-sm font-bold tracking-widest text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-xl py-2.5 text-sm font-bold text-white shadow-xs transition disabled:opacity-60 ${
              role === "driver"
                ? "bg-teal-700 hover:bg-teal-800"
                : "bg-blue-700 hover:bg-blue-800"
            }`}
          >
            {submitting
              ? "Please wait..."
              : mode === "signup"
              ? `Sign up as ${role === "driver" ? "Driver" : "Passenger"}`
              : `Log in as ${role === "driver" ? "Driver" : "Passenger"}`}
          </button>
        </form>

        {/* Quick Test Account Fillers */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>Quick demo:</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fillDemo("passenger")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Demo Passenger
            </button>
            <button
              type="button"
              onClick={() => fillDemo("driver")}
              className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 font-semibold text-teal-800 hover:bg-teal-100"
            >
              Demo Driver (#1001)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
