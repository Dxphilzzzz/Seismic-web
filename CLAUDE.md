# Seismic-web: context for Claude sessions

BSIT capstone, Davao Oriental State University – Banaybanay Extension Campus: *Solar-Powered IoT Seismic Intensity Monitoring and Early Warning System*. This repo is the **public + admin web dashboard** (Next.js, static export, Firebase JS SDK, no backend).

## Read first
1. **[FIREBASE_CONTRACT.md](FIREBASE_CONTRACT.md)**: the Firebase paths, exact fields, accounts and rules shared by the three repos. An identical copy is in each repo; when you change it, copy it to the other two.
2. **[webapp.md](webapp.md)**: full description of this codebase (structure, data flow, quirks). If it and the code disagree, the code wins.

## The three repos (same parent folder `C:\Users\ciman\Documents\CAPSTONE\Earthquake\`)
| Repo | What | Context file |
|---|---|---|
| `SIM/` | The seismic node: Orange Pi One + ADXL355, Python services, offline Wi-Fi dashboard, **Firebase uplink**. Not a git repo. | `SIM/CLAUDE.md`, progress in `SIM/workflow/PROGRESS.md` |
| `Seismic-web/` | This repo | this file + `webapp.md` |
| `Seismic_App/` | Flutter mobile app; also owns `database.rules.json` and `tools/admin_bootstrap/` (admin + sensor accounts, Firebase prune) | `Seismic_App/CLAUDE.md` + `mobileapp.md` |

## Status (2026-12-14)
- The data source is changing from the old ESP32 + MPU6050 to the Orange Pi node. The node writes **the same** `/readings` records (6 fields, magnitude with gravity in m/s², thresholds 10.5 / 12), one every 2 s, plus a `/sensors/banaybanay-01` heartbeat every 30 s. **No code change is needed in this repo**: `useSeismicData.ts` and `useSensors.ts` already read `/readings` and `/sensors`.
- The node's uplink is **live since 2026-12-14** (one reading per 2 s + heartbeat). The database rules from `Seismic_App/database.rules.json` were published the same day.
- **Admin login = Firebase Auth** with the `admin` claim (`src/hooks/useAuth.ts`, since 2026-12-14; the old hard-coded test login is gone). Admin writes (announcements, `activityLogs`, `alerts`) are rejected by the rules without the claim.
- **Live Seismograph** (`src/components/charts/Seismograph.tsx`, 2026-12-14, updated 2026-12-16) is a port of the node dashboard's canvas trace chart (`SIM/web/ui/assets/js/charts/TraceChart.js`): All 3 (default since 2026-12-27; HNZ / HNN / HNE, no station name) / Z only / Combined, window 1/2/5/10 min, Freeze. Since 2026-12-26 it draws the node's real ~50 samples/s waveform from `/wave` (`src/hooks/useWave.ts`, `src/lib/wave.ts`), downloaded only while the chart is on the screen; without it, it falls back to the 1 reading per 2 s, minus each axis' window mean; keep the two charts in step when changing either.
- Hosted on **Cloudflare Workers** (`seismic-web`). **Workers Builds auto-deploys every push to `main`** (confirmed 2026-12-16), so pushing to `main` = going live. Manual alternative: `wrangler login` fails on the user's PC (OAuth request_forbidden): deploy with `$env:CLOUDFLARE_API_TOKEN` + `$env:CLOUDFLARE_ACCOUNT_ID`, `npm run deploy`. `.env.local` (copied from `.env.local.example`) must exist at build time.
- Old ESP32 data under `seismic/history` / `seismic/live` is not read by this app (broken timestamps). Leave it or delete it in the console.

