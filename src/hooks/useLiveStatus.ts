"use client";

/*
 * One answer to "is this page live, and if not, what is broken?"
 *
 *   connecting  first seconds after opening the page
 *   live        connected to Firebase AND the newest reading is ≤ 60 s old
 *   internet    this device has no internet
 *   service     the internet works, but Firebase does not answer (or refuses)
 *   sensor      Firebase answers, but the node stopped sending readings
 *
 * Before 2026-12-26 LIVE only meant "this browser is connected to Firebase",
 * so the page said LIVE while the node was off.
 *
 * To tell "no internet" from "Firebase problem" the page asks its own website
 * for a tiny answer (probe). navigator.onLine alone is not enough: it stays true
 * on a Wi-Fi without internet, such as the node's own access point.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { goOffline, goOnline } from "firebase/database";
import { db } from "@/lib/firebase";
import { SENSOR_TIMEOUT_MS } from "@/utils";

export type LiveStatus = "connecting" | "live" | "internet" | "service" | "sensor";
export type LiveProblem = Exclude<LiveStatus, "connecting" | "live">;

const GRACE_MS = 10_000; // short drops and a phone that wakes up are not "offline"
const PROBE_EVERY_MS = 10_000;
const PROBE_TIMEOUT_MS = 5_000;

async function siteReachable(): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), PROBE_TIMEOUT_MS);
  try {
    // Any answer counts, even an error page: it came over the internet.
    await fetch(`/?probe=${Date.now()}`, { method: "HEAD", cache: "no-store", signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

interface Input {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  /** Epoch ms of the newest reading, null when there is none. */
  newest: number | null;
  /** Firebase server time − this device's clock (a wrong phone clock must not matter). */
  serverOffset: number;
}

export function useLiveStatus(input: Input) {
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const [checking, setChecking] = useState(false);
  const inputRef = useRef(input);
  const lostSince = useRef<number | null>(null);
  const wokeAt = useRef(0);
  const lastTick = useRef(0);
  const reachable = useRef<boolean | null>(null);
  const probedAt = useRef(0);
  const probeId = useRef(0);

  const evaluate = useCallback(() => {
    const { isConnected, isLoading, error, newest, serverOffset } = inputRef.current;
    const now = Date.now();
    // Timers stop while a phone sleeps: give the connection time to come back.
    if (lastTick.current && now - lastTick.current > 5_000) wokeAt.current = now;
    lastTick.current = now;

    const lost = !db || !isConnected || isLoading || error !== null;
    const fresh = newest !== null && Math.abs(now + serverOffset - newest) <= SENSOR_TIMEOUT_MS;
    if (!lost) lostSince.current = null;
    else if (lostSince.current === null) lostSince.current = now;

    if (!lost && fresh) {
      reachable.current = null;
      probedAt.current = 0;
      probeId.current += 1; // ignore a probe still on its way
      setStatus("live");
      return;
    }

    if (!navigator.onLine) {
      setStatus("internet");
      return;
    }

    if (now - probedAt.current >= PROBE_EVERY_MS) {
      probedAt.current = now;
      const id = ++probeId.current;
      void siteReachable().then((ok) => {
        if (id !== probeId.current) return;
        reachable.current = ok;
        evaluateRef.current();
      });
    }

    const waitFrom = lost ? Math.max(lostSince.current ?? now, wokeAt.current) : wokeAt.current;
    if (now - waitFrom < GRACE_MS || reachable.current === null) return; // keep the last status
    setStatus(!reachable.current ? "internet" : lost ? "service" : "sensor");
  }, []);
  const evaluateRef = useRef(evaluate);

  const { isConnected, isLoading, error, newest, serverOffset } = input;
  useEffect(() => {
    inputRef.current = { isConnected, isLoading, error, newest, serverOffset };
    evaluate();
  }, [evaluate, isConnected, isLoading, error, newest, serverOffset]);

  useEffect(() => {
    const onNetwork = () => {
      probedAt.current = 0;
      reachable.current = null;
      evaluate();
    };
    const timer = window.setInterval(evaluate, 1000);
    window.addEventListener("online", onNetwork);
    window.addEventListener("offline", onNetwork);
    document.addEventListener("visibilitychange", evaluate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onNetwork);
      window.removeEventListener("offline", onNetwork);
      document.removeEventListener("visibilitychange", evaluate);
    };
  }, [evaluate]);

  useEffect(() => {
    if (!checking) return;
    const timer = window.setTimeout(() => setChecking(false), 3000);
    return () => window.clearTimeout(timer);
  }, [checking]);

  /** "Try again": reconnect to Firebase now instead of waiting for its next try. */
  const retry = useCallback(() => {
    setChecking(true);
    lostSince.current = null;
    probedAt.current = 0;
    if (db) {
      goOffline(db);
      goOnline(db);
    }
    evaluate();
  }, [evaluate]);

  return { status, checking, retry };
}
