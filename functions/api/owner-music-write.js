import handler from "../../api/owner-music-write.js";
import { setOwnerKv } from "../../lib/owner-password-store.js";

// Vercel-compatible Request handlers are reused for Pages; secrets are injected by
// Pages runtime bindings via nodejs_compat_populate_process_env.
export async function onRequest({ request, env }) {
  setOwnerKv(env?.ZHAOWU_OWNER_KV);
  const response = await handler(request);
  return response instanceof Response ? response : new Response(null, { status: 204 });
}
