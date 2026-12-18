import handler from "../../api/guanming-podcast.js";

export async function onRequest({ request }) {
  const response = await handler(request);
  return response instanceof Response ? response : new Response(null, { status: 204 });
}
