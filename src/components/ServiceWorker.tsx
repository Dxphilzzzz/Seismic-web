"use client";

import { useEffect } from "react";

/** Registers public/sw.js, which only shows public/offline.html when the site itself cannot load. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
