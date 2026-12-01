import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import {
  RESULT_HASH_RE,
  TYPE_HASH_RE,
  buildResultShareHash,
  buildResultShareUrl,
  parseBrandArchetypeHash,
  clearBrandArchetypeResultState,
} from "./brand-archetypes-share.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML = readFileSync(join(ROOT, "public/brand-archetypes.html"), "utf8");

function extractInlineScript(html) {
  const match = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/);
  assert.ok(match, "public/brand-archetypes.html must contain an inline <script>");
  return match[1];
}

function createFakeElement(id = "") {
  const listeners = new Map();
  const el = {
    id,
    hidden: false,
    disabled: false,
    textContent: "",
    innerHTML: "",
    value: "",
    style: {},
    dataset: {},
    attributes: new Map(),
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
      if (name === "data-lang") this.dataset.lang = String(value);
    },
    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(event) {
      const e = { ...event, target: event.target || this };
      if (e.type === "click" && typeof this.onclick === "function") {
        this.onclick(e);
      }
      for (const fn of listeners.get(e.type) || []) fn(e);
    },
    click() {
      this.dispatchEvent({ type: "click", target: this });
    },
    closest() {
      return null;
    },
    scrollIntoView() {},
    select() {},
    remove() {},
  };
  return el;
}

function bootBrandArchetypesHtml({
  hash = "",
  pathname = "/brand-archetypes",
  origin = "https://zhao-wu.com",
  language = "zh-TW",
} = {}) {
  const ids = [
    "hero-title", "hero-lead", "start-cta", "browse-cta",
    "atlas-brow", "atlas-title", "atlas-hint",
    "motives", "profile", "test-title",
    "test-intro", "test-intro-copy", "begin-btn", "intro-note",
    "test-quiz", "progress", "question-num", "question", "choices", "prev", "next",
    "test-result", "foot-note", "return-link",
  ];
  const elements = new Map(ids.map((id) => [id, createFakeElement(id)]));
  const langButtons = ["0", "1", "2"].map((val) => {
    const btn = createFakeElement();
    btn.setAttribute("data-lang", val);
    btn.setAttribute("aria-pressed", val === "0" ? "true" : "false");
    return btn;
  });

  const copiedValues = [];
  const replaceCalls = [];
  const locationObj = { origin, pathname, hash };
  const historyObj = {
    replaceState(_state, _title, url) {
      replaceCalls.push(url);
      const hashIdx = String(url).indexOf("#");
      locationObj.hash = hashIdx >= 0 ? String(url).slice(hashIdx) : "";
    },
  };

  function makeDynamicButton(id, attrName, attrVal) {
    const btn = createFakeElement(id);
    if (attrName) btn.dataset[attrName] = attrVal;
    btn.closest = (selector) => {
      if (attrName && selector === `button[data-${attrName}]`) return btn;
      return null;
    };
    return btn;
  }

  const testResultEl = elements.get("test-result");
  const resultButtonHandlers = {};
  Object.defineProperty(testResultEl, "innerHTML", {
    get() {
      return this._innerHTML || "";
    },
    set(val) {
      this._innerHTML = String(val);
      for (const id of ["copy-summary", "copy-link", "retake", "show-type", "copy-status"]) {
        const el = makeDynamicButton(id);
        elements.set(id, el);
        resultButtonHandlers[id] = el;
      }
    },
  });

  const documentObj = {
    documentElement: { lang: "zh-Hant" },
    title: "",
    body: { appendChild() {} },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createFakeElement(id));
      return elements.get(id);
    },
    querySelectorAll(selector) {
      if (selector === "[data-lang]") return langButtons;
      return [];
    },
    createElement() {
      return createFakeElement();
    },
    execCommand() {
      return true;
    },
  };

  const navigatorObj = {
    language,
    clipboard: {
      writeText(value) {
        copiedValues.push(value);
        return Promise.resolve();
      },
    },
  };

  const script = extractInlineScript(HTML);
  vm.runInNewContext(script, {
    document: documentObj,
    location: locationObj,
    history: historyObj,
    navigator: navigatorObj,
    Array,
    Number,
    String,
    Object,
    Promise,
  });

  return {
    elements,
    langButtons,
    copiedValues,
    replaceCalls,
    location: locationObj,
    document: documentObj,
    makeChoiceButton(group) {
      return makeDynamicButton("", "choice", String(group));
    },
  };
}

