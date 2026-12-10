"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Privacy-friendly page counter: sends only the path. No cookies, no IP storage. */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || navigator.doNotTrack === "1") return;
    const body = JSON.stringify({ path: pathname });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/pv", new Blob([body], { type: "application/json" }));
    else fetch("/api/pv", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }, [pathname]);
  return null;
}
