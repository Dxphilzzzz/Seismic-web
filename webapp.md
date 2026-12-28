# Seismic-web: Codebase Context Document

This file describes the **Seismic-web** codebase so that a developer or an AI assistant can understand it without reading every file. It covers the folder structure, what each file does, how data flows, the database schema, and known quirks.

---

## 1. What this app is

A **real-time earthquake / seismic monitoring dashboard** for a capstone research project:
*"Solar-Powered IoT Seismic Intensity Monitoring and Early Warning System"*.

- **Hardware side (not in this repo):** ESP32 microcontrollers with MPU6050 accelerometers, solar-powered. They write readings and heartbeat/status data into **Firebase Realtime Database (RTDB)**.
- **Data source update (2026-12-14):** the ESP32 is being replaced by an Orange Pi One + ADXL355 node (`SIM/` folder). It writes the **same** `/readings` records (one every 2 s, key = epoch ms) and a `/sensors/banaybanay-01` heartbeat, so this app needs no change. See `FIREBASE_CONTRACT.md` (copy in every repo).
- **Matched to the node's dashboard (2026-12-16):** intensity first, like the node's offline dashboard. Readings may carry `pga` (gal, band-limited, gravity removed) and the node writes its detected events to `/events`; the app shows **PEIS intensity** (Current/Peak Intensity, PGA, Intensity History), the node's **detected events** (event log, trend, Total/Last Event, daily/hourly counts), the **earthquake alarm** (modal + `/audio/alarm.mp3` at PEIS IV, silent notice at III) and the gravity-included value only as "Total acceleration". Both need the node's `firebase.send_pga_events: true`, which is turned on only after the rules with `pga` + `/events` are published; until then the intensity panels show "Waiting for PGA from the node" and the event log is empty.
- **This repo (web side):** A Next.js client-side app that **subscribes to Firebase RTDB in real time** and visualizes the data.
- **Two audiences:**
  - **Public** (`/`): read-only dashboard with live readings, charts, analytics, event log and public announcements.
  - **Admin** (`/admin`): the same dashboard plus sensor health panel, offline/recovery alerts, notification center, CSV download, and announcement + activity-log management.

There is **no custom backend / API**. All logic runs in the browser and talks to Firebase directly with the Firebase JS SDK.

---

## 2. Tech stack

| Area | Technology |
|---|---|
| Framework | **Next.js 16** (App Router) with `output: "export"`, which builds a **fully static site** into `out/` |
| UI | **React 19**, TypeScript (strict) |
| Styling | **TailwindCSS 3** plus custom theme in `tailwind.config.ts` and `globals.css` |
| Charts | **Recharts** (AreaChart, LineChart, ComposedChart, BarChart) |
| Animation | **framer-motion** |
| Icons | **lucide-react** |
| Data / realtime | **Firebase v11**: Realtime Database (`firebase/database`); `firebase/auth` is initialized but **not used for login** (see Auth) |
| Dates | **date-fns** |
| Export | **xlsx** (SheetJS, dynamically imported) for Excel; CSV built manually |
| Toasts | **sonner** `<Toaster>` is mounted in layout but the app mainly uses its own `AdminToasts` component |
| Hosting | **Cloudflare Workers** (static assets) via `wrangler`. The README still says Vercel, which is outdated. |
| Path alias | `@/*` resolves to `./src/*` |

Installed but unused: `@radix-ui/*`, `class-variance-authority`.

---

## 3. Folder structure

