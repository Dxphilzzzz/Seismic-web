"use client";

/*
 * The live waveform for the seismograph. It uses download quota (about 3 MB an
 * hour), so it only listens while the chart is on the screen; coming back
 * continues after the newest record it already has.
 *
 * Returns null when there is no fresh waveform (the node does not send one, or
 * it is behind the readings): the seismograph then draws the 2-second readings.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  onChildAdded,
  onChildChanged,
  orderByChild,
  query,
  ref,
  startAt,
  type DataSnapshot,
} from "firebase/database";
import { db } from "@/lib/firebase";
import { WAVE_KEEP_MS, decodeWave, joinWave, type Trace } from "@/lib/wave";

const STALE_MS = 20_000; // this far behind the newest reading: not usable
const LEAVE_MS = 10_000; // keep listening this long after the chart leaves the screen
const JOIN_MS = 100; // the first load is up to 300 records: join them once

/** True while the element is on the screen and the tab is visible. */
function useOnScreen(box: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let inView = false;
    let timer = 0;
    const update = () => {
      window.clearTimeout(timer);
      if (inView && !document.hidden) setOn(true);
      else timer = window.setTimeout(() => setOn(false), LEAVE_MS);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        update();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [box]);
  return on;
}

export function useWave(
  box: RefObject<HTMLElement | null>,
  windowMs: number,
  newestReading: number,
): Trace | null {
  const [wave, setWave] = useState<Trace | null>(null);
  const records = useRef(new Map<number, Trace>());
  const loadedFrom = useRef(Infinity);
  const newestReadingRef = useRef(newestReading);
  newestReadingRef.current = newestReading;
  const onScreen = useOnScreen(box);
  const ready = newestReading > 0;

  useEffect(() => {
    if (!db || !onScreen || !ready) return;
    const map = records.current;
    // The window ends at the newest reading (the node's clock), like the chart.
    const from = newestReadingRef.current - Math.min(windowMs, WAVE_KEEP_MS) - 2_000;
    const have = map.size ? Math.max(...map.keys()) : 0;
    // Continue after what is already here, unless the window got wider or it was long ago.
    const resume = have > from && loadedFrom.current <= from;
    if (!resume) loadedFrom.current = from;
    let timer = 0;
    const add = (snapshot: DataSnapshot) => {
      const record = decodeWave(snapshot.val());
      if (!record) return;
      map.set(record.t[0], record);
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        const oldest = Math.max(...map.keys()) - WAVE_KEEP_MS;
        for (const t of map.keys()) if (t < oldest) map.delete(t);
        setWave(joinWave(map.values()));
      }, JOIN_MS);
    };
    const failed = () => {
      map.clear();
      setWave(null); // e.g. the rules without /wave: keep the 2-second view
    };
    const q = query(ref(db, "/wave"), orderByChild("t"), startAt(resume ? have + 1 : from));
    const stops = [onChildAdded(q, add, failed), onChildChanged(q, add, failed)];
    return () => {
      stops.forEach((stop) => stop());
      window.clearTimeout(timer);
    };
  }, [onScreen, ready, windowMs]);

  const last = wave?.t[wave.t.length - 1] ?? 0;
  return last && newestReading - last < STALE_MS ? wave : null;
}
