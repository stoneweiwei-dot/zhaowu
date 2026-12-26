import { useState } from "react";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { dayGanzhi } from "@/lib/bazi/calendar";
import "./role-card.css";

export const Route = createFileRoute("/role-card")({ head: pageHead, component: RoleCardPage });

// 十天干角色卡 · 命書小分區（設定包 v1，第二版卡牌圖）
const CARDS = [
  { stem: "甲", name: "大樹", element: "陽木", weapon: "藤紋木盾", skill: "年輪壁壘", keywords: "生長 · 守護 · 堅韌", img: "/art/ten-stems/jia.svg" },
  { stem: "乙", name: "花靈", element: "陰木", weapon: "花藤法杖", skill: "百花繚亂", keywords: "柔韌 · 治癒 · 綻放", img: "/art/ten-stems/yi.svg" },
  { stem: "丙", name: "烈焰", element: "陽火", weapon: "火焰劍", skill: "焚天劍", keywords: "熾烈 · 爆發 · 熱情", img: "/art/ten-stems/bing.svg" },
  { stem: "丁", name: "星火", element: "陰火", weapon: "星火燈籠", skill: "引路星火", keywords: "靈明 · 指引 · 溫火", img: "/art/ten-stems/ding.svg" },
  { stem: "戊", name: "山石", element: "陽土", weapon: "岩石戰錘", skill: "崩岩震", keywords: "厚重 · 穩固 · 承載", img: "/art/ten-stems/wu.svg" },
  { stem: "己", name: "金果", element: "陰土", weapon: "麥穗鈴", skill: "豐穗之祝", keywords: "豐收 · 滋養 · 孕育", img: "/art/ten-stems/ji.svg" },
  { stem: "庚", name: "甲士", element: "陽金", weapon: "金戈", skill: "斷金一閃", keywords: "銳利 · 果決 · 肅殺", img: "/art/ten-stems/geng.svg" },
  { stem: "辛", name: "白雲", element: "陰金", weapon: "玉石寶珠", skill: "雲隱珠輝", keywords: "清靈 · 潔淨 · 飄逸", img: "/art/ten-stems/xin.svg" },
  { stem: "壬", name: "海浪", element: "陽水", weapon: "三叉戟", skill: "怒濤戟", keywords: "奔湧 · 浩蕩 · 變通", img: "/art/ten-stems/ren.svg" },
  { stem: "癸", name: "水滴", element: "陰水", weapon: "露珠瓶", skill: "甘露潤物", keywords: "潤澤 · 滲透 · 至柔", img: "/art/ten-stems/gui.svg" },
] as const;

function RoleCardPage() {
  const [birth, setBirth] = useState("");
  const [mine, setMine] = useState<(typeof CARDS)[number] | null>(null);
  const [error, setError] = useState("");

  function reveal() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
    if (!m) { setError("請選出生日期"); return; }
    const gz = dayGanzhi(Number(m[1]), Number(m[2]), Number(m[3]));
    const card = CARDS.find((c) => c.stem === gz[0]);
    if (!card) { setError("算不出日干，換個日期再試"); return; }
    setError("");
    setMine(card);
  }

  return (
    <main className="rc-page">
      <p className="rc-kicker">昭梧 ZHAOWU · 命書小分區</p>
      <h1>十天干角色卡</h1>
      <p className="rc-sub">輸入生日，命中你的日干小夥伴。</p>

      <section className="rc-card">
        <label>
          出生日期
          <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} />
        </label>
        {error && <p className="rc-note" role="alert">{error}</p>}
        <button type="button" onClick={reveal}>抽我的角色卡</button>
        <p className="rc-note">只用日期算日干，不上傳、不儲存。十干無高下，角色卡是文化象意，不替代整局命書判斷。</p>
      </section>

      {mine && (
        <section className="rc-result" aria-live="polite">
          <p className="rc-i-am">你的日干是{mine.stem} · {mine.element}</p>
          <img className="rc-mascot" src={mine.img} alt={`${mine.stem} · ${mine.name}角色卡`} width={300} height={675} />
          <h2>{mine.stem} · {mine.name}</h2>
          <div className="rc-tags">{mine.keywords.split(" · ").map((k) => <span key={k}>{k}</span>)}</div>
          <div className="rc-rows">
            <p><span>武器</span><strong>{mine.weapon}</strong></p>
            <p><span>技能</span><strong>{mine.skill}</strong></p>
          </div>
          <a className="rc-share" href="/pricing" style={{ textAlign: "center", textDecoration: "none" }}>看命書三檔價目</a>
          <a className="rc-again" href="/">回首頁免費排盤</a>
        </section>
      )}

      <h2 className="rc-gallery-title">十位小夥伴圖鑑</h2>
      <section className="rc-gallery">
        {CARDS.map((c) => (
          <figure key={c.stem} className={mine?.stem === c.stem ? "rc-figure rc-mine" : "rc-figure"}>
            <img src={c.img} alt={`${c.stem} · ${c.name}角色卡`} loading="lazy" width={300} height={675} />
            <figcaption>{c.stem} · {c.name}<small>{c.element} · {c.skill}</small></figcaption>
          </figure>
        ))}
      </section>
    </main>
  );
}