```
Seismic-web/
├── .env.local.example        # Template for Firebase env vars (copy to .env.local)
├── .gitignore
├── README.md                 # Older readme (mentions Next 15 / Vercel, partly outdated)
├── webapp.md                 # THIS FILE
├── next.config.ts            # reactStrictMode + output:"export" (static site)
├── package.json              # scripts + deps
├── postcss.config.mjs        # tailwind + autoprefixer
├── tailwind.config.ts        # custom colors (navy/surface/accent), fonts, shadows, animations
├── tsconfig.json             # strict TS, "@/*" -> "src/*"
├── wrangler.toml             # Cloudflare Worker config: serves ./out as static assets
└── src/
    ├── worker.ts             # Cloudflare Worker entry: forwards every request to static ASSETS
    ├── app/                  # Next.js App Router (routes)
    │   ├── layout.tsx        # Root HTML shell, global CSS, sonner <Toaster>
    │   ├── globals.css       # Tailwind layers, CSS vars, fonts, scrollbar, keyframes (status-dot, alert-strong...)
    │   ├── page.tsx          # "/"  -> <Dashboard /> (public role)
    │   └── admin/
    │       ├── page.tsx      # "/admin" -> auth guard + sensors + alerts -> <Dashboard role="admin" />
    │       └── login/
    │           └── page.tsx  # "/admin/login" -> test-admin login form
    ├── components/
    │   ├── charts/
    │   │   ├── Seismograph.tsx       # Live 3-trace seismograph (canvas, port of the node's TraceChart)
    │   │   ├── XYZChart.tsx          # X / Y / Z accelerometer axes line chart
    │   │   └── MagnitudeHistory.tsx  # "Intensity History": PEIS (MMI from PGA) of the last 100 readings
    │   └── dashboard/
    │       ├── Dashboard.tsx         # MAIN container: layout, state, data hooks, composes everything
    │       ├── Header.tsx            # Title, LIVE/OFFLINE pill, theme toggle, login/admin controls, clock
    │       ├── KPICards.tsx          # Metric cards: intensity, PGA, peak intensity, health (+ events, last event on admin)
    │       ├── QuakeAlert.tsx        # Earthquake alarm modal + sound (PEIS IV) and silent notice (III)
    │       ├── SensorStatusPanel.tsx # (admin) per-sensor online/unreachable, battery, solar, firmware
    │       ├── NotificationCenter.tsx# (admin) bell dropdown listing alert events
    │       ├── AdminToasts.tsx       # (admin) bottom-left toasts for sensor offline/recovered
    │       ├── AdminAnnouncements.tsx# (admin) modal: create/edit/delete announcements, view activity log
    │       ├── AnnouncementBanner.tsx# (public) shows the newest active announcement
    │       ├── AnalyticsPanel.tsx    # Avg/peak/lowest PGA + event counts + most frequent PEIS
    │       ├── EventTable.tsx        # The node's detected events: search/filter/sort/paginate + CSV/Excel
    │       ├── AlertPanel.tsx        # Threshold alert card. NOT CURRENTLY RENDERED ANYWHERE
    │       ├── ErrorBanner.tsx       # Firebase error message + Retry (page reload)
    │       └── LoadingScreen.tsx     # Full-screen animated loader
    ├── hooks/
    │   ├── useSeismicData.ts   # Subscribes to /readings and .info/connected, gives history/live/chart data
    │   ├── useEvents.ts        # Subscribes to /events (the node's detected events); empty while the rules refuse it
    │   ├── useSensors.ts       # Subscribes to /sensors, computes online/unreachable every 1s
    │   ├── useAdminAlerts.ts   # Detects sensor state transitions, writes /alerts, makes toasts, reads /alerts
    │   ├── useAnnouncements.ts # Reads /announcements + /activityLogs, CRUD functions
    │   ├── useAuth.ts          # FAKE/test auth using localStorage (no Firebase Auth)
    │   └── useClock.ts         # Ticking local time/date strings
    ├── lib/
    │   ├── wave.ts             # Decodes /wave records (live waveform)
    │   └── firebase.ts         # Initializes Firebase app/db/auth from env vars (null if not configured)
    ├── types/
    │   └── index.ts            # All shared TypeScript interfaces
    └── utils/
        ├── index.ts            # Thresholds, classification, formatting, analytics, CSV/Excel export, cn()
        └── intensity.ts        # PEIS from PGA (Worden 2012 + PHIVOLCS), alarm levels; port of the node's intensity.js
```

---

## 4. Routes

| URL | File | Who | What renders |
|---|---|---|---|
| `/` | `src/app/page.tsx` | Public | `<Dashboard />` with default `role="public"` |
| `/admin/login` | `src/app/admin/login/page.tsx` | Anyone | Login form; redirects to `/admin` if already logged in |
| `/admin` | `src/app/admin/page.tsx` | Admin | Redirects to `/admin/login` if no user; else `<Dashboard role="admin" ...props />` (loaded with `next/dynamic`, `ssr:false`) |

All pages are client components (`"use client"`). Because of `output: "export"`, there are no server routes, API routes or middleware.

---

## 5. Firebase Realtime Database schema

Paths can be overridden with env vars (defaults shown). All timestamps may be in **seconds or milliseconds**. `normalizeTimestamp()` converts values `< 10_000_000_000` (seconds) to ms, and missing values become `Date.now()`.

```
/readings/{ts}                     # written by the node (before: ESP32 devices)
    magnitude: number              # TOTAL acceleration incl. gravity, m/s2 (≈ 9.78 at rest)
    status?:  "WEAK" | "MODERATE" | "STRONG"   # optional; computed from magnitude if absent
    x: number, y: number, z: number            # ADXL355 axes, m/s2
    timestamp: number              # sec or ms
    pga?:     number               # gal, 0.1–25 Hz, gravity removed: highest of the 2-s window (2026-12-16)

/events/{start}                    # written by the node: one per detected event (2026-12-16)
    start, end: number             # epoch ms
    timestamp: number              # the strongest second
    pga: number                    # gal (band-limited peak) -> PEIS
    magnitude, status, x, y, z     # that second on the apps' scale (incl. gravity)

/sensors/{sensorId}                # written by ESP32 devices (heartbeat)
    name: string
    lastSeen: number               # sec or ms; drives online/offline
    online: boolean                # stored but NOT used for status; UI computes from lastSeen
    batteryVoltage: number
    solarVoltage: number
    firmware: string

/alerts/{pushId}                   # written BY THE ADMIN BROWSER (useAdminAlerts)
    sensorId: string
    sensorName: string
    type: "offline" | "recovered"
    timestamp: number (ms)

/announcements/{pushId}            # written by admin (useAnnouncements)
    title: string (<=80)
    message: string (<=280)
    tone: "info" | "maintenance" | "warning"
    active: boolean                # always true on create; there is no UI to deactivate
    createdAt: number (ms)
    createdBy: string              # admin email

/activityLogs/{pushId}             # written by admin (useAnnouncements)
    type: "announcement_created" | "announcement_updated" | "announcement_removed"
    message: string
    timestamp: number (ms)
    actor: string                  # admin email

/.info/connected                   # Firebase built-in: client connection state
```

