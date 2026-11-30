"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { StopDTO } from "@/types/transit";

interface SearchableStopSelectProps {
  label: string;
  stops: StopDTO[];
  value: string;
  onChange: (stopId: string) => void;
  placeholder?: string;
}

export function SearchableStopSelect({
  label,
  stops,
  value,
  onChange,
  placeholder = "Search stop name or code...",
}: SearchableStopSelectProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stops;
    return stops.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [stops, query]);

  // Ensure dropdown always shows valid options including current value if filtered out
  const options = useMemo(() => {
    if (filtered.length === 0) return stops;
    if (filtered.some((s) => s.stopId === value)) return filtered;
    const current = stops.find((s) => s.stopId === value);
    return current ? [current, ...filtered] : filtered;
  }, [filtered, stops, value]);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>

      {/* Search bar directly above dropdown */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const nextQ = e.target.value;
            setQuery(nextQ);
            const qLow = nextQ.trim().toLowerCase();
            if (qLow) {
              const firstMatch = stops.find(
                (s) =>
                  s.name.toLowerCase().includes(qLow) ||
                  s.code.toLowerCase().includes(qLow)
              );
              if (firstMatch) onChange(firstMatch.stopId);
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
        />
      </div>

      {/* Dropdown button / select */}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-3 text-xs font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
        >
          {options.map((s) => (
            <option key={s.stopId} value={s.stopId}>
              {s.code} · {s.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-3 right-3 h-4 w-4 text-slate-500" />
      </div>
    </div>
  );
}