test("share URL round trip: buildResultShareUrl and parseBrandArchetypeHash preserve primary and secondary codes", () => {
  const url = buildResultShareUrl("https://zhao-wu.com", "/brand-archetypes", "01", "07");
  assert.equal(url, "https://zhao-wu.com/brand-archetypes#result=01-07");

  const parsedFromUrl = parseBrandArchetypeHash(url);
  assert.deepEqual(parsedFromUrl, {
    kind: "result",
    phase: "result",
    primary: "01",
    secondary: "07",
    primaryIndex: 0,
    secondaryIndex: 6,
    chosen: 0,
  });

  for (let i = 1; i <= 12; i++) {
    for (let j = 1; j <= 12; j++) {
      const p = String(i).padStart(2, "0");
      const s = String(j).padStart(2, "0");
      if (i === j) {
        assert.throws(() => buildResultShareHash(p, s), RangeError);
        continue;
      }
      const hash = buildResultShareHash(p, s);
      assert.doesNotMatch(hash, TYPE_HASH_RE);
      assert.match(hash, RESULT_HASH_RE);
      const parsed = parseBrandArchetypeHash(hash);
      assert.equal(parsed.kind, "result");
      assert.equal(parsed.primary, p);
      assert.equal(parsed.secondary, s);
    }
  }
});

test("old #type=01..#type=12 parses as atlas-only, never as a result", () => {
  for (let i = 1; i <= 12; i++) {
    const code = String(i).padStart(2, "0");
    const parsed = parseBrandArchetypeHash(`#type=${code}`);
    assert.deepEqual(parsed, {
      kind: "type",
      phase: "intro",
      typeCode: code,
      chosen: i - 1,
      primary: null,
      secondary: null,
    });
  }
});

test("empty hash, #result=01-01, out-of-range, and garbage hashes produce no result", () => {
  const invalidInputs = [
    "",
    "#",
    "#assessment",
    "#atlas",
    "#foo",
    "result=01-07",
    "#result=01-01",
    "#result=12-12",
    "#result=00-02",
    "#result=13-02",
    "#result=01-13",
    "#result=1-7",
    "#result=01-07-03",
    "#result=01-07&x=1",
    "#type=00",
    "#type=13",
  ];
  for (const input of invalidInputs) {
    const parsed = parseBrandArchetypeHash(input);
    assert.equal(parsed.kind, "none", `expected none for ${input}`);
    assert.equal(parsed.phase, "intro", `expected intro phase for ${input}`);
    assert.equal(parsed.primary, null, `expected null primary for ${input}`);
    assert.equal(parsed.secondary, null, `expected null secondary for ${input}`);
  }
});

