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
- **Live Seismograph** (`src/components/charts/Seismograph.tsx`, 2026-12-14) is a port of the node dashboard's canvas trace chart (`SIM/web/ui/assets/js/charts/TraceChart.js`): BNBY.HNZ/HNN/HNE traces, window 1/2/5/10 min, Show All 3 / Z only / Combined, Freeze. Firebase has 1 reading per 2 s, so gravity is removed by subtracting each axis' window mean; keep the two charts in step when changing either.
- Hosted on **Cloudflare Workers** (`seismic-web`). `wrangler login` fails on the user's PC (OAuth request_forbidden): deploy with `$env:CLOUDFLARE_API_TOKEN` + `$env:CLOUDFLARE_ACCOUNT_ID`, `npm run deploy`. `.env.local` (copied from `.env.local.example`) must exist at build time.
- Old ESP32 data under `seismic/history` / `seismic/live` is not read by this app (broken timestamps). Leave it or delete it in the console.

## Rules for working in this repo
- **Don't change the reading/sensor schema or the 10.5 / 12 thresholds here alone.** It's a coordinated change: rules + mobile model + web types + node uplink (see the contract).
- The user may have uncommitted work. Don't revert or overwrite it.
- **Don't commit or push** unless the user asks. Never commit `.env.local` or any service-account key.
- Deployed path overrides: check `NEXT_PUBLIC_FIREBASE_*_PATH` in the hosting settings (the repo has `wrangler.toml`, i.e. Cloudflare; the README says Vercel). Unset means the defaults `/readings` and `/sensors`, which match the node.
- **Known issue (not fixed):** this app's `/announcements` format (`tone`, `active`, `createdBy`) differs from the mobile app's (`published`, `updatedAt`); the rules accept both. See the contract before touching announcements.
- **Later, planned:** show node-only data (PGA in gal, detected events instead of "every reading is an event", battery/solar). This needs new fields in the contract first.
