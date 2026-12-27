"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { onValue, push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "@/lib/firebase";
import type { Actor } from "@/lib/announcements";
import { addChanges, readPlace, removeChanges, selectChanges } from "@/lib/locations";
import type { NodePlace, SavedLocation } from "@/types/node";

const LABEL = process.env.NEXT_PUBLIC_FIREBASE_NODE_LABEL_PATH || "/nodeLabel";
const ACTIVITY_LOGS = (
  process.env.NEXT_PUBLIC_FIREBASE_ACTIVITY_LOGS_PATH || "/activityLogs"
).replace(/^\//, "");

export function useLocations() {
  const [nodeLabel, setNodeLabel] = useState<NodePlace | null>(null);
  const [saved, setSaved] = useState<SavedLocation[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  // false until the first answer; stays false when the rules are not published.
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!db) return;
    const stopLabel = onValue(
      ref(db, LABEL),
      (snapshot) => {
        const nodes = snapshot.val() as Record<string, unknown> | null;
        setNodeLabel(nodes ? readPlace(Object.values(nodes)[0]) : null);
      },
      () => setNodeLabel(null),
    );
    const stopLocations = onValue(
      ref(db, "locations"),
      (snapshot) => {
        const value = snapshot.val() as { current?: string; saved?: Record<string, unknown> } | null;
        setSaved(
          Object.entries(value?.saved ?? {}).flatMap(([id, entry]) => {
            const place = readPlace(entry);
            return place ? [{ id, ...place }] : [];
          }),
        );
        setCurrentId(value?.current ?? null);
        setAvailable(true);
      },
      () => setAvailable(false),
    );
    return () => {
      stopLabel();
      stopLocations();
    };
  }, []);

  const current = useMemo(
    () => saved.find((l) => l.id === currentId) ?? null,
    [saved, currentId],
  );

  const write = useCallback(
    async (actor: Actor, build: (c: Parameters<typeof selectChanges>[0]) => Record<string, unknown>) => {
      if (!db) throw new Error("Firebase database is not configured.");
      await update(
        ref(db),
        build({
          activityId: push(ref(db, ACTIVITY_LOGS)).key!,
          actor,
          now: serverTimestamp(),
          activityLogsPath: ACTIVITY_LOGS,
        }),
      );
    },
    [],
  );

  return {
    available,
    nodeLabel,
    saved,
    current,
    /** What the website shows: the chosen location, else the node's own label. */
    shown: current ?? nodeLabel,
    select: (location: SavedLocation | null, actor: Actor) =>
      write(actor, (c) => selectChanges(c, location)),
    add: (place: NodePlace, show: boolean, actor: Actor) =>
      write(actor, (c) =>
        addChanges(c, { ...place, id: push(ref(db!, "locations/saved")).key! }, show),
      ),
    remove: (location: SavedLocation, actor: Actor) =>
      write(actor, (c) => removeChanges(c, location, location.id === currentId)),
  };
}
