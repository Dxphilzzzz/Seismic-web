"use client";

/*
 * Earthquake alarm + silent notice + sound start screen: the same behaviour as
 * the node's dashboard (SIM/web/ui/assets/js/views/QuakeAlertView.js, 2026-12-18).
 *
 *   PEIS IV+ (ALERT_LEVEL): FULL-SCREEN alarm, amber (IV–V, dark text) or red
 *     (VI+, white text), slow pulse (< 3 Hz, off with reduced motion): the level,
 *     what people feel, DROP / COVER / HOLD ON with Bantay's cover pose as the
 *     action picture and the 3 steps, in the chosen language. Looping
 *     /audio/alarm.mp3 + vibration (again when the level rises). Closes 60 s after
 *     the last qualifying reading; "I'm safe" closes it until a higher level or
 *     2 minutes later.
 *   PEIS III (NOTICE_LEVEL): a small silent notice bar, hidden after 20 s.
 *
 * Sustained rule: utils/intensity sustained() (2 newest readings from
 * consecutive 2-s windows). Only NEW readings ≤ 30 s old are checked: the
 * history loaded at start-up and a catch-up backlog never sound the alarm.
 *
 * The sound is ALWAYS ON (user, 2026-12-18: "emergency alert system"); there is
 * no mute. Browsers play sound only after the person touched the page once, and
 * no page can bypass that. So at load an AudioContext probe asks whether sound
 * is already allowed; if not, a start screen ("Turn on earthquake alerts ·
 * Start") takes that one tap BEFORE an earthquake. The in-alarm hint stays only
 * as a fallback (e.g. iOS dropping the audio after the screen was locked).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell } from "lucide-react";
import type { SeismicHistoryEntry } from "@/types";
import { cn, formatTime } from "@/utils";
import { ALERT_LEVEL, NOTICE_LEVEL, peisInfo, sustained, type PeisInfo } from "@/utils/intensity";
import { useLang } from "@/i18n/LangContext";
import { felt, term } from "@/i18n";
import { Bantay } from "@/components/help/Bantay";

const QUIET_CLOSE_MS = 60_000;
const REOPEN_AFTER_MS = 120_000;
const NOTICE_CLOSE_MS = 20_000;
const MAX_AGE_MS = 30_000;
const SOUND_URL = "/audio/alarm.mp3";
// Only events that count as user activation can unlock sound (a scroll does not).
const GESTURES = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;

interface Shown {
  info: PeisInfo;
  pga: number;
  timestamp: number;
}

/** Does the browser already allow sound without a touch? (AudioContext starts "running" only then.) */
function soundAllowed() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    const ctx = new AC();
    const ok = ctx.state === "running";
    ctx.close?.().catch(() => {});
    return ok;
  } catch {
    return false;
  }
}

interface Props {
  history: SeismicHistoryEntry[];
  /** Firebase server time − this device's clock, in ms. */
  serverOffset: number;
  offline?: boolean;
}

