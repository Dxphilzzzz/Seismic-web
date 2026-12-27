"use client";

/* Admin "Node Location": as the node's LocationView, for the label on this website. */
import { FormEvent, useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import type { useLocations } from "@/hooks/useLocations";
import type { Actor } from "@/lib/announcements";
import { placeLabel } from "@/lib/locations";
import { cn } from "@/utils";
import { EmptyNote, Panel, muted } from "./Panel";

const clean = (value: string) => value.trim().replace(/\s+/g, " ");

export function LocationPanel({
  locations,
  actor,
  isDarkMode = false,
}: {
  locations: ReturnType<typeof useLocations>;
  actor: Actor;
  isDarkMode?: boolean;
}) {
  const { available, nodeLabel, saved, current, select, add, remove } = locations;
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [show, setShow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>, done?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      done?.();
    } catch {
      setError("Could not save. Check the internet connection, then sign in again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = { name: clean(name), place: clean(place) };
    if (!next.name || !next.place) return;
    void run(() => add(next, show, actor), () => {
      setName("");
      setPlace("");
      setShow(true);
    });
  }

  const field = cn(
    "w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[#6d5ae6] disabled:opacity-60",
    isDarkMode ? "border-white/10 bg-slate-950 text-white" : "border-slate-200 bg-slate-50 text-slate-900",
  );
  const heading = cn("text-xs font-semibold uppercase tracking-[0.12em]", muted(isDarkMode));

  return (
    <Panel
      icon={MapPin}
      color="#0EA5E9"
      title="Node Location"
      info="location"
      subtitle={`The node name and place shown on this website and in the mobile app (${saved.length} saved)`}
      isDarkMode={isDarkMode}
    >
      {!available ? (
        <EmptyNote isDarkMode={isDarkMode}>Locations are not available yet.</EmptyNote>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <p className={heading}>Current location (shown to the public)</p>
            <div className="flex gap-2">
              <select
                aria-label="Current location"
                value={current?.id ?? ""}
                disabled={busy}
                onChange={(event) =>
                  void run(() => select(saved.find((l) => l.id === event.target.value) ?? null, actor))
                }
                className={field}
              >
                <option value="">
                  {nodeLabel ? `${placeLabel(nodeLabel)} (from the node)` : "The node's own label"}
                </option>
                {saved.map((l) => (
                  <option key={l.id} value={l.id}>
                    {placeLabel(l)}
                  </option>
                ))}
              </select>
              {current && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove “${placeLabel(current)}”? The website and the mobile app go back to the node's own label.`,
                      )
                    )
                      void run(() => remove(current, actor));
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              )}
            </div>
            <p className={cn("text-[13px]", muted(isDarkMode))}>
              This website and the mobile app show it at once. The node&apos;s local dashboard keeps its
              own label.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <p className={heading}>Add location</p>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={60}
              disabled={busy}
              placeholder="Node name (e.g. Davao City Node 1)"
              aria-label="Node name"
              className={field}
            />
            <input
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              required
              maxLength={80}
              disabled={busy}
              placeholder="Place (e.g. Davao City, Davao Del Sur)"
              aria-label="Place"
              className={field}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className={cn("flex items-center gap-2 text-sm", muted(isDarkMode))}>
                <input
                  type="checkbox"
                  checked={show}
                  disabled={busy}
                  onChange={(event) => setShow(event.target.checked)}
                  className="h-4 w-4"
                />
                Show it to the public now
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6d5ae6] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                <MapPin className="h-4 w-4" />
                Add location
              </button>
            </div>
          </form>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          {error}
        </p>
      )}
    </Panel>
  );
}
