/**
 * Production owner calls always use zhaowu-core.
 * Vercel can inject SUPABASE_URL from another Supabase project; trusting that
 * value sends Face ID device calls away from the project that stores owner_devices.
 * Preview and development still honor an explicit URL.
 */
export const OWNER_PRODUCTION_SUPABASE_URL = "https://gyisxbkjzvdretbqzeuw.supabase.co";
function validHttpOrigin(value) {
  const trimmed = String(value ?? "").trim().replace(/\/$/, "");
  return /^https?:\/\/[^/\s]+/i.test(trimmed) ? trimmed : "";
}
export function ownerSupabaseUrl(env = process.env) {
  if (String(env?.VERCEL_ENV ?? "").toLowerCase() === "production") {
    return OWNER_PRODUCTION_SUPABASE_URL;
  }
  return validHttpOrigin(env?.SUPABASE_URL) || validHttpOrigin(env?.VITE_SUPABASE_URL) || OWNER_PRODUCTION_SUPABASE_URL;
}
