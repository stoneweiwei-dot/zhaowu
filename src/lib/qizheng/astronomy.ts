/**
 * Runtime loader for the repository's self-hosted Astronomy Engine 2.1.19 bundle
 * (`public/vendor/astronomy-engine-2.1.19.browser.min.js`).
 *
 * - In browsers, `loadBrowserAstronomy()` injects the existing vendored `<script>`
 *   so no extra npm dependency or client bundle weight is added.
 * - In Node (>= 22.3, including test runners and CLI audits), `getSyncAstronomy()`
 *   loads the exact same vendored bundle synchronously via `process.getBuiltinModule`,
 *   with zero static `node:*` imports so Vite browser builds stay clean.
 */

export type QizhengAstroVector = { x: number; y: number; z: number; t: unknown };
export type QizhengAstronomyApi = {
  GeoVector: (body: string, date: Date, aberration: boolean) => QizhengAstroVector;
  Ecliptic: (vector: QizhengAstroVector) => { elon: number; elat: number };
  MakeTime: (date: Date) => unknown;
};

const SCRIPT_ID = "zhaowu-astronomy-engine-qizheng";
const SCRIPT_SRC = "/vendor/astronomy-engine-2.1.19.browser.min.js";

let cachedSync: QizhengAstronomyApi | null | undefined;
let browserPending: Promise<QizhengAstronomyApi> | null = null;

function norm360(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function getSyncAstronomy(): QizhengAstronomyApi | null {
  const g = globalThis as typeof globalThis & {
    Astronomy?: QizhengAstronomyApi;
    window?: { Astronomy?: QizhengAstronomyApi };
    process?: { getBuiltinModule?: (id: string) => unknown };
  };
  if (g.Astronomy) return g.Astronomy;
  if (g.window?.Astronomy) return g.window.Astronomy;
  if (cachedSync !== undefined) return cachedSync;

  try {
    const getBuiltin = g.process?.getBuiltinModule;
    if (typeof getBuiltin === "function") {
      const fs = getBuiltin("node:fs") as { readFileSync: (p: string, enc: string) => string } | undefined;
      const vm = getBuiltin("node:vm") as {
        runInNewContext: (code: string, sandbox: Record<string, unknown>) => void;
      } | undefined;
      const url = getBuiltin("node:url") as { fileURLToPath: (u: URL) => string } | undefined;
      if (fs && vm && url) {
        const vendorPath = url.fileURLToPath(
          new URL("../../../public/vendor/astronomy-engine-2.1.19.browser.min.js", import.meta.url),
        );
        const code = fs.readFileSync(vendorPath, "utf8");
        const mod = { exports: {} as QizhengAstronomyApi };
        vm.runInNewContext(code, {
          module: mod,
          exports: mod.exports,
          Math,
          Date,
          Number,
          Object,
          Array,
          Error,
          Float64Array,
          Int32Array,
        });
        if (mod.exports && typeof mod.exports.GeoVector === "function") {
          cachedSync = mod.exports;
          return cachedSync;
        }
      }
    }
  } catch {
    // Graceful fallback when running outside Node or without file access.
  }

  cachedSync = null;
  return null;
}

export function loadBrowserAstronomy(): Promise<QizhengAstronomyApi> {
  if (typeof window === "undefined") {
    const sync = getSyncAstronomy();
    return sync ? Promise.resolve(sync) : Promise.reject(new Error("Astronomy Engine unavailable"));
  }
  const win = window as typeof window & { Astronomy?: QizhengAstronomyApi };
  if (win.Astronomy) return Promise.resolve(win.Astronomy);
  if (browserPending) return browserPending;

  browserPending = new Promise<QizhengAstronomyApi>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
      ?? document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener(
      "load",
      () => (win.Astronomy ? resolve(win.Astronomy) : reject(new Error("Astronomy API unavailable"))),
      { once: true },
    );
    script.addEventListener(
      "error",
      () => reject(new Error("Astronomy script failed to load")),
      { once: true },
    );
    if (!existing) {
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
  }).catch((error) => {
    browserPending = null;
    throw error;
  });

  return browserPending;
}

/**
 * Geocentric apparent true-ecliptic-of-date longitude via Astronomy Engine.
 * `GeoVector(..., true)` includes light-time and aberration; `Ecliptic(...)`
 * transforms J2000 equatorial coordinates to true ecliptic of date (precession + nutation).
 */
export function bodyTrueEclipticLongitude(
  api: QizhengAstronomyApi,
  bodyName: "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn",
  date: Date,
): number {
  const lon = api.Ecliptic(api.GeoVector(bodyName, date, true)).elon;
  if (!Number.isFinite(lon)) {
    throw new Error(`Invalid astronomical longitude for ${bodyName}`);
  }
  return norm360(lon);
}

/**
 * Converts a fixed-star J2000 ICRS equatorial coordinate (RA/Dec in degrees)
 * to true ecliptic longitude of date via Astronomy Engine `Ecliptic`
 * (applies precession + nutation; proper motion is neglected — typically < 0.005°/century
 * for the 28 determinative stars).
 */
export function starTrueEclipticLongitude(
  api: QizhengAstronomyApi,
  raDeg: number,
  decDeg: number,
  date: Date,
): number {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const vec: QizhengAstroVector = {
    x: Math.cos(dec) * Math.cos(ra),
    y: Math.cos(dec) * Math.sin(ra),
    z: Math.sin(dec),
    t: api.MakeTime(date),
  };
  return norm360(api.Ecliptic(vec).elon);
}
