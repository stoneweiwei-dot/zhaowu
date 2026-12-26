export default async function handler(req, res) {
  const method = req.method || (req.headers && req.headers['x-method']) || 'GET';
  if (method !== 'GET') {
    const errorBody = JSON.stringify({ ok: false, error: { code: "METHOD_NOT_ALLOWED" } });
    if (res && typeof res.status === 'function' && typeof res.setHeader === 'function') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(405).json(JSON.parse(errorBody));
    }
    return new Response(errorBody, {
      status: 405,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const FEED_URL = "https://muse.ai/podcasts/feed/1273469229173513/173c2689-cd5e-415b-a471-e4ecec53968d";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  let xmlText = "";
  try {
    const upstreamRes = await fetch(FEED_URL, {
      headers: {
        "Accept": "application/rss+xml, application/xml, text/xml",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      },
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!upstreamRes.ok) {
      return sendError(res, 502, "FEED_UNAVAILABLE");
    }
    xmlText = await upstreamRes.text();
  } catch {
    clearTimeout(timeoutId);
    return sendError(res, 502, "FEED_UNAVAILABLE");
  }

  try {
    const episodes = parseRssItems(xmlText);
    if (!episodes || episodes.length === 0) {
      return sendError(res, 502, "FEED_UNAVAILABLE");
    }

    const payload = JSON.stringify({ ok: true, episodes });
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=900, s-maxage=3600, stale-while-revalidate=86400"
    };

    if (res && typeof res.status === 'function' && typeof res.setHeader === 'function') {
      res.setHeader('Content-Type', headers["Content-Type"]);
      res.setHeader('X-Content-Type-Options', headers["X-Content-Type-Options"]);
      res.setHeader('Cache-Control', headers["Cache-Control"]);
      return res.status(200).json(JSON.parse(payload));
    }

    return new Response(payload, { status: 200, headers });
  } catch {
    return sendError(res, 502, "FEED_UNAVAILABLE");
  }
}

function sendError(res, status, code) {
  const errorBody = JSON.stringify({ ok: false, error: { code } });
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (res && typeof res.status === 'function' && typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', headers["Content-Type"]);
    res.setHeader('Cache-Control', headers["Cache-Control"]);
    return res.status(status).json(JSON.parse(errorBody));
  }

  return new Response(errorBody, { status, headers });
}

function decodeXmlEntities(str) {
  if (!str) return "";
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function parseRssItems(xmlText) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xmlText)) !== null) {
    const itemContent = match[1];

    const rawTitle = extractTagContent(itemContent, "title");
    const title = decodeXmlEntities(rawTitle).trim();

    if (!/^(?:昭梧)?[觀观]命\s*[・·:：|｜-]?\s*(?:第.+[課课]|[每每][週周]一集)/.test(title)) {
      continue;
    }

    const enclosureMatch = itemContent.match(/<enclosure\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
    const audioUrl = enclosureMatch ? decodeXmlEntities(enclosureMatch[1]).trim() : "";
    if (!audioUrl) {
      continue;
    }

    const rawDesc = extractTagContent(itemContent, "description");
    const decodedDesc = decodeXmlEntities(rawDesc);
    const cleanDesc = decodedDesc.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

    const rawDate = extractTagContent(itemContent, "pubDate");
    const pubDate = decodeXmlEntities(rawDate).trim();

    const rawDuration = extractTagContent(itemContent, "itunes:duration");
    const duration = rawDuration ? decodeXmlEntities(rawDuration).trim() : null;

    let timestamp = 0;
    if (pubDate) {
      const parsedDate = new Date(pubDate);
      if (!isNaN(parsedDate.getTime())) {
        timestamp = parsedDate.getTime();
      }
    }

    items.push({
      title,
      description: cleanDesc,
      pubDate,
      audioUrl,
      duration,
      timestamp
    });
  }

  items.sort((a, b) => b.timestamp - a.timestamp);

  return items.map(({ timestamp, ...rest }) => rest);
}

function extractTagContent(xml, tagName) {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = xml.match(regex);
  if (match) return match[1];

  const selfClosingRegex = new RegExp(`<${tagName}\\b[^>]*\\/?>`, "i");
  const scMatch = xml.match(selfClosingRegex);
  if (scMatch) return "";

  return "";
}