/** `offline`: no start screen then, it would cover the offline message (any tap still unlocks the sound). */
export function QuakeAlert({ history, serverOffset, offline = false }: Props) {
  const { lang, t } = useLang();
  const [alarm, setAlarm] = useState<Shown | null>(null);
  const [notice, setNotice] = useState<Shown | null>(null);
  const [gate, setGate] = useState(false);
  const [hint, setHint] = useState(false);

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
  const startRef = useRef<HTMLButtonElement>(null);

  const sound = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(SOUND_URL);
      audioRef.current.loop = true;
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  };

  const setUnlocked = useCallback(() => {
    unlockedRef.current = true;
    setGate(false);
  }, []);

  const play = useCallback(() => {
    pendingRef.current = false;
    setHint(false);
    if (!openRef.current) return;
    const audio = sound();
    audio.muted = false;
    audio.currentTime = 0;
    audio
      .play()
      .then(setUnlocked)
      .catch(() => {
        pendingRef.current = true; // blocked until the next touch
        setHint(true);
      });
  }, [setUnlocked]);

  const stop = () => {
    pendingRef.current = false;
    setHint(false);
    audioRef.current?.pause();
  };

  // Sound check at load: show the start screen only while the phone blocks sound.
  useEffect(() => {
    if (soundAllowed()) setUnlocked();
    else setGate(true);
  }, [setUnlocked]);

  useEffect(() => {
    if (gate && !offline) startRef.current?.focus();
  }, [gate, offline]);

  // Unlock audio on the first real user gesture (keeps listening for a pending alarm).
  useEffect(() => {
    const onGesture = () => {
      const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
      if (ua && !ua.isActive) return;
      if (pendingRef.current) {
        play(); // an alarm is already up: start its sound inside this gesture
      } else if (!unlockedRef.current) {
        // A muted play inside the gesture also unlocks the element on iOS.
        const audio = sound();
        audio.muted = true;
        audio
          .play()
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
          })
          .catch(() => {})
          .finally(() => {
            audio.muted = false;
          });
        setUnlocked();
      }
    };
    GESTURES.forEach((e) => document.addEventListener(e, onGesture, { capture: true, passive: true }));
    return () => GESTURES.forEach((e) => document.removeEventListener(e, onGesture, true));
  }, [play, setUnlocked]);

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    openRef.current = false;
    levelRef.current = 0;
    setAlarm(null);
    stop();
    document.body.style.overflow = "";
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
    // Age by the SERVER's clock: a wrong device clock must not silence the alarm
    // (clock fast) or sound it for an old backlog (clock slow).
    if (Date.now() + serverOffset - newest.timestamp > MAX_AGE_MS) return;

    const { level, peak } = sustained(history);
    if (!level || !peak) return;
    const shown = (lvl: number): Shown => ({ info: peisInfo(lvl), pga: peak.pga ?? 0, timestamp: peak.timestamp });

    if (level >= ALERT_LEVEL) {
      const now = Date.now();
      const open = openRef.current;
      const d = dismissedRef.current;
      if (!open && level <= d.level && now - d.at < REOPEN_AFTER_MS) return;
      if (!open || level >= levelRef.current) {
        const rising = open && level > levelRef.current;
        levelRef.current = Math.max(open ? levelRef.current : 0, level);
        setAlarm(shown(levelRef.current));
        if (rising && navigator.vibrate) navigator.vibrate([600, 300, 600]);
      }
      if (!open) {
        openRef.current = true;
        window.clearTimeout(noticeTimer.current);
        setNotice(null);
        window.dispatchEvent(new Event("seismic:close-help"));
        document.body.style.overflow = "hidden";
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
  }, [history, serverOffset, play, close]);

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

  const strong = alarm?.info.tone === "STRONG";
  const steps = term("alarm", lang).steps ?? [];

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
            {t("notice.felt")} · PEIS {notice.info.roman} ({notice.info.name}) · PGA {notice.pga.toFixed(1)} gal ·{" "}
            {formatTime(notice.timestamp)}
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

      {gate && !alarm && !offline && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sound-gate-title"
          className="fixed inset-0 z-[65] grid cursor-pointer place-items-center bg-[#2b2d42]/55 p-4"
        >
          <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-[1.375rem] bg-white px-5 py-6 text-center text-[#2b2d42] shadow-2xl">
            <Bantay pose="calm" className="h-24 w-24" />
            <h2 id="sound-gate-title" className="text-[1.375rem] font-extrabold leading-tight">
              {t("gate.title")}
            </h2>
            <p className="text-[1.0625rem] leading-relaxed">{t("gate.text")}</p>
            <button
              ref={startRef}
              type="button"
              className="mt-1 inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-xl bg-[#6d5ae6] text-xl font-extrabold text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#d4ccff]"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {t("gate.start")}
            </button>
            <p className="text-sm leading-snug text-[#646880]">{t("gate.note")}</p>
          </div>
        </div>
      )}

      {alarm && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="quake-alert-level"
          aria-describedby="quake-alert-steps"
          className={cn("quake-alert fixed inset-0 z-[70] overflow-y-auto", strong && "quake-alert--strong")}
        >
          <div className="mx-auto flex min-h-full w-full max-w-[34rem] flex-col gap-4 px-4 py-5">
            <div className="flex items-center justify-center gap-3">
              <span className="quake-alert__siren flex h-12 w-12 items-center justify-center rounded-full">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-[clamp(1.25rem,6vw,1.75rem)] font-black leading-tight tracking-[0.06em]">
                {t("alert.kicker")}
              </p>
            </div>

            <div className="text-center">
              <p id="quake-alert-level" className="font-mono text-[clamp(3.25rem,17vw,5rem)] font-black leading-none">
                PEIS {alarm.info.roman}
              </p>
              <p className="mt-1 text-[clamp(1.25rem,5.5vw,1.6rem)] font-extrabold">{alarm.info.name}</p>
              <p className="mx-auto mt-1 max-w-[26rem] font-semibold leading-snug">
                {felt(lang)[alarm.info.level - 1] ?? ""}
              </p>
            </div>

            <section id="quake-alert-steps" className="rounded-[1.375rem] bg-white p-4 text-[#1f2937] shadow-xl">
              <p className="text-center text-[clamp(1.15rem,5vw,1.5rem)] font-black tracking-wide text-[#b91c1c]">
                DROP, COVER and HOLD ON
              </p>
              <div className="mt-3 flex items-center gap-3">
                <Bantay pose="cover" className="h-24 w-[7.5rem] sm:h-28 sm:w-36" />
                <ol className="flex-1 space-y-2">
                  {steps.map(([word, text], i) => (
                    <li key={word} className="flex gap-2 text-[0.95rem] leading-snug">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2b2d42] text-sm font-bold text-white">
                        {i + 1}
                      </span>
                      <span>
                        <b className="block">{word}</b>
                        {text}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="mt-3 border-t border-slate-200 pt-3 text-[0.95rem] font-semibold">{t("alert.away")}</p>
              <p className="mt-1 text-[0.95rem]">{t("alert.after")}</p>
            </section>

            {hint && (
              <p className="flex items-center justify-center gap-2 rounded-xl bg-black/15 px-3 py-2 text-center font-bold">
                <Bell className="h-4 w-4" aria-hidden="true" />
                {t("alert.sound")}
              </p>
            )}

            <p className="text-center font-mono text-sm opacity-90">
              Peak PGA {alarm.pga.toFixed(1)} gal · {formatTime(alarm.timestamp)}
            </p>

            <button
              ref={buttonRef}
              type="button"
              onClick={dismiss}
              className="mt-auto min-h-[3.5rem] w-full rounded-2xl bg-[var(--qa-ink)] text-lg font-extrabold text-[var(--qa-a)] shadow-lg"
            >
              {t("alert.dismiss")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
