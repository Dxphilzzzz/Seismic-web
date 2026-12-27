/*
 * The public node location (/locations), shared with the mobile app (twin:
 * Seismic_App/lib/services/location_changes.dart, keep in step), as the node's "Node Location" card.
 * Pure functions, no Firebase calls. Without a chosen one, both show
 * the label the node itself sends (/nodeLabel).
 */
import type { Actor } from "@/lib/announcements";
import type { NodePlace, SavedLocation } from "@/types/node";

export const placeLabel = (l: NodePlace) => [l.name, l.place].filter(Boolean).join(" · ");

export function readPlace(value: unknown): NodePlace | null {
  const v = value as Partial<NodePlace> | null;
  return v && typeof v.name === "string" && typeof v.place === "string"
    ? { name: v.name, place: v.place }
    : null;
}

interface Change {
  activityId: string;
  actor: Actor;
  /** Firebase's server timestamp. */
  now: unknown;
  activityLogsPath: string;
}

const log = (c: Change, message: string) => ({
  [`${c.activityLogsPath}/${c.activityId}`]: {
    type: "location_changed",
    message,
    timestamp: c.now,
    actor: c.actor.email,
  },
});

/** Each result is one atomic update() on the database root. `null` id = the node's own label. */
export const selectChanges = (c: Change, location: SavedLocation | null) => ({
  "locations/current": location?.id ?? null,
  ...log(
    c,
    location
      ? `Public location set to “${placeLabel(location)}”`
      : "Public location set to the node's own label",
  ),
});

export const addChanges = (c: Change, location: SavedLocation, select: boolean) => ({
  [`locations/saved/${location.id}`]: { name: location.name, place: location.place },
  ...(select ? { "locations/current": location.id } : {}),
  ...log(c, `Added location “${placeLabel(location)}”${select ? " and showed it to the public" : ""}`),
});

export const removeChanges = (c: Change, location: SavedLocation, isCurrent: boolean) => ({
  [`locations/saved/${location.id}`]: null,
  ...(isCurrent ? { "locations/current": null } : {}),
  ...log(c, `Removed location “${placeLabel(location)}”`),
});
