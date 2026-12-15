"use client";

/*
 * Earthquake alarm modal with sound + a silent "shaking felt" notice: the same
 * behaviour as the node's dashboard (SIM/web/ui/assets/js/views/QuakeAlertView.js).
 *
 *   PEIS IV+ (ALERT_LEVEL): centred modal "EARTHQUAKE ALERT", DROP, COVER and
 *     HOLD ON, looping /audio/alarm.mp3, vibration. Escalates for a higher
 *     level; closes 60 s after the last qualifying reading. "I'm safe" closes
 *     it; it reopens only for a higher level, or after 2 minutes.
 *   PEIS III (NOTICE_LEVEL): a small silent notice bar, hidden after 20 s.
 *
 * Sustained rule (rejects knocks): the node needs 2 of the last 3 SECONDS at a
 * level. Firebase carries one reading per 2-s window (its highest PGA), so here
 * a level counts when the 2 newest readings, from consecutive windows (≤ 4.5 s
 * apart), both reach it. Only NEW readings that arrive while the page is open
 * and are ≤ 30 s old are checked: the history loaded at start-up and the node's
 * catch-up backlog after an outage never sound the alarm.
 *
 * Sound starts automatically, but browsers allow audio only after the person has
 * touched the page once (no page can bypass that): the first touch, click, scroll
 * or key press unlocks it silently, and an alarm raised before that starts its
 * sound at the first touch. No play button, no mute button (as on the node's
 * public page).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { SeismicHistoryEntry } from "@/types";
import { cn, formatTime } from "@/utils";
import {
  ALERT_LEVEL,
  NOTICE_LEVEL,
  TONE_COLOR,
  peisInfo,
  type PeisInfo,
} from "@/utils/intensity";

const QUIET_CLOSE_MS = 60_000;
const REOPEN_AFTER_MS = 120_000;
const NOTICE_CLOSE_MS = 20_000;
const MAX_AGE_MS = 30_000;
const CONSECUTIVE_MS = 4_500;
const SOUND_URL = "/audio/alarm.mp3";
const GESTURES = ["pointerdown", "touchstart", "keydown", "click", "wheel"] as const;

interface Shown {
  info: PeisInfo;
  pga: number;
  timestamp: number;
}

/** Highest PEIS level both of the 2 newest readings reach (0 = none) + the stronger one. */
function sustained(history: SeismicHistoryEntry[]) {
  const [a, b] = history;
  if (!a || !b || a.timestamp - b.timestamp > CONSECUTIVE_MS) return { level: 0, peak: a };
  const level = Math.min(a.peis?.level ?? 0, b.peis?.level ?? 0);
  return { level, peak: (a.pga ?? -1) >= (b.pga ?? -1) ? a : b };
}

