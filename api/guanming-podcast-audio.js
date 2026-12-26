const FEED_URL = "https://muse.ai/podcasts/feed/1273469229173513/173c2689-cd5e-415b-a471-e4ecec53968d";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export default async function handler(req, res) {
  const isNodeRes = Boolean(res && typeof res.writeHead === "function");
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    return sendJson(res, isNodeRes, 405, "METHOD_NOT_ALLOWED");
  }

  let epId = "";
  try {
    epId = new URL(req.url, "http://localhost").searchParams.get("ep") || "";
  } catch {
    epId = "";
  }
  if (!epId) return sendJson(res, isNodeRes, 400, "BAD_REQUEST");

  let targetUrl = null;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const feedRes = await fetch(FEED_URL, {
      headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": UA },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!feedRes.ok) return sendJson(res, isNodeRes, 502, "FEED_UNAVAILABLE");
    const xmlText = await feedRes.text();
    for (const item of xmlText.match(/<item>([\s\S]*?)<\/item>/g) || []) {
      const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/i);
      const title = titleMatch
        ? decodeXml(titleMatch[1]).trim()
        : "";
      if (!/^(?:昭梧)?[觀观]命\s*[・·:：|｜-]?\s*(?:第.+[課课]|[每每][週周]一集)/.test(title)) continue;
      const encMatch = item.match(/<enclosure\b[^>]*\burl=["']([^"']+)["']/i);
      if (!encMatch) continue;
      const audioUrl = decodeXml(encMatch[1]).trim();
      const basename = audioUrl.split("/").pop().split("?")[0].replace(/\.mp3$/i, "");
      if (basename === epId) {
        targetUrl = audioUrl;
        break;
      }
    }
  } catch {
    return sendJson(res, isNodeRes, 502, "FEED_UNAVAILABLE");
  }

  // Whitelist only: ep must match a Guanming episode enclosure in the feed.
  if (!targetUrl) return sendJson(res, isNodeRes, 404, "NOT_FOUND");

  const range =
    (req.headers && typeof req.headers.get === "function"
      ? req.headers.get("range")
      : req.headers && req.headers.range) || null;

  let upstream;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: { "User-Agent": UA, ...(range ? { Range: range } : {}) },
    });
  } catch {
    return sendJson(res, isNodeRes, 502, "AUDIO_UNAVAILABLE");
  }
  if (upstream.status !== 200 && upstream.status !== 206) {
    return sendJson(res, isNodeRes, 502, "AUDIO_UNAVAILABLE");
  }

  const headers = {
    "Content-Type": upstream.headers.get("content-type") || "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  for (const name of ["content-length", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) headers[name === "content-length" ? "Content-Length" : "Content-Range"] = value;
  }

  if (method === "HEAD" || !upstream.body) {
    if (isNodeRes) {
      res.writeHead(upstream.status, headers);
      res.end();
      return undefined;
    }
    return new Response(null, { status: upstream.status, headers });
  }

  if (!isNodeRes) {
    return new Response(upstream.body, { status: upstream.status, headers });
  }

  res.writeHead(upstream.status, headers);
  const reader = upstream.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!res.write(Buffer.from(value))) {
        await new Promise((resolve) => res.once("drain", resolve));
      }
    }
  } catch {
    try { await reader.cancel(); } catch { /* client gone */ }
  }
  res.end();
  return undefined;
}

function decodeXml(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'");
}

function sendJson(res, isNodeRes, status, code) {
  const payload = JSON.stringify({ ok: false, error: { code } });
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (isNodeRes && typeof res.status === "function") {
    res.setHeader("Content-Type", headers["Content-Type"]);
    res.setHeader("Cache-Control", headers["Cache-Control"]);
    return res.status(status).json(JSON.parse(payload));
  }
  return new Response(payload, { status, headers });
}
