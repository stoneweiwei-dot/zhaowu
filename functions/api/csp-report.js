export async function onRequest({ request }) {
  if ((request.method || "GET") !== "POST") {
    return new Response(null, { status: 405, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
