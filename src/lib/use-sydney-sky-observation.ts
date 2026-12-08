import { useEffect, useState } from "react";
import { sydneyDate } from "./daily-sky-date";
import { buildDailySkySnapshot, type DailyAstronomy, type DatedObservation } from "./daily-sky-ephemeris";

function loadDailyAstronomy(): Promise<DailyAstronomy> {
  const browser = window as Window & { Astronomy?: DailyAstronomy };
  if (browser.Astronomy) return Promise.resolve(browser.Astronomy);

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/vendor/astronomy-engine-2.1.19.browser.min.js";
    script.onload = () => {
      script.remove();
      if (browser.Astronomy) resolve(browser.Astronomy);
      else reject(new Error("Astronomy Engine unavailable"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Astronomy Engine failed to load"));
    };
    document.head.append(script);
  });
}

let astronomyRequest: Promise<DailyAstronomy> | undefined;

export function useSydneySkyObservation(records: readonly DatedObservation[]) {
  const [today, setToday] = useState(() => sydneyDate(new Date()));
  const [generated, setGenerated] = useState<DatedObservation>();
  const latest = records.filter((entry) => entry.date <= today).at(-1);
  const latestRecordedDate = records.at(-1)?.date;

  useEffect(() => {
    const update = () => setToday(sydneyDate(new Date()));
    const timer = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (latestRecordedDate && today <= latestRecordedDate) return;
    let current = true;
    astronomyRequest ??= loadDailyAstronomy().catch((error: unknown) => {
      astronomyRequest = undefined;
      throw error;
    });
    void astronomyRequest.then((engine) => {
      if (current) setGenerated(buildDailySkySnapshot(today, engine, sydneyDate));
    }).catch(() => {
      // Keep the dated fallback and its freshness warning if calculation fails.
    });
    return () => { current = false; };
  }, [today, latestRecordedDate]);

  return { today, observation: generated?.date === today ? generated : latest };
}
