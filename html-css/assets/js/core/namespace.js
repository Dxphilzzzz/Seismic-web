/*
 * Root namespace.
 *
 * The app uses classic <script defer> files (not ES modules) so every page
 * works when opened straight from disk via file://. Each file is an IIFE
 * that registers its class on this single global, grouped by MVC layer:
 *
 *   Seismic.core         base classes (EventEmitter, Model, View, Icons)
 *   Seismic.utils        pure helpers (formatting, storage, export)
 *   Seismic.services     data sources (mock now, Firebase later)
 *   Seismic.models       application state + business rules
 *   Seismic.charts       SVG chart renderers
 *   Seismic.views        DOM binding for one UI region each
 *   Seismic.controllers  wire services → models → views, handle user intent
 */
window.Seismic = {
  config: null,
  core: {},
  utils: {},
  services: {},
  models: {},
  charts: {},
  views: {},
  controllers: {},
};
