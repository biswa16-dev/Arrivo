<p align="center">
  <img src="./public/logo.svg" alt="Arrivo Logo" width="72" height="72" />
</p>

<h1 align="center">Arrivo — Intra-Campus &amp; Last-Mile Transit Platform</h1>

<p align="center">
  <strong>P05 · Waiting for the Shuttle</strong> — Real-time campus shuttle tracking, stop crowd signals, bunching prevention, and fair-fare transparency for Lovely Professional University (LPU).
</p>

<p align="center">
  <a href="https://arrivo-amber.vercel.app"><strong>Live App (Vercel)</strong></a> ·
  <a href="https://arrivo-backend-hjsp.onrender.com/api/health"><strong>Backend Health (Render)</strong></a> ·
  <a href="./DEPLOYMENT.md"><strong>Deployment Guide</strong></a>
</p>

---

## Overview

**Arrivo** addresses vehicle bunching, uncertain arrival times, unsafe peak-hour crowding, and unpredictable outside-gate last-mile pricing across a large university campus. Built in a crisp, high-contrast **white theme** with a persistent top floating pill navigation bar, it unifies students, shuttle drivers, gate marshals, and the Transport Office in one real-time system.

### Campus Fleet & Flat-Fare Model
- **Intra-Campus Services:** **Golf Carts** (`GC1–GC3`), **Golf Buses** (`GB1–GB2`), and **1 Toy Train** (`TT1`) operating across three loops (`L1`, `L2`, `L3`).
- **Flat Campus Tariff (Irrespective of Distance):** **₹15 per person** and **₹10 per luggage**, anywhere inside campus.
- **Live Vehicle States:**
  - **Waiting for Passengers (`boarding`):** Highlighted with a pulsing teal marker when paused at a stop for boarding.
  - **Moving Live (`active`):** Live GPS coordinates, speed (`km/h`), occupancy state, and next stop ETA.

---

## Application Screens

| Route | View | Purpose |
| :--- | :--- | :--- |
| `/` | **Live Campus Hub** | Architectural LPU Site Plan map, `Waiting for Passengers` vs. `Live Moving` fleet panels, stop ETAs, 1-tap crowd reporting, accessibility filter, and Walk-vs-Wait trip planner. |
| `/board/[stopId]` | **Stop-Side Digital Board** | High-contrast kiosk display for physical campus stops with live countdowns, local clock, platform crowd density, and bunching advisories. |
| `/gates` | **Gate Fair-Fare Hub** | Standardized shared & reserved e-rickshaw/auto fares (day & night tariffs) and live vehicle availability at LPU gates, alongside the flat inside-campus rate. |
| `/driver` | **Driver Companion Mode** | Zero-distraction tap controls for cabin occupancy (`Seats`, `Standing`, `Full`, `Break`), `Waiting for Passengers` / `Depart` toggles, headway pacing cues, and constraint logs. |
| `/admin` | **Transport Office Command** | Fleet KPI strip, live telemetry & dispatch overrides, stop-level queue pressure bars, simulation controls, and driver constraint resolution queue. |

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons — hosted on **Vercel**
- **Backend & Real-Time:** Next.js Route Handlers, Server-Sent Events (`/api/stream`), and CORS/Auth middleware — hosted on **Render**
- **Database:** MongoDB Atlas + Mongoose (with automatic TTL expiry for 10-minute crowd signals and automatic in-memory fallback if MongoDB is offline)

---

## Live Production Architecture

| Layer | Platform | Details |
| :--- | :--- | :--- |
| **Frontend UI** | **Vercel** | https://arrivo-amber.vercel.app (`NEXT_PUBLIC_API_BASE_URL` → Render) |
| **Backend & SSE Engine** | **Render** | https://arrivo-backend-hjsp.onrender.com ([`/api/health`](https://arrivo-backend-hjsp.onrender.com/api/health)) |
| **Database** | **MongoDB Atlas** | Managed `Cluster0` (`lpu_shuttle_pulse`) |

