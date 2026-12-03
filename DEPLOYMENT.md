# Arrivo Deployment Guide (MongoDB Atlas + Render + Vercel)

This guide explains how to deploy **Arrivo** using a split cloud architecture:
- **Database:** MongoDB Atlas (free M0 cluster)
- **Backend API & Live Telemetry / SSE Engine:** Render (persistent Node.js Web Service so the 2-second simulation loop and `/api/stream` SSE connections remain alive)
- **Frontend UI:** Vercel (Next.js static & client pages pointing to the Render backend via `NEXT_PUBLIC_API_BASE_URL`)

---

## Step 1: Create the MongoDB Atlas Cluster

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and click **Create** (or **Build a Database**).
2. Choose **M0 Free** tier, select your preferred cloud region (ideally close to your Render region, e.g. `ap-south-1` Mumbai or `us-east-1` N. Virginia), name the cluster (e.g. `arrivo-cluster`), and click **Create Deployment**.
3. Under **Security > Database Access**, create a database user (e.g. `arrivo_app`) with a strong password and **Read and write to any database** (`atlasAdmin` or `readWriteAnyDatabase`). Save the username and password.
4. Under **Security > Network Access**, click **Add IP Address** and select **Allow Access from Anywhere** (`0.0.0.0/0`) so both Render and Vercel/local servers can connect cleanly.
5. Go to **Database > Connect > Drivers**, copy your connection string, and insert your database user password and database name (`lpu_shuttle_pulse`):
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/lpu_shuttle_pulse?retryWrites=true&w=majority&appName=arrivo-cluster
   ```

---

## Step 2: Deploy the Backend on Render

1. Push your latest repository changes to GitHub (`https://github.com/biswa16-dev/Arrivo.git`).
2. Sign in to [Render](https://dashboard.render.com/).
3. Click **New + > Blueprint** (or **Web Service**) and connect your GitHub repository `biswa16-dev/Arrivo`.
   - If using **Blueprint**, Render automatically reads `render.yaml` (`arrivo-backend`, Node runtime, `buildCommand: npm install --include=dev && npm run build`, `startCommand: npm run start -- -H 0.0.0.0`, `healthCheckPath: /api/health`).
   - If creating a **Web Service** manually, configure:
     - **Runtime:** Node
     - **Build Command:** `npm install --include=dev && npm run build`
     - **Start Command:** `npm run start -- -H 0.0.0.0`
     - **Health Check Path:** `/api/health`
4. Set the following **Environment Variables** on Render:
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: `<your MongoDB Atlas connection string from Step 1>`
   - `AUTH_SECRET`: auto-generated or any strong 32+ char random string
   - `FRONTEND_URL`: temporarily `http://localhost:3000` (we will update this to your Vercel URL after Step 3)
   - `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY`: your Web3Forms key (if needed server-side)
5. Deploy and wait until `https://<your-render-service>.onrender.com/api/health` returns `{ "status": "ok", ... }`.
   > **Note on Render Free Tier:** Free Render services spin down after 15 minutes of inactivity and take ~30–50 seconds to wake on the first request. Live SSE telemetry stays active whenever clients are connected.

---

## Step 3: Deploy the Frontend on Vercel

1. Sign in to [Vercel](https://vercel.com/new) and import your GitHub repository `biswa16-dev/Arrivo`.
2. Keep the framework preset as **Next.js** (default build & output settings).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_API_BASE_URL`: `https://<your-render-service>.onrender.com` *(no trailing slash)*
   - `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY`: `<your Web3Forms access key>`
   - `MONGODB_URI`: `<optional fallback if any SSR route runs on Vercel; client telemetry & auth call Render>`
   - `AUTH_SECRET`: `<same secret string as Render>`
4. Click **Deploy**.
5. Copy your production Vercel URL (e.g. `https://arrivo.vercel.app`).

---

## Step 4: Link Vercel CORS Back to Render

1. Open your **Render Dashboard > Environment** for `arrivo-backend`.
2. Set `FRONTEND_URL` to your exact Vercel URL (comma-separated if you also want preview/custom domains):
   ```text
   https://your-app.vercel.app
   ```
   *(Note: `src/middleware.ts` also permits `*.vercel.app` origins and `http://localhost:3000` with `Access-Control-Allow-Credentials: true`, and `src/app/api/auth/*` uses `SameSite=None; Secure` cookies in production so cross-domain login works between Vercel and Render.)*
3. Trigger a quick redeploy/restart on Render if prompted so `FRONTEND_URL` takes effect.

---

## Local Development

Copy `.env.local.example` to `.env.local`, set `MONGODB_URI` and `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` (leave `NEXT_PUBLIC_API_BASE_URL` blank locally so requests use same-origin `/api/*`), and run:

```bash
npm run dev
```
