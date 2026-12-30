"use client";

import { useEffect } from "react";
import { ATTRIBUTION_STORAGE_KEY, captureAttribution } from "@/lib/attribution";

/**
 * Keeps where the visitor came from (the first page of the visit with its UTM tags and ad click ids, and the outside referrer) in sessionStorage, on
 * every page, so the lead form can send it to TTR OS (TTR-6106). Shows nothing. Fails silently if storage is blocked.
 */
export function AttributionCapture() {
  useEffect(() => {
    try {
      const next = captureAttribution(window.location.href, document.referrer, sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY));
      if (next) sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: attribution is best effort */
    }
  }, []);
  return null;
}
