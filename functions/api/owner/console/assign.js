import handler from "../../../../api/owner/console/assign.js";

export async function onRequest({ request }) {
  const response = await handler(request);
  return response instanceof Response ? response : new Response(null, { status: 204 });
}
