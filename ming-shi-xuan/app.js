import {
  calculate,
  translate,
  supporting,
  practice,
  patternNotes,
  cities,
  currentPrice,
  bundle,
} from "./reading";
import { sprite } from "./sprite";
import { makeCard, saveFile, saveBook } from "./save";
import { ART } from "./art";
import paper from "./style.css?inline";

const styles = document.createElement("style");
styles.textContent = paper;
document.head.append(styles);

const root = document.querySelector("#app");
navigator.serviceWorker?.addEventListener("message", (event) => {
  if (event.data?.type === "ZHAOWU_RELEASE_PROBE") {
    event.ports[0]?.postMessage({
      type: "ZHAOWU_CLIENT_RELEASE",
      release: __ZHAOWU_RELEASE_ID__,
    });
  }
});
const $ = (s) => root.querySelector(s);
const languages = ["zh-Hant", "zh-Hans", "en"];
const initialLocale = new URLSearchParams(location.search).get("lang");
let lang = Math.max(0, languages.indexOf(initialLocale)),
  page = "birth",
  chapter = 0,
  result,
  r,
  opened = false,
  frame,
  runId = 0;
let card, pendingCard, previewURL;
const t = (...s) => s[lang];
const sitePath = () => t("/", "/zh-hans/", "/en/");
const draft = { date: "", time: "", city: "", gender: "unspecified" };
const sample = {
  date: "1995-04-16",
  time: "09:30",
  city: "17",
  gender: "female",
};
const btn = (action, label, style = "link", extra = "") =>
  `<button type="button" class="${style}" data-act="${action}" ${extra}>${label}</button>`;
const picture = (key, alt = "", cl = "") =>
  `<img class="${cl}" data-art="${key}" alt="${alt}">`;
const mark = () =>
  `<span class="brand">${picture("logo")}<span>昭 梧<small>ZHAOWU</small></span></span>`;
const sections = () =>
  t(["命", "勢", "選"], ["命", "势", "选"], ["Nature", "Timing", "Choice"]);
const plans = () =>
  t(
    ["像素命象 RPG", "3D 命象盲盒", "宋式人生長卷"],
    ["像素命象 RPG", "3D 命象盲盒", "宋式人生长卷"],
    ["Pixel quest", "3D keepsake", "Song handscroll"],
  );
const labels = () =>
  t(
    ["命象初見", "三卷比較", "我的命象"],
    ["命象初见", "三卷比较", "我的命象"],
    ["First reading", "Compare", "My reading"],
  );
const inference = () =>
  t("子平八字 · 推論", "子平八字 · 推论", "Zi Ping BaZi · Interpretation");
const symbolic = () => t("藝術象徵", "艺术象征", "Symbolic portrait");
const check = () => t("現實核對", "现实核对", "Reality check");
const intro = () =>
  t(
    "一份生辰，三種深度",
    "一份生辰，三种深度",
    "One birth chart, three readings",
  );
const foot = () =>
  `<footer>昭梧 ZHAOWU　·　STONE ${t("原創", "原创", "Original")}<br>${t("命書試讀 · 免費體驗", "命书试读 · 免费体验", "Free reading preview")}</footer>`;
