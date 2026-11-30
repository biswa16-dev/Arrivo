# Arrivo — Intra-Campus & Last-Mile Transport Platform (P05)

A high-contrast, white-theme full-stack Next.js + MongoDB web application built for **P05 · Waiting for the Shuttle**.

## Features Implemented
- **Student Live Campus Hub (`/`)**: Interactive vector campus map, real-time shuttle GPS positions, stop-level ETA countdowns, one-tap stop crowd signals (TTL-indexed in MongoDB), bunching advisories, accessibility mode, and a "Walk vs. Wait" smart trip planner.
- **Stop-Side Digital Arrival Board (`/board/[stopId]`)**: Full-screen high-contrast kiosk display for physical campus stops with live countdowns and platform crowd density.
- **Last-Mile Gate & Fair-Fare Hub (`/gates`)**: Standardized shared and reserved e-rickshaw/auto fares (day & night tariffs) and live vehicle availability at LPU gates.
- **Driver Companion Mode (`/driver`)**: Zero-distraction driver interface with 1-tap cabin occupancy toggles, anti-bunching headway pacing guidance, and route constraint logging.
- **Transport Office Command (`/admin`)**: Fleet telemetry table, stop queue pressure analytics, simulation controls, and driver constraint resolution queue.

## Running Locally with MongoDB

1. Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `.env.local` to your MongoDB Atlas / local connection string).
   *(If MongoDB is not reachable on port 27017, the app automatically falls back to an in-memory store so the demo still works out of the box.)*

2. Install dependencies & run the dev server:
   ```bash
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000` in your browser.
