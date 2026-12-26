"use client";

import { useCallback, useEffect, useState } from "react";
import {
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  update,
  type Database,
} from "firebase/database";
import { db } from "@/lib/firebase";
import {
  deleteChanges,
  readAnnouncement,
  saveChanges,
  type Actor,
} from "@/lib/announcements";
import type {
  ActivityLogEntry,
  Announcement,
  AnnouncementInput,
} from "@/types";
import { normalizeTimestamp } from "@/utils";

const ANNOUNCEMENTS =
  process.env.NEXT_PUBLIC_FIREBASE_ANNOUNCEMENTS_PATH || "/announcements";
const ACTIVITY_LOGS =
  process.env.NEXT_PUBLIC_FIREBASE_ACTIVITY_LOGS_PATH || "/activityLogs";

const newChange = (database: Database, actor: Actor, id?: string) => ({
  id: id ?? push(ref(database, ANNOUNCEMENTS)).key!,
  logId: push(ref(database, "announcementLogs")).key!,
  activityId: push(ref(database, ACTIVITY_LOGS)).key!,
  actor,
  now: serverTimestamp(),
  announcementsPath: ANNOUNCEMENTS.replace(/^\//, ""),
  activityLogsPath: ACTIVITY_LOGS.replace(/^\//, ""),
});

export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);

  useEffect(() => {
    if (!db) return;
    const announcementsQuery = query(
      ref(db, ANNOUNCEMENTS),
      orderByChild("createdAt"),
      limitToLast(20),
    );
    const activitiesQuery = query(
      ref(db, ACTIVITY_LOGS),
      orderByChild("timestamp"),
      limitToLast(50),
    );
    const stopAnnouncements = onValue(announcementsQuery, (snapshot) => {
      const value = snapshot.val() as Record<string, unknown> | null;
      setAnnouncements(
        value
          ? Object.entries(value)
              .flatMap(([id, entry]) => readAnnouncement(id, entry) ?? [])
              .sort((a, b) => b.updatedAt - a.updatedAt)
          : [],
      );
    });
    const stopActivities = onValue(activitiesQuery, (snapshot) => {
      const value = snapshot.val() as Record<
        string,
        Omit<ActivityLogEntry, "id">
      > | null;
      setActivities(
        value
          ? Object.entries(value)
              .map(([id, entry]) => ({
                ...entry,
                id,
                timestamp: normalizeTimestamp(entry.timestamp),
              }))
              .sort((a, b) => b.timestamp - a.timestamp)
          : [],
      );
    });
    return () => {
      stopAnnouncements();
      stopActivities();
    };
  }, []);

  /** New (`existing` null) or edited announcement + both audit logs, in one atomic update. */
  const saveAnnouncement = useCallback(
    async (
      input: AnnouncementInput,
      existing: Announcement | null,
      actor: Actor,
    ) => {
      if (!db) throw new Error("Firebase database is not configured.");
      await update(
        ref(db),
        saveChanges(newChange(db, actor, existing?.id), input, existing),
      );
    },
    [],
  );

  const removeAnnouncement = useCallback(
    async (announcement: Announcement, actor: Actor) => {
      if (!db) throw new Error("Firebase database is not configured.");
      await update(
        ref(db),
        deleteChanges(newChange(db, actor, announcement.id), announcement.title),
      );
    },
    [],
  );

  return {
    announcements,
    activities,
    saveAnnouncement,
    removeAnnouncement,
  };
}