Env vars (`.env.local`, all `NEXT_PUBLIC_*` so they are bundled into the client):
`FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_DATABASE_URL, FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID, FIREBASE_APP_ID`, plus optional `FIREBASE_READINGS_PATH, FIREBASE_SENSORS_PATH, FIREBASE_ALERTS_PATH, FIREBASE_ANNOUNCEMENTS_PATH, FIREBASE_ACTIVITY_LOGS_PATH` (each prefixed with `NEXT_PUBLIC_`).

---

## 6. Core domain rules (in `src/utils/index.ts`)

| Constant | Value | Meaning |
|---|---|---|
| `NORMAL_THRESHOLD` | `10.5` | magnitude at or above this is **MODERATE** |
| `STRONG_THRESHOLD` | `12` | magnitude at or above this is **STRONG** |
| `SENSOR_TIMEOUT_MS` | `60_000` | sensor is **unreachable** if `now - lastSeen > 60s` |

- `classifyMagnitude(m)`: returns `"WEAK"` if below 10.5, `"MODERATE"` if below 12, otherwise `"STRONG"`.
- Colors: WEAK is green `#22C55E`/`#10B981`, MODERATE is yellow `#F59E0B`, STRONG is red `#EF4444` (`getMagnitudeColor`, `getStatusColor`, `getStatusBg`).
- `getAlertLevel(m)` maps to `NORMAL | MODERATE | HIGH` with a message, description and color (used only by the unused `AlertPanel`).
- **Intensity (`src/utils/intensity.ts`, 2026-12-16), the primary reading:** `peis(pga)` = PEIS I–X from the band-limited PGA (gal): Worden et al. (2012) PGA → MMI, then PEIS ≈ MMI. Thresholds (gal): II 0.8, III 2.9, IV 12.9, V 44.5, VI 83, VII 155, VIII 288, IX 1000. Colour group (`tone`): I–III green, IV–V yellow, VI+ red (`TONE_COLOR`). `ALERT_LEVEL` = 4 (alarm), `NOTICE_LEVEL` = 3 (notice). Same code as the node's `web/ui/assets/js/utils/intensity.js`: keep them in step. WEAK/MODERATE/STRONG (10.5 / 12) is still the app status in the export and the event table filter is by PEIS colour group.

---

## 7. Data flow

### 7.1 Big picture

```
 ESP32 + MPU6050 ──writes──► Firebase RTDB ◄──reads/writes── Browser (this app)
                              /readings                          │
                              /sensors                           │
                              /alerts  ◄──── written by admin browser
                              /announcements, /activityLogs ◄── written by admin UI
```

### 7.2 Public page (`/`)

```
page.tsx
  └─ <Dashboard role="public">
       ├─ useSeismicData()  ── onValue(/readings, orderByKey, limitToLast(500))
       │                     ── onValue(.info/connected)
       │     returns { liveData, history, chartData, isConnected, isLoading, error, lastUpdate }
       ├─ useAnnouncements() ── onValue(/announcements last 20), onValue(/activityLogs last 50)
       │
       ├─ useLiveStatus() → connecting ? <LoadingScreen/>
       ├─ offline ? <OfflineScreen/> instead of the panels below ("See past records" shows them with <OfflineBanner/>)
       ├─ <Header isConnected lastUpdate role ...>   (uses useClock internally)
       ├─ <AnnouncementBanner announcements>         (public only, newest active one)
       ├─ Location label (useLocations: the admin's choice, else the node's own label)
       ├─ <KPICards liveData history isConnected>    (4 cards for public)
       ├─ Activity trend BarChart (inline in Dashboard; day/week/monthly buckets of history count)
       ├─ Overview card (live magnitude, connection, last update)
       ├─ <Seismograph history currentMagnitude>
       ├─ <XYZChart chartData>
       ├─ <MagnitudeHistory history>
       ├─ <AnalyticsPanel history>   → computeAnalytics(history)
       └─ <EventTable history>       → exportCSV / exportExcel(filtered rows)
```

### 7.3 Admin page (`/admin`)

