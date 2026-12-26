/*
 * The announcement format shared with the mobile app (2026-12-26, see
 * FIREBASE_CONTRACT.md). Pure functions, no Firebase calls. The mobile twin is
 * Seismic_App/lib/services/announcement_changes.dart: keep the two in step.
 *
 * `published` (mobile) and `active` (web) both mean "visible to the public".
 * Every write sets both, so app versions from before this date also work.
 */
import type { Announcement, AnnouncementInput, AnnouncementTone } from "@/types";
import { normalizeTimestamp } from "@/utils";

const TONES: AnnouncementTone[] = ["info", "maintenance", "warning"];

export interface Actor {
  uid: string;
  email: string;
}

/** A stored record in either app's old format or the shared one; null = not usable. */
export function readAnnouncement(id: string, value: unknown): Announcement | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.title !== "string" || typeof v.message !== "string" || typeof v.createdAt !== "number") return null;
  const createdAt = normalizeTimestamp(v.createdAt);
  return {
    id,
    title: v.title,
    message: v.message,
    tone: TONES.includes(v.tone as AnnouncementTone) ? (v.tone as AnnouncementTone) : "info",
    active: (v.published ?? v.active) === true,
    createdAt,
    updatedAt: typeof v.updatedAt === "number" ? normalizeTimestamp(v.updatedAt) : createdAt,
  };
}

type Action = "created" | "updated" | "published" | "unpublished" | "deleted";

const ACTIVITY: Record<Action, [type: string, text: string]> = {
  created: ["announcement_created", "Saved draft announcement"],
  published: ["announcement_created", "Published announcement"],
  updated: ["announcement_updated", "Updated announcement"],
  unpublished: ["announcement_updated", "Hid announcement"],
  deleted: ["announcement_removed", "Removed announcement"],
};

interface Change {
  id: string;
  logId: string;
  activityId: string;
  actor: Actor;
  /** Firebase's server timestamp: the rules refuse times ahead of the server. */
  now: unknown;
  announcementsPath?: string;
  activityLogsPath?: string;
}

function logs(c: Change, title: string, action: Action, isNew: boolean): Record<string, unknown> {
  const [type, text] = ACTIVITY[action];
  return {
    // Mobile admin: "Announcement logs"
    [`announcementLogs/${c.logId}`]: {
      announcementId: c.id,
      title,
      action,
      actorUid: c.actor.uid,
      actorEmail: c.actor.email,
      timestamp: c.now,
    },
    // Web admin: "Activities"
    [`${c.activityLogsPath ?? "activityLogs"}/${c.activityId}`]: {
      type: action === "published" && !isNew ? "announcement_updated" : type,
      message: `${text}: ${title}`,
      timestamp: c.now,
      actor: c.actor.email,
    },
  };
}

/** One atomic update() for a new or edited announcement. Edits keep createdAt and createdBy. */
export function saveChanges(c: Change, input: AnnouncementInput, existing: Announcement | null) {
  const action: Action = !existing
    ? input.active
      ? "published"
      : "created"
    : existing.active === input.active
      ? "updated"
      : input.active
        ? "published"
        : "unpublished";
  const path = `${c.announcementsPath ?? "announcements"}/${c.id}`;
  return {
    [`${path}/title`]: input.title,
    [`${path}/message`]: input.message,
    [`${path}/tone`]: input.tone,
    [`${path}/published`]: input.active,
    [`${path}/active`]: input.active,
    [`${path}/updatedAt`]: c.now,
    ...(existing ? {} : { [`${path}/createdAt`]: c.now, [`${path}/createdBy`]: c.actor.email }),
    ...logs(c, input.title, action, !existing),
  };
}

export function deleteChanges(c: Change, title: string) {
  return {
    [`${c.announcementsPath ?? "announcements"}/${c.id}`]: null,
    ...logs(c, title, "deleted", false),
  };
}
