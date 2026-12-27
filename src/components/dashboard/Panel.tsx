"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { InfoButton } from "@/components/help/InfoButton";
import { cn } from "@/utils";

/** Card with icon, title, (i) button and subtitle: the admin panels mirrored from the node. */
export function Panel({
  icon: Icon,
  color,
  title,
  info,
  subtitle,
  aside,
  isDarkMode,
  children,
}: {
  icon: LucideIcon;
  color: string;
  title: string;
  info: string;
  subtitle: ReactNode;
  aside?: ReactNode;
  isDarkMode: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "mb-4 rounded-[1.375rem] border p-4 shadow-sm sm:p-5",
        isDarkMode ? "border-white/10 bg-slate-900/80" : "border-[#ece6f7] bg-white",
      )}
    >
      <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
            style={{ background: `${color}15`, borderColor: `${color}33`, color }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className={cn("text-base font-semibold", isDarkMode ? "text-white" : "text-slate-900")}>
              {title}
              <InfoButton term={info} label={title.toLowerCase()} />
            </h2>
            <p className={cn("text-[13px]", muted(isDarkMode))}>{subtitle}</p>
          </div>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export const muted = (dark: boolean) => (dark ? "text-slate-400" : "text-slate-500");
export const strong = (dark: boolean) => (dark ? "text-slate-100" : "text-slate-900");
/** Box inside a panel. */
export const inset = (dark: boolean) =>
  dark ? "border-white/10 bg-slate-950/40" : "border-slate-200 bg-slate-50";

export function EmptyNote({ isDarkMode, children }: { isDarkMode: boolean; children: ReactNode }) {
  return (
    <p className={cn("rounded-xl border p-6 text-center text-sm", inset(isDarkMode), muted(isDarkMode))}>
      {children}
    </p>
  );
}
