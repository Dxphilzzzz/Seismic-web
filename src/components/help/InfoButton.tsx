"use client";

/*
 * The (i) button next to a KPI or panel title. Any element with data-info
 * opens the Help & terms window on that term (HelpDialog listens on the page),
 * as on the node's dashboard.
 */
import { Info } from "lucide-react";
import { cn } from "@/utils";

export function InfoButton({ term, label, className }: { term: string; label: string; className?: string }) {
  return (
    <button
      type="button"
      data-info={term}
      aria-label={`What is ${label}?`}
      title="What is this?"
      className={cn(
        "ml-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full align-middle text-slate-400 transition-colors hover:bg-[#efebff] hover:text-[#6d5ae6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6d5ae6]",
        className,
      )}
    >
      <Info className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