function header() {
  const dest =
    page === "birth"
      ? ""
      : page === "free"
        ? "birth"
        : page === "compare"
          ? "free"
          : "compare";
  const back =
    dest === "birth"
      ? t("改生辰", "改生辰", "Edit")
      : dest === "free"
        ? labels()[2]
        : labels()[1];
  return `<header><a href="${sitePath()}" aria-label="${t("回昭梧首頁", "回昭梧首页", "Zhaowu home")}">${mark()}</a>${dest ? btn(dest, "‹ " + back, "back") : ""}<select id="locale" aria-label="Language / 語言">${["繁中", "简中", "EN"].map((x, i) => `<option value="${i}" ${lang === i ? "selected" : ""}>${x}</option>`).join("")}</select></header>`;
}
function birth() {
  const option = (v, label, key) =>
    `<option value="${v}" ${draft[key] === String(v) ? "selected" : ""}>${label}</option>`;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  return `<section class="hero">${picture("lake")}<div><span class="eyebrow">${t("昭梧命書　／　免費初見", "昭梧命书　／　免费初见", "ZHAOWU　/　FREE READING")}</span>
  <h1>${t("命・勢・選", "命・势・选", "Nature, timing<br>& choice")}</h1>${intro()}</div></section>
  <form><div class="cap"><h2>${t("你的生辰", "你的生辰", "Birth details")}</h2>${btn("sample", t("用示例試讀 →", "用示例试读 →", "Try a sample →"))}</div>
  <label>${t("出生日期", "出生日期", "Birth date")}<span class="picker"><input name="date" type="date" min="1901-01-01" max="${today}" value="${draft.date}" required><span>${t("選擇日期", "选择日期", "Choose date")}</span></span></label>
  <label>${t("當地時間", "当地时间", "Local time")}<span class="picker"><input name="time" type="time" value="${draft.time}" required><span>${t("選擇時間", "选择时间", "Choose time")}</span></span></label>
  <label>${t("出生地", "出生地", "Birthplace")}<select required name="city">${option("", t("選擇城市", "选择城市", "Select city"), "city")}${cities(
    languages[lang],
  )
    .map((x, i) => option(i, x, "city"))
    .join("")}</select></label>
  <label>${t("傳統排運", "传统排运", "Cycle basis")}<select name="gender">${["unspecified", "female", "male"].map((v, i) => option(v, t(["暫不提供", "女", "男"], ["暂不提供", "女", "男"], ["Skip cycles", "Female", "Male"])[i], "gender")).join("")}</select></label>
  <p class="note">${t("依出生地校正真太陽時。生辰只在此頁計算，重新載入即清除。", "依出生地校正真太阳时。生辰只在此页计算，重新载入即清除。", "Uses local true solar time. Your details stay on this page and clear on reload.")}</p>
  <div id="error" role="alert"></div><button class="primary">${t("免費看命象", "免费看命象", "Read my chart for free")}　→</button></form>`;
}
function facts() {
  const c = result.chart;
  return `<div class="facts"><small>${t("輸入資料", "输入资料", "Your input")}</small><p>${cities(languages[lang])[draft.city]} · ${c.civilStamp}</p>
  <small>${t("排盤計算 · 真太陽時", "排盘计算 · 真太阳时", "Calculated · True solar time")}</small>
  <p>${c.trueSolarStamp} · ${c.timezone}</p><div class="pillars">${r.pillars.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join("")}</div></div>`;
}
function warning() {
  return (
    (result.chart.birthTimeReview.required
      ? `<p class="notice">${t("真太陽時校正跨時辰或日期，請核對出生紀錄。以下暫依校正時間。", "真太阳时校正跨时辰或日期，请核对出生记录。以下暂依校正时间。", "Solar correction crosses an hour or day boundary. Check your record. This preview uses corrected time.")}</p>`
      : "") +
    (draft.gender === "unspecified"
      ? `<p class="note">${t("未選排運，勢只讀日常節奏。", "未选排运，势只读日常节奏。", "No cycle basis selected. Timing covers everyday rhythms only.")}</p>`
      : "")
  );
}
function trio() {
  return `<div class="trio">${r.steps.map((v, i) => `<section><h3>${sections()[i]}</h3><p>${v}</p></section>`).join("")}</div>`;
}
function free() {
  return `<div class="pad"><div class="cap"><small>${labels()[0]}　/　${t("免費", "免费", "Free")}</small>${btn("birth", t("重填", "重填", "Reset"), "reset")}</div>
  <h1>${r.verse}</h1>${warning()}<small>${inference()}</small>${trio()}
  <details><summary>${t("核對生辰與四柱", "核对生辰与四柱", "Check input & pillars")}</summary>${facts()}<p>${r.basis} ${r.exposure}</p></details>
  <aside class="portrait">${picture("lake")}${picture("boy", r.name, "mini")}<div><small>${symbolic()}</small><h2>${r.name}</h2></div></aside>
  <p class="note">${t("命辭與人物是象徵。請以自己的經歷核對解讀。", "命辞与人物是象征。请以自己的经历核对解读。", "The verse and figure are symbols. Check the reading against your own experience.")}</p>
  ${btn("compare", t("比較三種命書", "比较三种命书", "Compare the three editions") + "　→", "primary")}</div>`;
}
function toy() {
  return `<div class="toy variant${r.theme}">${picture(r.theme === 4 ? "celadon" : "series", r.name)}</div>`;
}
function compare() {
  const desc = t(
    [
      "走三站，讀性情與行動，帶走像素角色卡。",
      "加讀相處習慣、消耗與助力，收藏公仔故事卡。",
      "展讀人生三境、格局與大運，附紫微、靈數旁證，可保存全卷。",
    ],
    [
      "走三站，读性情与行动，带走像素角色卡。",
      "加读相处习惯、消耗与助力，收藏公仔故事卡。",
      "展读人生三境、格局与大运，附紫微、灵数旁证，可保存全卷。",
    ],
    [
      "Explore three stops, try a small task and keep your pixel card.",
      "Add relationships, drains and support. Reveal a figurine and keep its story.",
      "Read three life chapters, structure, cycles and supporting notes. Save the whole book.",
    ],
  );
  const art = [
    picture("trail") + picture("boy", "", "walk"),
    toy(),
    picture("silk"),
  ];
  return `<div class="pad"><small>${intro()}</small><h1>${t("選一種讀法", "选一种读法", "Choose an edition")}</h1>
  <p class="note">${t("同一份子平八字。以下均為人民幣提案價，尚未開售，澳幣未定。", "同一份子平八字。以下均为人民币提案价，尚未开售，澳元未定。", "One BaZi chart. Proposed CNY prices only. No sales or AUD tiers yet.")}</p>
  ${plans()
    .map((name, i) =>
      btn(
        ["quest", "box", "book"][i],
        `<span class="thumb t${i}">${art[i]}</span><span class="choice"><strong>${name}</strong><span>${desc[i]}</span><span class="price">¥${[44, 188, 266][i]} <b>${t("試讀", "试读", "Preview")} ↗</b></span></span>`,
        "plan",
      ),
    )
    .join("")}
  <details><summary>${t("正式站現售權益", "正式站现售权益", "Current live offer")}</summary>
  <p>${t("八字單次解鎖完整命書（白話與插圖）和專業詳解（術語與六系統摘要）。", "八字单次解锁完整命书（白话与插图）和专业详解（术语与六系统摘要）。", "One BaZi payment unlocks the illustrated reading and professional terms with six system summaries.")} ${currentPrice} / ¥108</p>
  <p>${t("另售六系統套裝", "另售六系统套装", "Separate six-system bundle")} ${bundle} · <a href="${sitePath()}pricing/" target="_blank" rel="noopener noreferrer">${t("正式價目", "正式价目", "Live prices")} ↗</a></p></details></div>`;
}
function tabs(action, items) {
  return `<nav>${items.map((s, i) => btn(action + i, s, "tab", `aria-pressed="${i === chapter}"`)).join("")}</nav>`;
}
function saveControls() {
  return `<div class="controls">${btn("card", t("收藏角色卡", "收藏角色卡", "Keep card"), "primary")}${btn("share", t("分享", "分享", "Share"), "line")}</div>
  <div id="saved" role="status"></div>`;
}
const stops = () =>
  t(
    ["松徑", "朱橋", "山亭"],
    ["松径", "朱桥", "山亭"],
    ["Pine path", "Red bridge", "Hilltop"],
  );
