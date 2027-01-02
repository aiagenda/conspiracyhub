"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ANALYTICS_SUPPRESS_LOCAL_STORAGE_KEY } from "@/lib/analyticsExclude";
import { visitSource } from "@/lib/pageViewSource";

/** Set once the first page of this visit has been counted. */
let landed = false;

export default function PageTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || navigator.webdriver) return;
    try {
      if (pathname.startsWith("/admin")) {
        localStorage.setItem(ANALYTICS_SUPPRESS_LOCAL_STORAGE_KEY, "1");
      }
      if (localStorage.getItem(ANALYTICS_SUPPRESS_LOCAL_STORAGE_KEY) === "1") return;
    } catch {
      if (pathname.startsWith("/admin")) return;
    }
    const source = visitSource(document.referrer, window.location.hostname, window.location.search, landed);
    landed = true;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, ...source }),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
