import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const template = readFileSync(new URL("./sw-template.js.txt", import.meta.url), "utf8");
const origin = "https://zhao-wu.com";

function setup() {
  const store = new Map();
  let onFetch;
  let response;
  runInNewContext(template, {
    URL, Response,
    self: {
      location: { origin },
      addEventListener(type, fn) {
        if (type === "fetch") onFetch = fn;
      },
    },
    caches: {
      open: async () => ({ put: (key, value) => store.set(key, value) }),
      match: async (key) => store.get(key)?.clone(),
    },
    fetch: async () => {
      if (!response) throw new Error("offline");
      return response;
    },
  });
  return async (path, onlinePage, finalPath = path) => {
    const request = { method: "GET", mode: "navigate", url: origin + path };
    response = onlinePage && new Response(onlinePage);
    if (response) Object.defineProperty(response, "url", { value: origin + finalPath });
    let pending;
    onFetch({ request, respondWith(value) { pending = value; } });
    assert.ok(pending);
    return (await pending).text();
  };
}

test("a standalone reading cannot replace the offline application shell", async () => {
  const visit = setup();
  await visit("/", "home");
  for (const path of ["/ming-shi-xuan", "/ming-shi-xuan/?lang=en", "/ming-shi-xuan/index.html"]) {
    assert.equal(await visit(path, "reading"), "reading");
    assert.equal(await visit("/"), "home");
    assert.equal(await visit("/pricing/"), "home");
    assert.equal(await visit("/ming-shi-xuan/?lang=zh-Hans"), "reading");
  }
  await visit("/sample-report/", "app");
  assert.equal(await visit("/login/"), "app");
  assert.equal(await visit("/ming-shi-xuan/"), "reading");
});

test("redirects store the final document under its own key", async () => {
  const visit = setup();
  await visit("/", "home");
  await visit("/redirect", "reading", "/ming-shi-xuan/?lang=en");
  assert.equal(await visit("/"), "home");
  assert.equal(await visit("/ming-shi-xuan/"), "reading");
});

test("the checked-in worker matches the build template", () => {
  const worker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.equal(worker.replace(/^const RELEASE = "[^"]+";/, 'const RELEASE = "__ZHAOWU_RELEASE__";'), template);
});