## Matched to the node's dashboard (2026-12-16)
- Intensity first, like the node's offline dashboard: PEIS from `pga` (`src/utils/intensity.ts` = port of `SIM/web/ui/assets/js/utils/intensity.js`; keep in step), KPIs Current Intensity / PGA / Peak Intensity (+ Total/Last Event on admin), "Intensity History" chart, Analytics in PGA, the gravity-included value only as "Total acceleration".
- Event log, trend, event counts come from the node's detected events (`/events`, `src/hooks/useEvents.ts`), no longer from every reading.
- Earthquake alarm (`src/components/dashboard/QuakeAlert.tsx`, port of the node's `QuakeAlertView`): modal + `public/audio/alarm.mp3` + vibration when the 2 newest readings (consecutive 2-s windows) reach PEIS IV; silent notice at III.
- Seismograph: All 3 by default (2026-12-27), traces named HNZ / HNN / HNE (Z / Y / X; HN = accelerometer, no location in the name), Combined (solid centred band) as an option, readout PGA + PEIS, colours by PEIS.
- **Data needs three steps (see the contract):** publish `Seismic_App/database.rules.json` (adds `pga` + `/events`), deploy this app, then set `firebase.send_pga_events: true` on the node. Until then the intensity panels say "Waiting for PGA from the node" and the event log is empty.

## Mirrored from the node's dashboard (2026-12-18)
- "Right now" card (`StatusHero.tsx`), (i) buttons + **Help & terms** window, **English / Bisaya / Filipino** switch (`src/i18n/`, generated from the node's texts; web-only wording in `src/i18n/webTexts.ts`), mascot **Bantay**, pastel light theme, **full-screen alarm** with DROP / COVER / HOLD ON steps, **sound always on** + start screen, **Strongest Event** KPI, phone layouts (2 KPI cards per row, event cards), **interactive seismograph** (drag, pinch, tap, double-tap). Details in `webapp.md` §8.
- When the node's Help texts change, regenerate `src/i18n/glossaryData.ts` / `i18nData.ts` / `bantaySprite.ts` from `SIM/web/ui` (a Node `vm` script reading `glossary.js`, `i18n.js`, `Mascot.js`, `index.html`; see `webapp.md`) and keep `webTexts.ts`' exact-sentence swaps matching.
- Until the node sends `pga` (rules publish + `send_pga_events: true`, see the contract), the "Right now" card says "Waiting for intensity data" and the intensity panels wait.

## LIVE / OFFLINE (2026-12-26)
- `src/hooks/useLiveStatus.ts` decides LIVE / OFFLINE and names the broken part (internet / server / sensor); `OfflineScreen.tsx` shows it, `public/offline.html` (via `public/sw.js`) when the site cannot load at all. Before this, LIVE only meant "browser connected to Firebase", also with the node off. Details in `webapp.md` §8.

## Admin page = the node's admin page (2026-12-27)
- The node's admin page (`SIM/web/ui/admin.html`) is the reference; this one copies it. `NodeStatusPanel`, `LocationPanel`, `SpecsPanel`, `PeriodPanel` (shared card: `Panel.tsx`) are ports of its views; keep them in step.
- Data: `useNodeReport.ts` reads `/nodeAdmin` (admins only, JSON strings, types in `types/node.ts`); `useLocations.ts` reads `/nodeLabel` + `/locations`. Live since 2026-12-27; the panels are empty without the rules or the node's `send_admin: true`.

## Expected Shaking: Next 7 Days (2026-12-28, copies the node)
- `EstimatorPanel.tsx`, the same card on the public page (after Analytics) and the admin page (below Specifications); it replaced the Seismic Activity Outlook and the estimator form. Loaded with `next/dynamic`, `ssr: false` (it starts with today's date).
- Numbers: `src/data/shaking.json`, GENERATED by `SIM/tools/export_model.py`; rules in `src/utils/shaking.ts` (keep in step with the node's `utils/shaking.js` and the app's `shaking.dart`). Texts `next7.*` come from the node. Never edit the JSON by hand.
- The range is the same for all 7 days on purpose (dates do not help: tested). Always a 3-level range and "Not a prediction". Never a daily chance, "danger" or a status colour; never connected to the alarm.
- `src/i18n/glossaryData.ts` / `i18nData.ts` are now generated with `node tools/gen_texts.cjs` (needs `SIM/` and `Seismic_App/` next to this folder).

## Rules for working in this repo
- **Don't change the reading/sensor schema or the 10.5 / 12 thresholds here alone.** It's a coordinated change: rules + mobile model + web types + node uplink (see the contract).
- The user may have uncommitted work. Don't revert or overwrite it.
- **Don't commit or push** unless the user asks. Never commit `.env.local` or any service-account key.
- Deployed path overrides: check `NEXT_PUBLIC_FIREBASE_*_PATH` in the hosting settings (the repo has `wrangler.toml`, i.e. Cloudflare; the README says Vercel). Unset means the defaults `/readings` and `/sensors`, which match the node.
- **Announcements:** one format shared with the mobile app since 2026-12-26 (`src/lib/announcements.ts`, twin of the app's `announcement_changes.dart`). See the contract before touching it.
- PGA and detected events came to this app on 2026-12-16, node health, GPS state and day/month/year comparison (admin only) on 2026-12-27. Still node-only: 500 Hz waveforms; battery/solar is 0 until the node has a monitor.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
