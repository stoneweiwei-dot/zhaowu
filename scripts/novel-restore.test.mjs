import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  consumeNovelRestoreHash,
  loadNovelChapter,
  mergeRestoredCredentials,
  parseRestoreHash,
  readRestoredAccessKeys,
} from "../src/lib/novel-chapter-reader.ts";

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
}

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test("parseRestoreHash validates access key, live sessions, max 12 sessions, and rejects malformed payloads", () => {
  const validKey = "12345678-1234-4234-8234-123456789abc";
  const sessions = Array.from({ length: 15 }, (_, i) => `cs_live_SessionToken${String(i).padStart(4, "0")}`);
  const parsed = parseRestoreHash(`#zw-restore=${b64url({ k: validKey, s: [...sessions, "cs_test_invalid123456", "bad"] })}`);
  assert.ok(parsed);
  assert.equal(parsed.key, validKey);
  assert.equal(parsed.sessions.length, 12);
  assert.equal(parsed.sessions[0], sessions[3]);
  assert.equal(parsed.sessions[11], sessions[14]);

  assert.equal(parseRestoreHash(""), null);
  assert.equal(parseRestoreHash("#other=123"), null);
  assert.equal(parseRestoreHash("#zw-restore=not-valid-json"), null);
  assert.equal(parseRestoreHash(`#zw-restore=${b64url({ k: "short", s: ["cs_test_1234567890"] })}`), null);
  assert.equal(parseRestoreHash(`#zw-restore=${b64url(["array"])}`), null);
});

test("mergeRestoredCredentials merges sessions (max 12), appends restored key (max 5), and preserves novel own key", () => {
  const ownKey = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const storage = makeMemoryStorage({
    "zhaowu.report-access-key.v1": ownKey,
    "zhaowu.report-access-sessions.v1": JSON.stringify(["cs_live_ExistingSession01"]),
    "zhaowu.novel-restored-access-keys.v1": JSON.stringify([
      "key-00000000000000000001",
      "key-00000000000000000002",
      "key-00000000000000000003",
      "key-00000000000000000004",
      "key-00000000000000000005",
    ]),
  });

  const restoredKey = "key-00000000000000000006";
  mergeRestoredCredentials(storage, {
    key: restoredKey,
    sessions: ["cs_live_ExistingSession01", "cs_live_RestoredSession02"],
  });

  // Never overwrites novel origin's own access key
  assert.equal(storage.getItem("zhaowu.report-access-key.v1"), ownKey);
  assert.deepEqual(JSON.parse(storage.getItem("zhaowu.report-access-sessions.v1")), [
    "cs_live_ExistingSession01",
    "cs_live_RestoredSession02",
  ]);
  const storedKeys = JSON.parse(storage.getItem("zhaowu.novel-restored-access-keys.v1"));
  assert.equal(storedKeys.length, 5);
  assert.equal(storedKeys[0], "key-00000000000000000002");
  assert.equal(storedKeys[4], restoredKey);
  assert.equal(readRestoredAccessKeys(storage)[0], restoredKey);
});