test("HTML source assertions: public/brand-archetypes.html shares the exact hash format, replaceState, retake, and setLang invariants", () => {
  assert.ok(HTML.includes(RESULT_HASH_RE.source), "HTML must use the exact RESULT_HASH_RE regex");
  assert.ok(HTML.includes(TYPE_HASH_RE.source), "HTML must preserve the exact TYPE_HASH_RE regex");
  assert.match(HTML, /function buildResultHash\(primaryCode,secondaryCode\)\{return"#result="\+primaryCode\+"-"\+secondaryCode;\}/);
  assert.match(HTML, /if\(r&&r\[1\]!==r\[2\]\)return\{kind:"result"/);
  assert.match(HTML, /var url=location\.origin\+location\.pathname\+buildResultHash\(p\.n,s\.n\);/);
  assert.match(HTML, /finalResult=score\(\);phase="result";chosen=finalResult\.primary;replaceHash\(buildResultHash\(archetypes\[finalResult\.primary\]\.n,archetypes\[finalResult\.secondary\]\.n\)\);render\(\);/);
  assert.match(HTML, /byId\("retake"\)\.onclick=function\(\)\{answers\.fill\(-1\);step=0;phase="quiz";finalResult=null;replaceHash\(""\);render\(\);/);
  assert.match(HTML, /function openProfile\(i\)\{chosen=i;history\.replaceState\(null,"",location\.pathname\+"#type="\+archetypes\[i\]\.n\);/);

  const setLangMatch = HTML.match(/function setLang\(i\)\{([^\r\n]*)\}/);
  assert.ok(setLangMatch, "setLang function must exist in HTML");
  assert.doesNotMatch(setLangMatch[1], /finalResult|phase\s*=/);
  assert.match(setLangMatch[1], /render\(\)/);
});

test("HTML boot restores full result view for #result=01-07 and copies full share URL", async () => {
  const ctx = bootBrandArchetypesHtml({ hash: "#result=01-07" });

  assert.equal(ctx.elements.get("test-intro").hidden, true);
  assert.equal(ctx.elements.get("test-quiz").hidden, true);
  assert.equal(ctx.elements.get("test-result").hidden, false);

  const resultHtml = ctx.elements.get("test-result").innerHTML;
  assert.match(resultHtml, /主原型 · 赤子/);
  assert.match(resultHtml, /副原型：同路人/);
  assert.match(resultHtml, /定位一句話/);
  assert.match(resultHtml, /品牌語氣/);
  assert.match(resultHtml, /示例品牌文案/);
  assert.match(resultHtml, /可能盲點/);
  assert.match(resultHtml, /經營實踐/);
  assert.match(resultHtml, /品牌一致性檢查/);

  ctx.elements.get("copy-link").click();
  await Promise.resolve();
  assert.deepEqual(ctx.copiedValues, ["https://zhao-wu.com/brand-archetypes#result=01-07"]);
});

test("HTML language switch on restored result preserves primary 01 and secondary 07 across 繁中, 简中, and EN", async () => {
  const ctx = bootBrandArchetypesHtml({ hash: "#result=01-07" });

  // 0: 繁中
  ctx.langButtons[0].click();
  assert.equal(ctx.document.documentElement.lang, "zh-Hant");
  assert.match(ctx.elements.get("test-result").innerHTML, /主原型 · 赤子/);
  assert.match(ctx.elements.get("test-result").innerHTML, /副原型：同路人/);

  // 1: 簡中
  ctx.langButtons[1].click();
  assert.equal(ctx.document.documentElement.lang, "zh-Hans");
  assert.match(ctx.elements.get("test-result").innerHTML, /主原型 · 赤子/);
  assert.match(ctx.elements.get("test-result").innerHTML, /副原型：同路人/);
  assert.match(ctx.elements.get("test-result").innerHTML, /复制分享链接/);

  // 2: EN
  ctx.langButtons[2].click();
  assert.equal(ctx.document.documentElement.lang, "en");
  assert.match(ctx.elements.get("test-result").innerHTML, /Primary · Innocent/);
  assert.match(ctx.elements.get("test-result").innerHTML, /Secondary：Everyperson/);
  assert.match(ctx.elements.get("test-result").innerHTML, /Copy share link/);

  ctx.elements.get("copy-link").click();
  await Promise.resolve();
  assert.deepEqual(ctx.copiedValues, ["https://zhao-wu.com/brand-archetypes#result=01-07"]);
});

test("HTML boot with #type=05 opens atlas only and leaves intro visible", () => {
  const ctx = bootBrandArchetypesHtml({ hash: "#type=05" });
  assert.equal(ctx.elements.get("test-intro").hidden, false);
  assert.equal(ctx.elements.get("test-result").hidden, true);
  assert.match(ctx.elements.get("profile").innerHTML, /05 \//);
  assert.match(ctx.elements.get("profile").innerHTML, /破局者/);
});

test("HTML boot with invalid or empty hashes keeps intro visible and no result", () => {
  for (const hash of ["", "#result=01-01", "#result=13-02", "#foo"]) {
    const ctx = bootBrandArchetypesHtml({ hash });
    assert.equal(ctx.elements.get("test-intro").hidden, false, `intro hidden for ${hash}`);
    assert.equal(ctx.elements.get("test-result").hidden, true, `result visible for ${hash}`);
  }
});

test("HTML retake clears finalResult, switches back to quiz, and clears result hash", () => {
  const reset = clearBrandArchetypeResultState();
  assert.deepEqual(reset, {
    answers: Array(12).fill(-1),
    step: 0,
    phase: "quiz",
    finalResult: null,
    hash: "",
  });

  const ctx = bootBrandArchetypesHtml({ hash: "#result=01-07" });
  ctx.elements.get("retake").click();

  assert.equal(ctx.elements.get("test-intro").hidden, true);
  assert.equal(ctx.elements.get("test-quiz").hidden, false);
  assert.equal(ctx.elements.get("test-result").hidden, true);
  assert.equal(ctx.elements.get("question-num").textContent, "第 1 / 12 題");
  assert.equal(ctx.elements.get("next").disabled, true);
  assert.equal(ctx.location.hash, "");
  assert.equal(ctx.replaceCalls.at(-1), "/brand-archetypes");

  // Switching language after retake must stay in quiz mode and never revive finalResult.
  ctx.langButtons[2].click();
  assert.equal(ctx.elements.get("test-quiz").hidden, false);
  assert.equal(ctx.elements.get("test-result").hidden, true);
  assert.equal(ctx.elements.get("question-num").textContent, "Question 1 of 12");
});

test("HTML completing all 12 questions updates location hash via history.replaceState and copies round-trippable URL", async () => {
  const ctx = bootBrandArchetypesHtml({ hash: "" });
  ctx.elements.get("begin-btn").click();

  for (let step = 0; step < 12; step++) {
    const choiceGroup = step < 7 ? 0 : 2;
    ctx.elements.get("choices").dispatchEvent({
      type: "click",
      target: ctx.makeChoiceButton(choiceGroup),
    });
    ctx.elements.get("next").click();
  }

  assert.equal(ctx.elements.get("test-result").hidden, false);
  assert.match(ctx.location.hash, RESULT_HASH_RE);
  assert.equal(ctx.replaceCalls.at(-1), `/brand-archetypes${ctx.location.hash}`);

  ctx.elements.get("copy-link").click();
  await Promise.resolve();
  assert.equal(ctx.copiedValues.length, 1);

  const parsed = parseBrandArchetypeHash(ctx.copiedValues[0]);
  assert.equal(parsed.kind, "result");
  assert.notEqual(parsed.primary, parsed.secondary);
});
