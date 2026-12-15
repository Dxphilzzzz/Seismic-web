"use client";

/*
 * Events detected by the node (STA/LTA + "sustained shaking" check, see
 * SIM/acquisition/detector.py), written once each to /events/{start ms} by the
 * node's uplink. This is what the node's own dashboard counts as an "event":
 * the event log, Total/Last Event, the activity trend and daily/hourly counts
 * use these, never the 2-s readings.
 *
 * Until the rules with /events are published, reading the path is refused:
 * the list just stays empty (available = false), nothing breaks.
 */

import { useEffect, useState } from "react";
import { limitToLast, onValue, orderByKey, query, ref } from "firebase/database";
import { db } from "@/lib/firebase";
import type { SeismicEvent, SeismicEventRecord } from "@/types";
import { classifyMagnitude, normalizeTimestamp } from "@/utils";
import { peis } from "@/utils/intensity";

const MAX_EVENTS = 500;

function normalizeEvent(id: string, value: Partial<SeismicEventRecord>): SeismicEvent {
  const start = normalizeTimestamp(value.start ?? Number(id));
  const end = Math.max(start, normalizeTimestamp(value.end ?? start));
  const pga = Math.max(0, Number(value.pga ?? 0)) || 0;
  const magnitude = Number(value.magnitude ?? 0);
  return {
    id,
    start,
    end,
    timestamp: normalizeTimestamp(value.timestamp ?? start),
    pga,
    magnitude,
    status: value.status ?? classifyMagnitude(magnitude),
    x: Number(value.x ?? 0),
    y: Number(value.y ?? 0),
    z: Number(value.z ?? 0),
    durationS: Math.round((end - start) / 100) / 10 || 1,
    peis: peis(pga)!,
  };
}

export function useEvents() {
  const [events, setEvents] = useState<SeismicEvent[]>([]);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!db) return;
    const path = process.env.NEXT_PUBLIC_FIREBASE_EVENTS_PATH || "/events";
    const eventsRef = query(ref(db, path), orderByKey(), limitToLast(MAX_EVENTS));
    return onValue(
      eventsRef,
      (snapshot) => {
        const data = snapshot.val() as Record<string, Partial<SeismicEventRecord>> | null;
        setEvents(
          data
            ? Object.entries(data)
                .map(([id, value]) => normalizeEvent(id, value))
                .sort((a, b) => b.start - a.start)
            : [],
        );
        setAvailable(true);
      },
      () => {
        // Rules without /events yet (permission denied): no events, no error banner.
        setEvents([]);
        setAvailable(false);
      },
    );
  }, []);

  /** Newest first. */
  return { events, available };
}