```
admin/page.tsx
  ├─ useAuth()           → { user, isAuthLoading, logOut }   (localStorage test session)
  │     no user → router.replace("/admin/login")
  ├─ useSensors()        → { sensors: SensorWithState[], now }  (re-computed every 1s)
  ├─ useAdminAlerts(sensors, user) → { alerts, toasts, dismissToast }
  └─ <Dashboard role="admin" user sensors sensorNow alerts toasts onDismissToast onLogout>
        everything from the public page EXCEPT AnnouncementBanner, PLUS:
        ├─ left sidebar: Announcements / Activities buttons (open the modal), theme toggle, collapse
        ├─ Header: ADMIN badge, Download (CSV of full history), <NotificationCenter alerts sensors>, email + logout
        ├─ KPICards: all 6 cards
        ├─ <NodeStatusPanel report sensors now>, <LocationPanel>, <SpecsPanel>, <PeriodPanel>  (useNodeReport, useLocations)
        ├─ <AdminAnnouncements view onPublish onUpdate onRemove ...>  (modal)
        └─ <AdminToasts toasts onDismiss>
```

### 7.4 How `useSeismicData` transforms readings

1. Snapshot `{pushId: reading}` is mapped with `normalizeReading()`: numbers coerced, timestamp normalized, missing `status` computed with `classifyMagnitude`, `pga` (null when absent) and `peis = peis(pga)`.
2. Sorted **newest first** and stored as `history` (up to 500).
3. `liveData = history[0]` (latest reading).
4. `lastUpdate = new Date(history[0].timestamp)`.
5. `chartData` = history reversed (oldest first), last 100, mapped to `ChartDataPoint` with `time = "HH:mm:ss"`.
6. If `db` is null (no env config), the hook sets loading false and returns empty data with no error.

### 7.5 Sensor online/offline and alert flow

1. `useSensors` subscribes to `/sensors` and runs a `setInterval` every 1s to update `now`.
2. For each sensor: `ageMs = now - lastSeen`, `computedOnline = ageMs <= 60s`, `unreachable = !computedOnline`.
3. `useAdminAlerts` keeps a `previousStates` ref (`sensorId → online`). On each `sensors` change after the first run, if a sensor's state **flips**:
   - pushes a record to `/alerts` (`type: "offline" | "recovered"`)
   - adds a local `AdminToast` ("Sensor X unreachable" / "Sensor X recovered")
   - The first run only records baseline states and creates no alerts.
4. It also subscribes to `/alerts` (last 50 by timestamp) for the `NotificationCenter` list.
5. `NotificationCenter` badge = number of currently unreachable sensors. Each alert row shows "Still down" or "Recovered" based on the sensor's **current** state.

> Important: alerts are produced **only while an admin has `/admin` open**. Two admins open at once means duplicate alert records. No server-side job does this.

### 7.6 Announcements flow

- Admin opens the modal from the sidebar, then the form calls `createAnnouncement` / `updateAnnouncement` / `removeAnnouncement` (in `useAnnouncements`).
- Each write also pushes an `/activityLogs` entry (actor = `user.email` or `"Administrator"`).
- Public dashboards are subscribed to `/announcements`, so `AnnouncementBanner` updates live and shows the **newest `active` one only**.
- Remove asks `window.confirm` first. Edit fills the form with the existing values and sets `editingId`.

---

## 8. File-by-file reference

### Config / infra
- **`next.config.ts`**: `reactStrictMode: true`, `output: "export"` (static HTML/JS into `out/`). Because of this there are no server features, no `next/image` optimization, and no API routes.
- **`wrangler.toml`**: Worker `seismic-web`, `main = src/worker.ts`, `[assets] directory = "out"`, binding `ASSETS`.
- **`src/worker.ts`**: `fetch(request, env)` returns `env.ASSETS.fetch(request)`, i.e. it just serves static files.
- **`package.json` scripts**: `dev`, `build`, `start`, `lint`, `cf:build` (= next build), `preview` (build + `wrangler dev`), `deploy` (build + `wrangler deploy`), `cf-typegen`.
- **`tailwind.config.ts`**: colors `navy`, `surface`, `accent.{blue,green,yellow,red}`; fonts Inter / JetBrains Mono; shadows `glow`, `glow-green/red/yellow`; animations `shimmer`, `pulse-slow`, `spin-slow`; `darkMode: ["class"]`.
- **`src/app/globals.css`**: Google Fonts import, Tailwind layers, CSS variables, grid background, custom scrollbar and keyframe classes (e.g. `status-dot`, `alert-strong`).

### `src/lib/firebase.ts`
Builds the config from `NEXT_PUBLIC_FIREBASE_*`. Only if apiKey, authDomain, projectId, databaseURL and appId all exist does it `initializeApp` (singleton via `getApps()`), `getDatabase`, `getAuth`. Exports `app`, `db`, `auth`, which **may be `null`**. Every hook checks `if (!db)` first.

