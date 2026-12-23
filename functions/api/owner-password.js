import handler from "../../api/owner-password.js";
import { setOwnerKv } from "../../lib/owner-password-store.js";

// Vercel-compatible Request handlers are reused for Pages; secrets are injected by
// Pages runtime bindings via nodejs_compat_populate_process_env. KV is a binding,
// not an env var, so it is handed to the password store explicitly.
export async function onRequest({ request, env }) {
  setOwnerKv(env?.ZHAOWU_OWNER_KV);
  const response = await handler(request);
  return response instanceof Response ? response : new Response(null, { status: 204 });
}
