"use client";

/*
 * "Bantay" ("watch / guard"), the project's original mascot, the same drawing
 * as the node's dashboard (SIM/web/ui/assets/js/core/Mascot.js).
 * Poses: calm · light (felt it) · wait (no data) · help · cover (drop, cover, hold on).
 *
 * RULE (team, 2026-12-18): no decorative Bantay in a warning. The one exception
 * is the full-screen alarm's "cover" pose, shown as the action picture next to
 * the DROP / COVER / HOLD ON steps.
 *
 * <BantaySprite /> is rendered once per page; <Bantay pose=… /> uses its symbols.
 */
import { BANTAY_SPRITE, BANTAY_WIDE } from "@/i18n/bantaySprite";
import { cn } from "@/utils";

export type BantayPose = "calm" | "light" | "wait" | "help" | "cover";

export function BantaySprite() {
  return <div hidden aria-hidden="true" dangerouslySetInnerHTML={{ __html: BANTAY_SPRITE }} />;
}

export function Bantay({ pose, className }: { pose: BantayPose; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-block shrink-0", className)}>
      <svg viewBox={`0 0 ${BANTAY_WIDE[pose] ?? 120} 124`} focusable="false" className="h-full w-full">
        <use href={`#bantay-${pose}`} />
      </svg>
    </span>
  );
}
