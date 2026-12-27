"use client";

import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "@/lib/firebase";
import type { NodeReport } from "@/types/node";

const PATH = process.env.NEXT_PUBLIC_FIREBASE_NODE_ADMIN_PATH || "/nodeAdmin";

function parse<T>(value: unknown): T | null {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

/**
 * The node's admin-page data (/nodeAdmin, readable by admins only).
 * null = still loading; false = nothing there (the node does not send it, or
 * the rules are not published yet).
 */
export function useNodeReport(enabled: boolean): NodeReport | null | false {
  const [report, setReport] = useState<NodeReport | null | false>(null);

  useEffect(() => {
    if (!enabled || !db) return;
    return onValue(
      ref(db, PATH),
      (snapshot) => {
        // One node for now: the first record.
        const nodes = snapshot.val() as Record<string, Record<string, unknown>> | null;
        const node = nodes ? Object.values(nodes)[0] : null;
        setReport(
          node
            ? {
                updated: Number(node.updated) || 0,
                status: parse(node.status),
                specs: parse(node.specs),
                summary: parse(node.summary),
              }
            : false,
        );
      },
      () => setReport(false),
    );
  }, [enabled]);

  return report;
}