### `src/types/index.ts`
- `SeismicReading` {magnitude, status, x, y, z, timestamp, pga?}; `SeismicHistoryEntry` adds `id`, `pga: number | null`, `peis: PeisInfo | null`.
- `SeismicEventRecord` (the /events record); `SeismicEvent` adds `id`, `durationS`, `peis`.
- `IntensityStatus` = `"WEAK" | "MODERATE" | "STRONG"`.
- `AlertLevel` {level NORMAL|MODERATE|HIGH, message, description, color}.
- `AnalyticsData` {averagePga, peakPga, lowestPga (gal or null), dailyEventCount, eventsPerHour (detected events), mostFrequentIntensity (PeisInfo or null)}.
- `ChartDataPoint` {time, magnitude, x, y, z, timestamp, status?, pga}.
- `SensorNode` {id, name, lastSeen, online, batteryVoltage, solarVoltage, firmware}; `SensorWithState` adds {computedOnline, unreachable, ageMs}.
- `AlertEvent` {id, sensorId, sensorName?, type offline|recovered, timestamp}.
- `AdminToast` {id, sensorId, message, type, timestamp}.
- `AnnouncementTone` = info|maintenance|warning; `Announcement` {id, title, message, tone, active, createdAt, updatedAt} (normalized by `lib/announcements.ts`; stored format in the contract).
- `ActivityLogEntry` {id, type, message, timestamp, actor}.