function questText() {
  const tasks = t(
    [
      "想起一次你做得特別順手的事，寫下當時用到的長處。",
      "找出這週最費心的一件事，試著少接一項，觀察有何不同。",
      "下一次答應邀約前，先說出你能留給它的時間。",
    ],
    [
      "想起一次你做得特别顺手的事，写下当时用到的长处。",
      "找出这周最费心的一件事，试着少接一项，观察有何不同。",
      "下一次答应邀约前，先说出你能留给它的时间。",
    ],
    [
      "Recall one thing that came easily. Write down the skill you used.",
      "Drop one optional task this week and see how your pace changes.",
      "Before accepting an invitation, say how much time you can give it.",
    ],
  );
  return `<div class="questTop"><strong>${stops()[chapter]}</strong>0${chapter + 1} / 03</div><p>${r.steps[chapter]}</p><small>${check()}　/　${t("任務", "任务", "Quest")}</small><p>${tasks[chapter]}</p>
  ${btn("move" + ((chapter + 1) % 3), chapter === 2 ? t("再走一遍", "再走一遍", "Play again") : t("前往", "前往", "Go to") + " " + stops()[chapter + 1] + " →", "next")}`;
}
const positions = [
  [22, 86],
  [50, 54],
  [82, 32],
];
function quest() {
  return `<div class="questHead">${picture("boy", r.name)}<div><small>${plans()[0]}　/　${symbolic()}</small><h1>${r.name}</h1>${r.verse}</div></div>
  <div class="map">${picture("trail", t("山徑經朱橋通往山亭", "山径经朱桥通往山亭", "Trail across the red bridge to the pavilion"))}
  ${positions.map(([x, y], i) => btn("move" + i, `<span>${i + 1}</span>`, "point", `style="left:${x}%;top:${y}%" aria-label="${stops()[i]}" aria-pressed="${chapter === i}"`)).join("")}
  ${picture("boy", "", "walk")}</div><div class="pad">${tabs("move", sections())}<div id="questText" aria-live="polite">${questText()}</div>${saveControls()}<p class="note">${inference()}</p></div>`;
}
function box() {
  return `<div class="pad center"><small>${plans()[1]}　 /　${symbolic()}</small><h1>${opened ? r.name : t("一盒山水", "一盒山水", "A landscape in a box")}</h1>
  <div class="stage ${opened ? "opened" : ""}">${toy()}<div class="lid">${picture("silk")}${mark()}<span>${t("山 水 藏 品", "山 水 藏 品", "ATELIER")}</span></div></div>
  ${
    opened
      ? `<small>${t("青瓷 · 玉佩 · 紙盒", "青瓷 · 玉佩 · 纸盒", "Celadon · Jade · Paper")}　/　0${r.theme + 1}</small>
  <p class="story">${r.story}</p>${saveControls()}
  <div class="left"><small>${inference()}</small>${trio()}
  <h3>${t("相處的節奏", "相处的节奏", "Rhythm in relationships")}</h3><p>${r.plain.decade ? r.plain.energy : practice(result, t)}</p>
  <h3>${t("消耗與助力", "消耗与助力", "Drains & support")}</h3><p>${r.plain.drains || ""} ${r.plain.helps || ""}</p><small>${check()}</small><p>${t("回想最近一次答應幫忙，說好要做的事和最後做的事相差多少？", "回想最近一次答应帮忙，说好要做的事和最后做的事相差多少？", "Think of the last favour you did. How much did you agree to, and how much did you end up doing?")}</p></div>
  ${btn("close", t("重新合盒", "重新合盒", "Close the box"))}`
      : `<p class="note">${t("依日主配對，重開仍是同一位。沒有付費抽獎。", "依日主配对，重开仍是同一位。没有付费抽奖。", "Your Day Master fixes the figure. No paid draws.")}</p>${btn("open", t("揭開藏盒", "揭开藏盒", "Open the box"), "primary")}`
  }</div>`;
}
function book() {
  const titles = t(
    ["少時 · 松下問心", "行路 · 一舟過水", "歸處 · 山亭留白"],
    ["少时 · 松下问心", "行路 · 一舟过水", "归处 · 山亭留白"],
    [
      "Early years · Under the pine",
      "Working life · The crossing",
      "Later years · The pavilion",
    ],
  );
  const questions = t(
    [
      "小時候，別人總說你擅長什麼？你現在依然享受它嗎？",
      "把一次轉折寫成兩行。第一行記下環境變化，第二行記下自己做過的決定。",
      "如果每週能多出半天，你想把它留給誰？這週先為他留十分鐘。",
    ],
    [
      "小时候，别人总说你擅长什么？你现在依然享受它吗？",
      "把一次转折写成两行。第一行记下环境变化，第二行记下自己做过的决定。",
      "如果每周能多出半天，你想把它留给谁？这周先为他留十分钟。",
    ],
    [
      "What did people notice you were good at as a child? Do you still enjoy it?",
      "Describe a turning point in two lines. What changed around you? What did you decide?",
      "Who would you spend an extra half day with each week? Give them ten minutes this week.",
    ],
  );
  const secondary = supporting(result, languages[lang], t);
  const time = r.cycles.length
    ? `<h3>${t("大運年表", "大运年表", "Ten-year cycles")}</h3><div class="cycles">${r.cycles.map(([span, label, current]) => `<div>${span}　${label} ${current ? " · " + t("當前", "当前", "Now") : ""}</div>`).join("")}</div>`
    : "";
  const { visible, pairs } = patternNotes(result, languages[lang], t);
  const notes = `<h3>${t("天干十神", "天干十神", "Stem relationships")}</h3><p>${visible.join("<br>")}</p>
  ${
    pairs.length
      ? `<h3>${t("原局地支", "原局地支", "Branch relationships")}</h3><p>${pairs.join("<br>")}</p>
  <p class="note">${t("合沖只標記結構條件，不能據此斷定某件事會發生。", "合冲只标记结构条件，不能据此断定某件事会发生。", "These patterns alone cannot establish that a particular event will happen.")}</p>`
      : ""
  }`;
  const extra = [
    `<h3>${t("月令與格局", "月令与格局", "Month & pattern")}</h3><p>${r.basis} ${r.exposure}</p>${facts()}${notes}`,
    `<h3>${t("日常節奏", "日常节奏", "Pace of life")}</h3><p>${r.plain.decade ? r.plain.energy : ""} ${r.plain.drains || ""}</p>${time}<h3>${t("工作中的選擇", "工作中的选择", "Choices at work")}</h3><p>${practice(result, t)}</p>`,
    `<h3>${t("可以借的力", "可以借的力", "Finding support")}</h3><p>${r.plain.helps || r.plain.energy}</p>
    <h3>${t("旁證札記", "旁证札记", "Supporting notes")}</h3><p>${secondary.join("<br>")}</p>
    <p class="note">${t("紫微依出生地民用時間，靈數取公曆生日。兩者僅供對讀，不改子平主判。", "紫微依出生地民用时间，灵数取公历生日。两者仅供对读，不改子平主判。", "Zi Wei uses civil time and numerology uses the calendar date. Both are secondary to the BaZi reading.")}</p>`,
  ];
  return `<div class="cover"><small>${plans()[2]}　/　${symbolic()}</small><h1>${r.name} ${t("小卷", "小卷", "· A life in ink")}</h1><p>${r.verse}</p></div>
  <div class="pan" tabindex="0" aria-label="${plans()[2]}">${picture("silk", titles.join(" / "))}<div class="anchors"><i></i><i></i><i></i></div></div>
  <div class="pad"><div class="cap"><small>${t("左右展卷", "左右展卷", "Swipe the scroll")}　↔</small>${btn("all", t("通讀全卷", "通读全卷", "Read all"), "all", 'aria-pressed="false"')}</div>
  ${tabs("scene", sections())}
  <article id="manuscript">${warning()}<small>${inference()}</small>${titles
    .map(
      (
        title,
        i,
      ) => `<section class="leaf" ${i === chapter ? "" : "hidden"}><h2>${sections()[i]}　${title}</h2>
  <p>${r.steps[i]}</p>${extra[i]}<small>${check()}</small><p>${questions[i]}</p></section>`,
    )
    .join("")}</article>
  <p class="note">${t("畫面借人生階段起興。保存檔含生辰，請私下保管。", "画面借人生阶段起兴。保存文件含生辰，请私下保管。", "Scenes are metaphors. The file includes birth details. Keep it private.")}</p>
  ${btn("saveBook", t("保存完整命書", "保存完整命书", "Save the full book"), "line")}<div id="saved" role="status"></div></div>`;
}
function hydrate() {
  root.querySelectorAll("[data-art]").forEach((img) => {
    img.onerror = () => {
      img.hidden = true;
    };
    img.src =
      img.dataset.art === "boy" ? sprite(r.theme) : ART[img.dataset.art];
  });
}
function selectTab(i) {
  chapter = i;
  root
    .querySelectorAll("nav button")
    .forEach((el, j) => el.setAttribute("aria-pressed", String(j === i)));
}
function showScene(i, scroll) {
  selectTab(i);
  root.querySelectorAll(".leaf").forEach((el, j) => (el.hidden = j !== i));
  $(".all").setAttribute("aria-pressed", "false");
  const el = $(".pan");
  if (scroll) el.scrollLeft = el.clientWidth * i;
}
function readAll() {
  $(".all").setAttribute("aria-pressed", "true");
  root.querySelectorAll(".leaf").forEach((el) => (el.hidden = false));
}
// Prepare the PNG before the tap so the system share sheet can open within
// the user gesture. A stale render must never supply another figure's card.
function prepareCard() {
  const id = runId;
  const name = "zhaowu-" + page + ".png";
  return makeCard(page, r, plans()[page === "quest" ? 0 : 1])
    .then((blob) => {
      if (id !== runId) return;
      card = new File([blob], name, { type: "image/png" });
      return card;
    })
    .catch(() => null);
}
function previewCard(file, saved) {
  if (previewURL) URL.revokeObjectURL(previewURL);
  const image = new Image();
  previewURL = URL.createObjectURL(file);
  image.src = previewURL;
  image.alt = r.name;
  saved.textContent = t(
    "可長按存圖，再從相簿分享。卡片不含生辰。",
    "可长按存图，再从相册分享。卡片不含生辰。",
    "Save the image to share. Birth details are omitted.",
  );
  saved.append(image);
}
function move(i, animate) {
  const start = chapter;
  selectTab(i);
  root
    .querySelectorAll(".point")
    .forEach((el, j) => el.setAttribute("aria-pressed", String(j === i)));
  $("#questText").innerHTML = questText();
  const hero = $(".walk");
  const route = [
    positions[0],
    [27, 81],
    [20, 71],
    [26, 63],
    [34, 59],
    positions[1],
    [59, 54],
    [71, 48],
    [66, 41],
    [73, 36],
    positions[2],
  ];
  const frames = [sprite(r.theme), sprite(r.theme, 2), sprite(r.theme, 3)];
  const journey = route.slice(
    Math.min(i, start) * 5,
    Math.max(i, start) * 5 + 1,
  );
  if (i < start) journey.reverse();
  clearInterval(frame);
  const place = ([x, y], idx = 0) => {
    hero.style.left = x + "%";
    hero.style.top = y + "%";
    hero.src = frames[idx];
  };
  if (
    !animate ||
    start === i ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return place(positions[i]);
  let step = 0;
  frame = setInterval(() => {
    place(journey[step], step === journey.length - 1 ? 0 : 1 + (step % 2));
    if (++step === journey.length) clearInterval(frame);
  }, 70);
}
function render(top = true) {
  const keepAll =
    !top &&
    page === "book" &&
    $(".all")?.getAttribute("aria-pressed") === "true";
  clearInterval(frame);
  runId++;
  card = null;
  pendingCard = null;
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = null;
  document.documentElement.lang = languages[lang];
  document.title =
    t("命・勢・選", "命・势・选", "Nature, timing & choice") + " | ZHAOWU";
  if (result) r = translate(result, languages[lang], t);
  root.className = page;
  root.innerHTML =
    header() +
    `<main tabindex="-1">${{ birth, free, compare, quest, box, book }[page]()}</main>` +
    foot();
  hydrate();
  if (page === "quest") move(chapter, false);
  if (page === "quest" || (page === "box" && opened))
    pendingCard = prepareCard();
  if (page === "book") {
    if (keepAll) readAll();
    const pan = $(".pan");
    pan.scrollLeft = chapter * pan.clientWidth;
    let timer;
    pan.onscroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!pan.isConnected) return;
        const n = Math.round(pan.scrollLeft / pan.clientWidth);
        if (n !== chapter && n >= 0 && n <= 2) showScene(n, false);
      }, 100);
    };
  }
  if (top) {
    $("main").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function go(dest) {
  if (page !== dest) history.pushState({ dest }, "", "#" + dest);
  page = dest;
  chapter = 0;
  opened = false;
  render();
}
window.onpopstate = (e) => {
  page = (result && e.state?.dest) || "birth";
  chapter = 0;
  opened = false;
  render();
};
function start() {
  try {
    result = calculate(draft);
  } catch {
    $("#error").textContent = t(
      "無法排盤，請核對生辰。",
      "无法排盘，请核对生辰。",
      "Check your birth details.",
    );
    return;
  }
  go("free");
}
function remember() {
  if ($("form"))
    Object.assign(draft, Object.fromEntries(new FormData($("form"))));
}
root.onsubmit = (e) => {
  e.preventDefault();
  remember();
  start();
};
root.onchange = (e) => {
  if (e.target.id !== "locale") return;
  remember();
  lang = Number(e.target.value);
  history.replaceState(
    history.state,
    "",
    "?lang=" + languages[lang] + location.hash,
  );
  render(false);
};
root.onclick = async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.act;
  if (a === "sample") {
    Object.assign(draft, sample);
    start();
    return;
  }
  if (a === "birth" && b.classList.contains("reset")) {
    result = null;
    Object.assign(draft, {
      date: "",
      time: "",
      city: "",
      gender: "unspecified",
    });
  }
  if (a === "open" || a === "close") {
    opened = a === "open";
    render();
    return;
  }
  if (a.startsWith("move")) {
    move(Number(a.at(-1)), true);
    return;
  }
  if (a.startsWith("scene")) {
    showScene(Number(a.at(-1)), true);
    return;
  }
  if (a === "all") {
    const full = b.getAttribute("aria-pressed") === "true";
    if (full) showScene(chapter, true);
    else readAll();
    return;
  }
  if (["card", "share", "saveBook"].includes(a)) {
    const saved = $("#saved"),
      id = runId;
    try {
      if (a === "saveBook") {
        await saveBook(
          languages[lang],
          r.name,
          mark(),
          $(".cover"),
          $("#manuscript"),
          foot(),
        );
        saved.textContent = t(
          "已請求下載，可離線開啟 HTML。",
          "已请求下载，可离线打开 HTML。",
          "Download requested. Open the HTML offline.",
        );
        return;
      }
      const file = card || (await pendingCard);
      if (id !== runId) return;
      if (!file) {
        pendingCard = prepareCard();
        throw Error("PNG unavailable");
      }
      if (a === "share" && navigator.share) {
        try {
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file] });
            return;
          }
        } catch (err) {
          if (err.name !== "AbortError" && id === runId)
            previewCard(file, saved);
          return;
        }
      }
      previewCard(file, saved);
      saveFile(file, file.name);
    } catch (err) {
      if (err.name !== "AbortError")
        saved.textContent = t(
          "無法匯出，仍可閱讀全文。",
          "无法导出，仍可阅读全文。",
          "Export unavailable. The reading is still here.",
        );
    }
    return;
  }
  go(a);
};
history.replaceState({ dest: "birth" }, "");
render();
