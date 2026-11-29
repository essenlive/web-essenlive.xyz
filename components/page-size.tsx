"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { NewTab } from "@/components/site-texts"

/**
 * Weight of what the browser fetched for this page (document + assets), read from the Performance API,
 * and its estimated emissions with CO2.js (Sustainable Web Design model v4, grey hosting, global grid intensity).
 * CO2.js is loaded lazily so it stays off the critical path.
 */
export function PageSize() {
  const pathname = usePathname();
  const [kb, setKb] = useState<number | null>(null);
  const [grams, setGrams] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const doc = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      // transferSize is 0 for cache hits and cross-origin entries without CORS headers: fall back to the decoded size.
      const bytes = [...(doc ? [doc] : []), ...entries].reduce((n, e) => n + (e.transferSize || e.encodedBodySize || 0), 0);
      setKb(Math.round(bytes / 1024));
      try {
        const { co2 } = await import("@tgwf/co2");
        // perByte, not perVisit: the measured bytes already reflect what the cache saved.
        const g = Number(new co2({ model: "swd", version: 4 }).perByte(bytes, false));
        if (!cancelled) setGrams(g);
      } catch {
        if (!cancelled) setGrams(null);
      }
    }, 500);
    return () => { cancelled = true; clearTimeout(t); };
  }, [pathname]);

  const lang = typeof document !== "undefined" ? document.documentElement.lang || "fr" : "fr";
  const co2Label = grams === null
    ? null
    : grams < 0.01
      ? `< ${(0.01).toLocaleString(lang)} g CO₂e`
      : `${grams.toLocaleString(lang, { maximumFractionDigits: 2 })} g CO₂e`;

  return (
    <>
      {kb === null ? `… ko` : `${kb} ko`}
      {co2Label && (
        <>
          {" · "}
          <a
            href="https://developers.thegreenwebfoundation.org/co2js/overview/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {co2Label}
            <NewTab />
          </a>
        </>
      )}
    </>
  );
}