### `src/utils/index.ts`
- `cn(...)`: `clsx` + `tailwind-merge` class combiner (used everywhere).
- `normalizeTimestamp`, `classifyMagnitude`, thresholds (see §6).
- `formatTimestamp` returns `"MMM dd, yyyy HH:mm:ss"`, `formatTime` returns `"HH:mm:ss"`, `formatRelativeTime(ts, now)` returns `"12s ago"`, `"5m ago"`, `"3h ago"` or `"2d ago"`.
- `getStatusColor`, `getStatusBg` (Tailwind class strings), `getMagnitudeColor` (hex), `getAlertLevel`.
- `computeAnalytics(history, events)`: average, peak and lowest **PGA** of the readings; **events** in the last 24h / 1h; most frequent PEIS among events (as the node's `SeismicModel.analytics`).
- `exportCSV(rows, {isoTime})`: readings or events (events by start time), columns as the node's export: Timestamp, PEIS, PGA (gal), Total accel. (m/s2), App status, X, Y, Z; downloads `seismic-events-yyyyMMdd-HHmmss.csv`.
- `exportExcel(rows)`: same columns, `await import("xlsx")`, `.xlsx` with sheet "Seismic Events".

### Hooks
- **`useSeismicData()`**: see §7.4. Constants `MAX_CHART_POINTS = 100`, `MAX_HISTORY_DISPLAY = 500`.
- **`useLiveStatus()`** (2026-12-26): the only source for LIVE / OFFLINE. `connecting` → `live` (connected to Firebase **and** newest reading ≤ 60 s old by Firebase server time) or the broken part: `internet` (this device), `service` (Firebase does not answer or refuses), `sensor` (Firebase answers, no new readings). A `HEAD /?probe=` to the site itself every 10 s while offline tells `internet` from the others. Lost connections get 10 s of grace; `retry()` reconnects Firebase. `useSeismicData().isConnected` only means "this browser is connected to Firebase": do not show it as LIVE.
- **`useEvents()`**: `/events` (`NEXT_PUBLIC_FIREBASE_EVENTS_PATH`, default `/events`), `orderByKey().limitToLast(500)`, newest first. Returns `{ events, available }`; a refused read (rules not published yet) gives an empty list, no error banner.
- **`useSensors()`**: see §7.5. Returns `{ sensors, now, error }`. Sensors sorted by name.
- **`useAdminAlerts(sensors, user)`**: see §7.5. Returns `{ alerts, toasts, dismissToast }`. Does nothing if there is no user or no db.
- **`useAnnouncements()`**: returns `{ announcements (newest first, ≤20), activities (newest first, ≤50), saveAnnouncement, removeAnnouncement }` (one atomic update incl. both logs, 2026-12-26). Write functions throw if `db` is null and use `Promise.all` for announcement + log writes.
- **`useAuth()`**: **Firebase Auth** (switched from the old hard-coded test login on 2026-12-14). `signIn(login, password)`: `login` is a username from `USERNAMES` (**SIM** → `admin@seismic.app`, 2026-12-26) or an email; `signInWithEmailAndPassword`, then requires the custom claim `admin: true` (fresh ID token); a non-admin account is signed out with "This account is not an administrator." `onAuthStateChanged` restores the session and drops non-admins. `logOut` = `signOut`. Admin accounts are created with `Seismic_App/tools/admin_bootstrap` (`npm run bootstrap`); the database rules check the same claim.
- **`useClock()`**: `{ time: "HH:mm:ss", date: "EEEE, MMMM dd, yyyy" }`, ticking every 1s.

### Pages
- **`app/layout.tsx`**: metadata (title "Seismic Monitoring Dashboard"), `<html class="dark">`, global CSS, sonner `<Toaster position="top-right">`.
- **`app/page.tsx`**: `<Dashboard />`.
- **`app/admin/page.tsx`**: auth guard and wiring of `useSensors` + `useAdminAlerts` into the Dashboard props (see §7.3).
- **`app/admin/login/page.tsx`**: split layout with a text panel and a username + password form (show/hide button; the made-up stats were removed 2026-12-26). It calls `signIn`, and on success goes to `router.replace("/admin")`. Includes a back link to `/`.

### Dashboard components
- **`Dashboard.tsx`** (main orchestrator). Props: `role`, `user`, `sensors`, `sensorNow`, `alerts`, `toasts`, `onDismissToast`, `onLogout`. Local state: `isDarkMode` (default **false**, light), `isSidebarCollapsed`, `trendPeriod` (`day|week|monthly`, default monthly), `adminModal` (`announcements|activities|null`). Computes `trendData` (24 hourly / 7 daily / 12 monthly buckets counting the node's detected **events** by start) and `downloadHistory()` = `exportCSV(history, {isoTime: true})` for the Header's Download button. Mounts `<QuakeAlert history>` on both pages. Passes `isDarkMode` to every child, because theming is done by props rather than Tailwind `dark:`.
- **`Header.tsx`**: eyebrow + title (differs public vs admin), translated lead line (public), LIVE/OFFLINE pill from `useLiveStatus`, **language select** (English / Bisaya / Filipino, `i18n/LangContext`), **Help & terms** button (`data-info="guide"`), theme toggle, "Admin Login" link (public) or ADMIN badge + Download + NotificationCenter + email/logout (admin). Bottom strip shows Data source (admin), Local time (`useClock`) and Latest reading.
- **`KPICards.tsx`**: as the node's dashboard: Current Intensity (PEIS + name; pulses at VI+), Ground Acceleration (PGA, gal), **Strongest Event** (the detected event with the highest PGA; until 2026-12-18 "Peak Intensity" = the highest single reading, changed after the expert review because knocks showed PEIS VIII), Total Events and Last Event (detected events; admin only), System Health. Public shows intensity/PGA/strongest/health. 2 cards per row on phones, labels wrap, 13 px small text, an (i) button on each card.
- **`QuakeAlert.tsx`** (2026-12-16, redone 2026-12-18 as a port of the node's full-screen `QuakeAlertView`): **full-screen** alarm, amber with dark text (PEIS IV–V) or red with white text (VI+), slow pulse (off with reduced motion), "EARTHQUAKE ALERT" (translated), the level + name + what people feel, a white card "DROP, COVER and HOLD ON" with Bantay's cover pose and the 3 numbered steps in the chosen language, "stay away from windows" / "go to an open area", peak PGA, big "I'm safe · close". Looping `public/audio/alarm.mp3` and vibration (again when the level rises) when the **2 newest readings (consecutive 2-s windows, ≤ 4.5 s apart) both reach PEIS IV** (`sustained()` in `utils/intensity.ts`, shared with the "Right now" card); the node needs 2 of 3 seconds, Firebase has one reading per 2 s. PEIS III the same way shows a silent green notice bar (20 s). Only NEW readings ≤ 30 s old **by Firebase server time** are checked (`serverOffset`, since 2026-12-26; before, a device clock > 30 s fast silenced the alarm). Escalates for a higher level, closes 60 s after the last qualifying reading, reopens after "I'm safe" only for a higher level or after 2 min. **Sound is always on (no mute)**: an AudioContext probe at load shows a **start screen** ("Turn on earthquake alerts · Start", Bantay, translated) only while the browser blocks sound, so the one tap browsers demand happens before an earthquake; the in-alarm "Tap the screen to hear the alarm" hint is only a fallback.
- **`StatusHero.tsx`** (2026-12-18, port of the node's `StatusHeroView`): the plain-language **"Right now"** card above the KPIs, moods loading / offline / **nopga** (web only: readings without `pga`) / calm / light (PEIS III) / alert (IV–V, solid amber + warning icon) / danger (VI+, solid red); texts in the chosen language; Bantay in calm/light/waiting only, never in a warning.
- **`NodeStatusPanel.tsx`**, **`LocationPanel.tsx`**, **`SpecsPanel.tsx`**, **`PeriodPanel.tsx`** (2026-12-27, replaced `SensorStatusPanel`): ports of the node's admin views, in the shared `Panel.tsx` card. No report for 100 s = UNREACHABLE; without `/nodeAdmin` data the status panel shows only the `/sensors` heartbeat. Requirements with `live: true` change by themselves (2026-12-28): a live gap is NOT MET (a fault now), another gap stays GAP (known limitation), and without a report for 100 s the live ones show NO DATA, never PASS.
- **`NotificationCenter.tsx`**: bell button with red count of unreachable sensors and a dropdown list of `alerts`.
- **`AdminToasts.tsx`**: fixed bottom-left stack of offline (red) / recovered (green) toasts with a dismiss X. They do not auto-dismiss.
- **`AdminAnnouncements.tsx`**: modal dialog with two views. **announcements**: form (title ≤120, message ≤2000, tone select, "Visible to the public") for publish or edit, plus a list with Edit/Delete. **activities**: list of activity log entries. Shows an error string if a Firebase write fails.
- **`AnnouncementBanner.tsx`**: first `active` announcement, icon/color by tone (warning = amber, maintenance = sky, info = indigo).
- **`AnalyticsPanel.tsx`**: six tiles from `computeAnalytics(history, events)`: Average/Peak/Lowest PGA (gal), Daily Event Count, Events Per Hour, Most Frequent Intensity (PEIS).
- **`EstimatorPanel.tsx`** (public, after Analytics; admin, below Specifications; `next/dynamic`, `ssr: false`), 2026-12-28: "Expected Shaking: Next 7 Days", a port of the node's EstimatorView. Data `src/data/shaking.json` generated by `SIM/tools/export_model.py`, rules `src/utils/shaking.ts`. Help texts: `node tools/gen_texts.cjs`.
- **`EventTable.tsx`**: the node's **detected events** (`useEvents`), columns Started, Intensity (PEIS), PGA (gal), Duration, Total (m/s²), X, Y, Z. Search (PEIS, name, total, time), filter by PEIS group (I–III / IV–V / VI+), sort on any column (default start desc), 10 rows per page, CSV/Excel export of the **filtered** set. The 500 Hz waveform files stay on the node.
- **`AlertPanel.tsx`**: "Alert Center" card using `getAlertLevel` on live magnitude with a threshold legend. **Not imported anywhere** and can be re-added to Dashboard.
- **`OfflineScreen.tsx`** (2026-12-26): `OfflineScreen` (public, replaces the dashboard: what is broken, device → server → sensor status, "this page cannot warn you now", local page link, Try again, See past records) and `OfflineBanner` (admin, and past records). Goes away by itself. Live values show "-" while offline. `QuakeAlert` stays mounted, so an open alarm survives a lost connection. Texts: `offline.*` in `webTexts.ts` (Bisaya/Filipino are drafts).
- **`public/sw.js` + `public/offline.html`** (2026-12-26, registered by `components/ServiceWorker.tsx`, production only): shown when the site itself cannot load; works after one earlier visit. Nothing else is cached. Change `VERSION` in `sw.js` when `offline.html` changes.
- **`ErrorBanner.tsx`**: "Firebase Connection Error" + message + Retry (admin only).
- **`LoadingScreen.tsx`**: pastel "Connecting to the sensor" screen with Bantay inside a turning ring (as on the node).
- **`EventTable.tsx`** on phones (< 640 px): one card per event instead of the wide table; empty log = Bantay "All quiet. Bantay keeps watch."

### Help, languages, mascot (2026-12-18, mirrored from the node's dashboard)
- **`src/i18n/`**: `glossaryData.ts` (Help & terms texts, PEIS I–X "what people feel", English / Bisaya / Filipino) and `i18nData.ts` (short phrases) are **generated** from the node's `SIM/web/ui/assets/js/utils/glossary.js`, `i18n.js` and `index.html` (Node `vm` script, 2026-12-18), and `bantaySprite.ts` from `core/Mascot.js`. **Web-only wording is in `webTexts.ts`**: exact-sentence swaps (no Wi-Fi/offline portal, one reading per 2 s, the alarm's "2 readings in a row", the 60-s online rule), English tech notes, and the `hero.nopga.*` phrases. `index.ts` applies them and exports `term()`, `felt()`, `translate()`; `LangContext.tsx` = `LangProvider` + `useLang()` (saved in `localStorage` `seismic-lang`, sets `<html lang>`). **The Bisaya and Filipino texts are drafts: a native speaker must check them.** Texts follow the ASD-STE100 writing rules (≤ 20 words per sentence; the web sentences were checked).
- **`components/help/`**: `HelpDialog.tsx` (native `<dialog>`; any `[data-info]` click opens a term; plain text, Bantay steps for the alarm, PEIS table with finer colours, folded English "For technical readers", chips to the other terms on the page; closes when the alarm opens via the `seismic:close-help` event), `InfoButton.tsx` (the (i) button), `Bantay.tsx` (`<BantaySprite/>` once in `app/layout.tsx`, `<Bantay pose="calm|light|wait|help|cover"/>`). `app/layout.tsx` wraps the pages in `LangProvider` and mounts the sprite + Help dialog.
- **Pastel light theme**: lavender page `#f5f2fb`, white cards with `#ece6f7` borders, periwinkle accent `#6d5ae6`, rounder cards; `tailwind.config.ts` tints `slate-50/100/200`. Dark mode and the status colours (green/yellow/red) are unchanged.

### Chart components
- **`Seismograph.tsx`**: since 2026-12-14 the same display as the node's offline dashboard (`SIM/web/ui/assets/js/charts/TraceChart.js` + `views/SeismographView.js`), drawn on a `<canvas>`: Show **All 3 (default since 2026-12-27, HNZ / HNN / HNE)**, Z only, or **Combined** = |a| of X/Y/Z drawn as a solid band from −peak to +peak per pixel column, centred like the axis traces / All 3 (X, Y, Z): stacked traces labelled simply Z (Vertical), Y, X (Horizontal) / Z only (network codes removed 2026-12-16, as on the node); each centred and auto-scaled with its ±gal scale, dashed time lines, a min/max envelope per pixel. Controls: time window 1/2/5/10 min (default 5), **Pause / Back to live** (replaced Freeze, 2026-12-18). **Interactive (2026-12-18, expert request, as on the node):** drag sideways to look back, pinch / Ctrl+wheel to zoom (20 s, about 10 readings, up to the window), tap or hover for a cursor with the time and each trace's gal value, double-tap / Back to live / Esc for live; arrows and +/- when focused; `touch-action: pan-y` keeps page scrolling; each trace scales to the readings on screen. Readout = the newest PGA (gal) + PEIS; legend PEIS I–III / IV–V / VI+, traces turn yellow/red at PEIS IV–V / VI+. **Input (2026-12-26):** the node's waveform from `/wave` (~50 samples/s, `useWave.ts`; right edge scrolls smoothly, zoom to 5 s, a gap > 1.5 s breaks the line). Fallback when there is none: `history` (the last 500 readings ≈ 16 min), gravity removed by subtracting each axis' mean over the window; the right edge is the newest reading, not `Date.now()`. A gap > 7 s breaks the line; "No new data from the sensor" after 15 s.
- **`XYZChart.tsx`**: LineChart of x (blue), y (green), z (amber) from `chartData`.
- **`MagnitudeHistory.tsx`**: "Intensity History": ComposedChart of the estimated intensity (MMI from `pga`, Y axis in Roman numerals I–VI+) of the last 100 readings (≈ 200 s), dashed lines at III (notice), IV (alarm) and VI, badge "Peak: PEIS x · y gal". "Waiting for PGA from the node..." while no reading has `pga`.

---

## 9. Run, build, deploy

```bash
npm install
cp .env.local.example .env.local   # fill Firebase values
npm run dev                         # http://localhost:3000
npm run build                       # static export -> ./out
npm run preview                     # build + wrangler dev (Cloudflare local)
npm run deploy                      # build + wrangler deploy (Cloudflare Workers)
```

Without Firebase env vars the app still runs. `db` is null, so every panel shows empty or waiting states and there is no error.

Admin login: a Firebase Auth account with the `admin` claim (e.g. `admin@seismic.app`, the same account as the mobile app). Without Firebase env vars, login is impossible ("Firebase is not configured").

---

## 10. Known quirks, gaps and TODOs (useful when changing the code)

1. **Auth is Firebase Auth** (since 2026-12-14): the `admin` claim is checked here and by the database rules. Never add a hard-coded password.
2. **Alerts are generated client-side** in the admin's browser (see §7.5). They are missed when no admin is online and duplicated when several admins are online. A Cloud Function would be the robust alternative.
3. (Fixed 2026-12-27: the unused Address selector was replaced by the node location label.)
4. **`<html class="dark">` is always set** in `layout.tsx`, so any Tailwind `dark:` classes (e.g. the trend period toggle) always apply, while the rest of the UI themes via the `isDarkMode` prop (default light). Theming is inconsistent.
5. **Theme state is not persisted.** It resets to light on reload, and the sidebar and Header each toggle the same Dashboard state.
6. `AlertPanel.tsx` is unused. The `@radix-ui/*` and `class-variance-authority` packages are unused.
7. One exporter, `utils.exportCSV` (EventTable: events, formatted timestamps; Header Download: readings, ISO timestamps).
8. "Peak Intensity" and the PGA analytics are over the loaded history only (≤ 500 readings ≈ 16 min), as the subtitle says ("since HH:MM:SS").
9. `sensor.online` from the DB is ignored. Status is purely `lastSeen` within 60s, so device clocks must be synced (NTP) or sensors will appear offline.
10. (Fixed 2026-12-26: the editor has "Visible to the public".)
11. The admin password is never in this repo (it is public). Set it with `npm run bootstrap -- --set-password` in `Seismic_App/tools/admin_bootstrap`; the mobile admin login uses the same account.
12. README is partly outdated (says Next 15, Vercel, and an older file tree).

---

## 11. Conventions for making changes

- All components are client components. Add `"use client"` to new hooks and components that use state or effects.
- Import with the `@/` alias (`@/hooks/...`, `@/utils`, `@/types`).
- New Firebase data: add a type in `src/types/index.ts`, a hook in `src/hooks/` that uses `onValue` + cleanup and guards `if (!db)`, normalize timestamps with `normalizeTimestamp`, then pass the data down from `Dashboard.tsx` (or from `admin/page.tsx` for admin-only data).
- Make paths configurable with `process.env.NEXT_PUBLIC_FIREBASE_<NAME>_PATH || "/default"`.
- Styling: Tailwind classes merged with `cn()`. Pass `isDarkMode` to components and branch class strings on it.
- Magnitude thresholds live **only** in `utils/index.ts` (`NORMAL_THRESHOLD`, `STRONG_THRESHOLD`). Some charts and the AlertPanel legend also hard-code `10.5` / `12`, so update those too if the thresholds change.
- Keep the app compatible with `output: "export"`: no API routes, no server actions, no `getServerSideProps`-style data fetching.