test("loadNovelChapter strips #zw-restore hash and tries restored access keys when own key is locked", async () => {
  const ownKey = "own00000-0000-4000-8000-000000000000";
  const restoredKey = "restored-0000-4000-8000-000000000001";
  const storage = makeMemoryStorage({ "zhaowu.report-access-key.v1": ownKey });
  let currentHash = `#zw-restore=${b64url({ k: restoredKey, s: [] })}`;
  let replacedUrl = "";
  const attempted = [];

  const oldWindow = globalThis.window;
  const oldStorage = globalThis.localStorage;
  const oldFetch = globalThis.fetch;
  try {
    globalThis.localStorage = storage;
    globalThis.window = {
      localStorage: storage,
      location: {
        protocol: "https:",
        hostname: "novel.zhao-wu.com",
        origin: "https://novel.zhao-wu.com",
        pathname: "/vol1/ch05",
        search: "",
        get hash() {
          return currentHash;
        },
      },
      history: {
        state: null,
        replaceState(_s, _t, nextUrl) {
          replacedUrl = nextUrl;
          currentHash = "";
        },
      },
    };
    globalThis.fetch = async (_url, init) => {
      const payload = JSON.parse(init.body);
      attempted.push(payload);
      if (payload.accessKey === restoredKey) {
        return new Response(JSON.stringify({ state: "ready", chapter: "Unlocked paragraph." }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ state: "locked" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    };

    const result = await loadNovelChapter("vol1/ch05");
    assert.equal(result.state, "ready");
    assert.deepEqual(result.paragraphs, ["Unlocked paragraph."]);
    assert.equal(replacedUrl, "/vol1/ch05");
    assert.equal(currentHash, "");
    assert.equal(storage.getItem("zhaowu.report-access-key.v1"), ownKey);
    assert.deepEqual(
      attempted.map((a) => a.accessKey),
      [ownKey, restoredKey],
    );
  } finally {
    globalThis.window = oldWindow;
    globalThis.localStorage = oldStorage;
    globalThis.fetch = oldFetch;
  }
});

test("Supabase Edge functions include https://novel.zhao-wu.com in CORS origins", () => {
  const novelChapter = readFileSync(new URL("../supabase/functions/novel-chapter/index.ts", import.meta.url), "utf8");
  const stripeCheckout = readFileSync(new URL("../supabase/functions/stripe-checkout/index.ts", import.meta.url), "utf8");
  assert.match(novelChapter, /"https:\/\/novel\.zhao-wu\.com"/);
  assert.match(stripeCheckout, /"https:\/\/novel\.zhao-wu\.com"/);
});

for (const mode of ["getter", "quota", "silent", "partial"]) {
  test(`restore survives ${mode} storage failure and retries without offering a second purchase`, async () => {
    const key = "synthetic-restored-key-000000001";
    const session = "cs_live_SyntheticReceipt00000001";
    const ownKey = "synthetic-own-key-00000000001";
    const storage = makeMemoryStorage({ "zhaowu.report-access-key.v1": ownKey });
    let blocked = true;
    const faulty = {
      getItem: storage.getItem,
      setItem(name, value) {
        assert.equal(hash, "", "restore fragment must be scrubbed before persistence");
        if (blocked && mode === "silent") return;
        if (blocked && (mode === "quota" || (mode === "partial" && name.includes("restored-access-keys")))) {
          throw new DOMException("fixture", "QuotaExceededError");
        }
        storage.setItem(name, value);
      },
    };
    let hash = "#zw-restore=" + b64url({ k: key, s: [session] });
    const oldWindow = globalThis.window;
    const oldStorage = globalThis.localStorage;
    const oldFetch = globalThis.fetch;
    let authorized = false;
    const attempted = [];
    try {
      globalThis.window = {
        get localStorage() {
          if (blocked && mode === "getter") throw new DOMException("fixture", "SecurityError");
          return faulty;
        },
        location: { origin: "https://novel.zhao-wu.com", pathname: "/vol1/ch05", search: "", get hash() { return hash; } },
        history: { state: null, replaceState(_a, _b, path) { assert.equal(path, "/vol1/ch05"); hash = ""; } },
      };
      globalThis.localStorage = faulty;
      globalThis.fetch = async (_url, init) => {
        const payload = JSON.parse(init.body);
        attempted.push(payload);
        if (authorized && (payload.accessKey === key || payload.sessionId === session)) {
          return Response.json({ state: "ready", chapter: "Synthetic body." });
        }
        return Response.json({ state: "locked" }, { status: 403 });
      };
      // main.tsx consumes the hash before the React reader mounts.
      assert.equal(consumeNovelRestoreHash(), false);
      assert.equal(hash, "");
      const denied = await loadNovelChapter("vol1/ch05");
      assert.deepEqual(denied, { state: "unavailable" });
      assert.ok(attempted.some(x => x.accessKey === key));
      assert.ok(attempted.some(x => x.sessionId === session));
      authorized = true;
      const ready = await loadNovelChapter("vol1/ch06");
      assert.equal(ready.state, "ready");
      assert.equal(ready.temporaryAccess, true);
      blocked = false;
      const retried = await loadNovelChapter("vol1/ch07");
      assert.equal(retried.state, "ready");
      assert.equal(retried.temporaryAccess, undefined);
      assert.ok(JSON.parse(storage.getItem("zhaowu.novel-restored-access-keys.v1")).includes(key));
      assert.ok(JSON.parse(storage.getItem("zhaowu.report-access-sessions.v1")).includes(session));
      assert.equal(storage.getItem("zhaowu.report-access-key.v1"), ownKey);
    } finally {
      globalThis.window = oldWindow;
      globalThis.localStorage = oldStorage;
      globalThis.fetch = oldFetch;
    }
  });
}
