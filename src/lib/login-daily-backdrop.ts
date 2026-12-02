/** Default /login backdrop pool rotated once per Australia/Sydney civil day. */
export const LOGIN_BACKDROP_FALLBACK = "/hero-gallery/dragon-scholar.webp";

export const LOGIN_DAILY_BACKDROPS = [
  LOGIN_BACKDROP_FALLBACK,
  "/hero-gallery/login-yunlong-yingzhao.webp",
  "/hero-gallery/login-songxia-qinggong.webp",
  "/hero-gallery/login-mengdie-lianxin.webp",
  "/hero-gallery/login-yunlong-tingtian.webp",
  "/hero-gallery/login-shanshui-songpu.webp",
] as const;

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function sydneyDayFromDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Map an Australia/Sydney civil date (YYYY-MM-DD) or Date instant to a
 * deterministic index into the 6-item login backdrop pool.
 */
export function loginDailyBackdropIndex(day: Date | string = new Date()): number {
  const sydneyDay = day instanceof Date ? sydneyDayFromDate(day) : day;
  const match = ISO_DAY_RE.exec(sydneyDay.trim());
  if (!match) return 0;
  const epochDay = Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86_400_000);
  const count = LOGIN_DAILY_BACKDROPS.length;
  return ((epochDay % count) + count) % count;
}

/** Return the login backdrop path for a given Date or Sydney YYYY-MM-DD. */
export function loginDailyBackdrop(day: Date | string = new Date()): string {
  return LOGIN_DAILY_BACKDROPS[loginDailyBackdropIndex(day)] ?? LOGIN_BACKDROP_FALLBACK;
}