> **Note:** On Render's Free tier, the backend service spins down after 15 minutes of inactivity and may take ~30–50 seconds to wake on the first request. See [DEPLOYMENT.md](./DEPLOYMENT.md) and [render.yaml](./render.yaml) for full split-deployment configuration.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check reporting `status`, `dbMode`, stop count, and shuttle count. |
| `GET` / `POST` | `/api/snapshot` | Fetch full live transit snapshot or toggle the telemetry simulation. |
| `GET` | `/api/stream` | Server-Sent Events (SSE) stream pushing live coordinates, ETAs, and alerts. |
| `POST` | `/api/stops/[stopId]/crowd` | Submit a stop-level crowd signal (`low`, `moderate`, `crowded`) with 10-min TTL. |
| `GET` | `/api/trip-plan` | Compare walking time vs. shuttle wait + ride time (`?from=...&to=...&accessible=...`). |
| `PATCH` | `/api/shuttles/[shuttleId]` | Update shuttle occupancy, operational status (`boarding`, `active`, `holding`, `charging`), or speed. |
| `POST` / `PATCH` | `/api/ride-requests` | Submit passenger ride requests and let drivers accept, mark seen, or reject. |
| `POST` / `PATCH` | `/api/driver/logs` | Submit driver route/timing constraint logs or mark them resolved. |
| `PATCH` | `/api/gates/[gateId]` | Update live gate e-rickshaw availability (`plentiful`, `limited`, `none`). |
| `POST` / `GET` | `/api/auth/*` | Role-based authentication (`login`, `signup`, `logout`, `me`) with HTTP-only session cookies. |

---

## Project Structure

```text
├── public/
│   └── logo.svg                     # Arrivo SVG logo & browser favicon
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Student Live Campus Hub
│   │   ├── board/[stopId]/page.tsx  # Stop-Side Digital Arrival Board
│   │   ├── gates/page.tsx           # Last-Mile Gate & Fair-Fare Hub
│   │   ├── driver/page.tsx          # Driver Companion Mode
│   │   ├── admin/page.tsx           # Transport Office Command
│   │   └── api/                     # REST & SSE endpoints
│   ├── components/
│   │   ├── ArrivoLogo.tsx           # Custom Arrivo brand mark
│   │   ├── CampusMap.tsx            # LPU Site Plan architectural SVG map
│   │   ├── Navbar.tsx               # Top brand bar & persistent floating pill nav
│   │   └── StatusBadges.tsx         # Occupancy, crowd, vehicle-type & boarding badges
│   ├── hooks/
│   │   └── useTransitStream.ts      # Live SSE hook & mutation helpers
│   ├── lib/
│   │   ├── db.ts                    # Mongoose connection manager
│   │   ├── seedData.ts              # LPU stops, loops, fleet, gates & fares
│   │   └── transitEngine.ts         # Simulation dwell, ETA, bunching & trip planner
│   ├── models/
│   │   └── index.ts                 # Mongoose schemas & TTL indexes
│   └── types/
│       └── transit.ts               # Shared TypeScript interfaces
├── .env.local.example               # Environment variable template
├── DEPLOYMENT.md                    # MongoDB Atlas + Render + Vercel guide
├── render.yaml                      # Render Blueprint service config
└── package.json
```

---

## Running Locally (No Docker Required)

1. **Configure MongoDB:**
   Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or copy `.env.local.example` to `.env.local` and set your `MONGODB_URI`).
   *(If MongoDB is unreachable, Arrivo automatically falls back to an in-memory store so the application still runs out of the box.)*

2. **Install dependencies & start the development server:**
   ```bash
   npm install
   npm run dev
   ```

3. **Open in your browser:**
   - **Live Campus Hub:** http://localhost:3000
   - **Stop-Side Board:** http://localhost:3000/board/main-gate
   - **Gate Fair-Fare Hub:** http://localhost:3000/gates
   - **Driver Mode:** http://localhost:3000/driver
   - **Transport Office:** http://localhost:3000/admin