export function QuakeAlert({ history }: { history: SeismicHistoryEntry[] }) {
  const [alarm, setAlarm] = useState<Shown | null>(null);
  const [notice, setNotice] = useState<Shown | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const pendingRef = useRef(false);
  const openRef = useRef(false);
  const levelRef = useRef(0);
  const dismissedRef = useRef({ level: 0, at: 0 });
  const closeTimer = useRef<number>(0);
  const noticeTimer = useRef<number>(0);
  const newestRef = useRef<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const sound = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(SOUND_URL);
      audioRef.current.loop = true;
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  };

  const play = useCallback(() => {
    pendingRef.current = false;
    if (!openRef.current) return;
    const audio = sound();
    audio.muted = false;
    audio.currentTime = 0;
    audio
      .play()
      .then(() => {
        unlockedRef.current = true;
      })
      .catch(() => {
        pendingRef.current = true; // blocked until the first touch
      });
  }, []);

  const stop = () => {
    pendingRef.current = false;
    audioRef.current?.pause();
  };

  // Unlock audio on the first user gesture anywhere on the page.
  useEffect(() => {
    const onGesture = () => {
      if (pendingRef.current) {
        play(); // an alarm is already up: start its sound inside this gesture
      } else if (!unlockedRef.current) {
        const audio = sound();
        audio.muted = true;
        audio
          .play()
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            unlockedRef.current = true;
          })
          .catch(() => {})
          .finally(() => {
            audio.muted = false;
          });
      }
    };
    GESTURES.forEach((e) =>
      document.addEventListener(e, onGesture, { capture: true, passive: true }),
    );
    return () =>
      GESTURES.forEach((e) => document.removeEventListener(e, onGesture, true));
  }, [play]);

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    openRef.current = false;
    levelRef.current = 0;
    setAlarm(null);
    stop();
  }, []);

  const dismiss = () => {
    dismissedRef.current = { level: levelRef.current, at: Date.now() };
    close();
  };

  // Check each NEW reading (never the initial history or a backlog).
  useEffect(() => {
    const newest = history[0];
    if (!newest) return;
    const previous = newestRef.current;
    newestRef.current = Math.max(previous ?? 0, newest.timestamp);
    if (previous === null || newest.timestamp <= previous) return;
    if (Date.now() - newest.timestamp > MAX_AGE_MS) return;

    const { level, peak } = sustained(history);
    if (!level || !peak) return;
    const shown = (lvl: number): Shown => ({
      info: peisInfo(lvl),
      pga: peak.pga ?? 0,
      timestamp: peak.timestamp,
    });

    if (level >= ALERT_LEVEL) {
      const now = Date.now();
      const open = openRef.current;
      const d = dismissedRef.current;
      if (!open && level <= d.level && now - d.at < REOPEN_AFTER_MS) return;
      if (!open || level >= levelRef.current) {
        levelRef.current = Math.max(open ? levelRef.current : 0, level);
        setAlarm(shown(levelRef.current));
      }
      if (!open) {
        openRef.current = true;
        window.clearTimeout(noticeTimer.current);
        setNotice(null);
        play();
        if (navigator.vibrate) navigator.vibrate([600, 300, 600, 300, 600]);
      }
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(close, QUIET_CLOSE_MS);
    } else if (level >= NOTICE_LEVEL && !openRef.current) {
      setNotice(shown(level));
      window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(null), NOTICE_CLOSE_MS);
    }
  }, [history, play, close]);

  useEffect(() => {
    if (alarm) buttonRef.current?.focus();
  }, [alarm]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(noticeTimer.current);
      audioRef.current?.pause();
    },
    [],
  );

  return (
    <>
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900 shadow-lg"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
          <span className="flex-1">
            Shaking felt · PEIS {notice.info.roman} ({notice.info.name}) · PGA{" "}
            {notice.pga.toFixed(1)} gal · {formatTime(notice.timestamp)}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setNotice(null)}
            className="px-1 text-lg leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {alarm && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="quake-alert-level"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white text-center text-slate-900 shadow-2xl">
            <div
              className="h-3 animate-pulse"
              style={{ background: TONE_COLOR[alarm.info.tone] }}
            />
            <div className="space-y-3 p-6">
              <p
                className="text-sm font-bold tracking-[0.25em]"
                style={{ color: TONE_COLOR[alarm.info.tone] }}
              >
                EARTHQUAKE ALERT
              </p>
              <p
                id="quake-alert-level"
                className="font-mono text-4xl font-bold"
                style={{ color: TONE_COLOR[alarm.info.tone] }}
              >
                PEIS {alarm.info.roman}
              </p>
              <p className="text-lg font-semibold">{alarm.info.name}</p>
              <p className="font-mono text-xs text-slate-500">
                Peak PGA {alarm.pga.toFixed(1)} gal · {formatTime(alarm.timestamp)}
              </p>
              <p className="text-sm leading-relaxed">
                <strong>DROP, COVER and HOLD ON.</strong> Stay away from windows,
                shelves and heavy objects. When the shaking stops, go calmly to an
                open area.
              </p>
              <button
                ref={buttonRef}
                type="button"
                onClick={dismiss}
                className={cn(
                  "mt-2 w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90",
                )}
                style={{ background: TONE_COLOR[alarm.info.tone] }}
              >
                I&apos;m safe · close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
