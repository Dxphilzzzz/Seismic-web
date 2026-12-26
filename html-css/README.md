# Seismic Dashboard — HTML / CSS version

A framework-free rebuild of the Next.js dashboard UI (`../src`), with the same
three screens:

| Page          | Next.js route  | What it shows                                                                  |
| ------------- | -------------- | ------------------------------------------------------------------------------ |
| `index.html`  | `/`            | Public dashboard with KPIs, trend, seismograph, axes, history, analytics and event log |
| `login.html`  | `/admin/login` | Test admin sign-in (`admin@seismic.local` / `admin123`)                        |
| `admin.html`  | `/admin`       | Public dashboard plus sidebar, sensor status, notifications, toasts and the announcements modal |

**Run it:** open `index.html` in a browser by double-clicking it. You don't
need a build step, a server or `npm install`. Fonts load from Google Fonts,
and the page falls back to system fonts when offline.

Data is **simulated** (`assets/js/services/Mock*Service.js`), so every panel is
live: a new reading arrives every 2s, and the *Mati* node drops offline about
10s after you load `admin.html`, which shows the toast and notification flow.
Announcements are stored in `localStorage`. Publish one in the admin tab and
it appears in an open public tab.

---

## Folder structure

```
html-css/
├── index.html · admin.html · login.html     # markup only; one page per route
└── assets/
    ├── css/
    │   ├── main.css                         # entry; @imports the layers in order
    │   ├── base/        tokens · reset · typography · icons
    │   ├── layout/      app-shell · header · sidebar · grid
    │   ├── components/  button · badge · card · form · kpi · chart · table ·
    │   │                sensor · notification · toast · modal · banner · loader
    │   ├── pages/       login
    │   └── utilities.css                    # tone/state mappings, helpers (last)
    └── js/
        ├── boot/theme.js                    # applies saved theme before paint
        ├── core/        namespace · EventEmitter · Model · View · Icons
        ├── config.js                        # thresholds, limits, routes, storage keys
        ├── utils/       format · storage · intensity · exporter
        ├── services/    MockSeismicService · MockSensorService
        ├── models/      Preferences · Auth · Seismic · Sensor · Alert · Announcement
        ├── charts/      SvgChart (base) · LineChart · BarChart
        ├── views/       one class per UI region (Header, Kpi, Seismograph, …)
        ├── controllers/ DashboardController · LoginController
        └── pages/       public · admin · login           # entry points
```

## Architecture (MVC)

```
 Service ──events──▶ Model ──"change"──▶ Controller ──render(data)──▶ View ──▶ DOM
                       ▲                     │                          │
                       └──── mutations ──────┴──◀── callbacks (intent) ─┘
```

- **Services** are data sources. They emit `connection`, `history`, `reading`
  and `sensors` events. They are the only part that knows where data comes from.
- **Models** (`core/Model` subclasses) hold state and business rules, such as
  classification, analytics, trend buckets, event queries, sensor timeouts and
  alert detection. They never touch the DOM.
- **Views** (`core/View` subclasses) bind to **existing HTML**. They write text
  into `[data-bind]` elements, toggle `data-status` / `data-state` / `hidden`,
  and clone `<template>`s for lists with keyed reuse. They report user actions
  through callbacks and never call models.
- **Controllers** create everything and wire it together. `DashboardController`
  serves both dashboards. The `role` option adds the admin-only parts.

### CSS conventions

- **Tokens first.** Components use semantic variables only (`--bg-surface`,
  `--text-muted`, …). Dark mode is a single `[data-theme="dark"]` block in
  `tokens.css`.
- **`--tone` pattern.** Badges, icon tiles, KPI cards, chart lines and buttons
  are tinted by one custom property, `--tone`, using `color-mix()`. A `.tone-*`
  class sets it, and so does live data through attributes:
  `[data-status="STRONG"]` gives red and `[data-state="online"]` gives green.
  JavaScript never writes colours.
- **BEM-style names** (`.kpi__value`, `.btn--accent`). There is one file per
  component.
- **State in attributes, not classes.** Examples: `data-collapsed` on the
  sidebar, `data-view` and `data-editing` on the modal, and `aria-sort` on
  table headers.

## Connecting real Firebase later

Write a `FirebaseSeismicService` (and a sensor equivalent) that extends
`core/EventEmitter` and emits the **same events** as the mock services. Use
`onValue(/readings)` → `history`/`reading` and `.info/connected` → `connection`.
Load it in place of the mock in the page `<script>` list and swap the class in
`DashboardController`. Models, views and CSS don't change.

## Notes

- Classic `<script defer>` files under a single `window.Seismic` namespace are
  used instead of ES modules, so pages work over `file://`. Script order in the
  HTML matters (core → utils → services → models → charts → views → controller).
- `main.css` uses `@import` for readability. For production, bundle it into one
  file, for example with `npx lightningcss --bundle --minify assets/css/main.css -o app.min.css`.
- Requires a modern browser (`color-mix()`, `<dialog>`, private class fields):
  Chrome/Edge 111+, Firefox 113+, Safari 16.4+.
- As in the original, admin auth is **test-only** (localStorage), and the
  address picker is UI-only.
