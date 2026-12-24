import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactElement } from "react";
import { dayGanzhi } from "@/lib/bazi/calendar";
import "./role-card.css";

export const Route = createFileRoute("/role-card")({ head: pageHead, component: RoleCardPage });

type Role = { stem: string; name: string; metaphor: string; tags: [string, string, string]; color: string; soft: string; shape: string; mate: string };
const ROLES: Role[] = [
  { stem: "甲", name: "森林小夫子", metaphor: "像剛抽芽的小樹，先踩穩泥土，再向天長。", tags: ["天然呆萌", "抱團取暖", "生長痛"], color: "#85C493", soft: "#E3F2E6", shape: "leaf", mate: "己土・小陶盆" },
  { stem: "乙", name: "慵懶小蔓藤", metaphor: "看似柔弱，其實悄悄纏著整面牆往上爬。", tags: ["軟萌黏人", "偷偷長大", "打不死"], color: "#A4D86C", soft: "#EEF7DC", shape: "vine", mate: "庚金・小鐵塊" },
  { stem: "丙", name: "太陽小飯糰", metaphor: "剛出爐熱騰騰，走到哪都帶著暖意。", tags: ["行走暖爐", "過熱警告", "笨蛋帥哥"], color: "#FF9E53", soft: "#FFEAD9", shape: "sun", mate: "辛金・小寶石" },
  { stem: "丁", name: "深夜小夜燈", metaphor: "不刺眼，默默照亮每個孤單的深夜。", tags: ["內向溫柔", "靈魂共振", "易碎但暖"], color: "#FFC94D", soft: "#FFF3D6", shape: "lamp", mate: "壬水・小企鵝" },
  { stem: "戊", name: "厚道小山丘", metaphor: "公園裡能安心靠著睡午覺的那座胖山。", tags: ["移動靠山", "拒絕內耗", "靠譜老實"], color: "#E2A36B", soft: "#F9E8D8", shape: "hill", mate: "癸水・小雨滴" },
  { stem: "己", name: "溫潤小陶盆", metaphor: "裝滿溫柔泥土，包容所有小情緒。", tags: ["細心照顧", "生活美學", "隱藏戲精"], color: "#D9A066", soft: "#F7E9D7", shape: "pot", mate: "甲木・小夫子" },
  { stem: "庚", name: "叮噹小鐵塊", metaphor: "棱角分明，敲一下會發出清脆鈴聲。", tags: ["嘴硬心軟", "正義感爆棚", "直來直往"], color: "#7EC8E3", soft: "#E1F2FA", shape: "block", mate: "乙木・小蔓藤" },
  { stem: "辛", name: "精緻小寶石", metaphor: "剛擦乾淨的切割鑽石，對美不妥協。", tags: ["閃閃發光", "挑剔但可愛", "精緻生活"], color: "#B79CED", soft: "#EFE8FF", shape: "gem", mate: "丙火・小飯糰" },
  { stem: "壬", name: "浪花小企鵝", metaphor: "滑溜溜衝著浪，永遠在找下一道好玩的浪。", tags: ["思路清奇", "隨性浪人", "三分鐘熱度"], color: "#53B2FF", soft: "#DFF1FF", shape: "wave", mate: "丁火・小夜燈" },
  { stem: "癸", name: "呆萌小雨滴", metaphor: "隨風飄落的晨露，倒映整個世界。", tags: ["共情天花板", "治癒白月光", "淚失禁體質"], color: "#6FC7E8", soft: "#E2F5FC", shape: "drop", mate: "戊土・小山丘" },
];

function Mascot({ role }: { role: Role }) {
  const c = role.color, ink = "#2D231E";
  const body: Record<string, ReactElement> = {
    leaf: <><ellipse cx="100" cy="118" rx="52" ry="58" fill={c} stroke={ink} strokeWidth="5"/><path d="M100 62 Q128 28 158 40 Q150 74 104 70" fill="#5FA873" stroke={ink} strokeWidth="5"/></>,
    vine: <><path d="M52 160 Q40 84 100 58 Q162 84 148 160 Q100 182 52 160Z" fill={c} stroke={ink} strokeWidth="5"/><path d="M100 58 Q100 34 124 34 Q138 34 132 48" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round"/></>,
    sun: <><circle cx="100" cy="112" r="56" fill={c} stroke={ink} strokeWidth="5"/><path d="M100 30 l8 18 M52 52 l14 12 M148 52 l-14 12" stroke={ink} strokeWidth="6" strokeLinecap="round"/></>,
    lamp: <><path d="M62 168 L74 84 Q100 62 126 84 L138 168Z" fill={c} stroke={ink} strokeWidth="5"/><path d="M100 30 Q118 52 100 70 Q82 52 100 30Z" fill="#FF8A3D" stroke={ink} strokeWidth="5"/></>,
    hill: <><path d="M34 168 Q52 82 100 74 Q148 82 166 168Z" fill={c} stroke={ink} strokeWidth="5"/><circle cx="100" cy="66" r="16" fill="#fff" stroke={ink} strokeWidth="5"/></>,
    pot: <><path d="M52 84 L148 84 L136 168 Q100 180 64 168Z" fill={c} stroke={ink} strokeWidth="5"/><ellipse cx="100" cy="84" rx="52" ry="14" fill="#8A5A33" stroke={ink} strokeWidth="5"/><circle cx="100" cy="56" r="18" fill="#E88CA0" stroke={ink} strokeWidth="5"/></>,
    block: <><rect x="48" y="66" width="104" height="104" rx="26" fill={c} stroke={ink} strokeWidth="5"/><path d="M64 66 Q100 34 136 66" fill="#D9EEF7" stroke={ink} strokeWidth="5"/></>,
    gem: <><path d="M100 44 L152 92 L100 172 L48 92Z" fill={c} stroke={ink} strokeWidth="5"/><path d="M48 92 L152 92 M100 44 L78 92 L100 172 L122 92" fill="none" stroke={ink} strokeWidth="4"/></>,
    wave: <><path d="M36 150 Q60 74 116 62 Q168 72 158 124 Q150 158 116 150 Q142 138 132 112 Q108 92 84 116 Q58 140 78 160 Q52 168 36 150Z" fill={c} stroke={ink} strokeWidth="5"/></>,
    drop: <><path d="M100 36 Q152 104 152 132 Q152 172 100 172 Q48 172 48 132 Q48 104 100 36Z" fill={c} stroke={ink} strokeWidth="5"/></>,
  };
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`${role.stem} ${role.name}`} className="rc-mascot">
      <circle cx="100" cy="104" r="88" fill={role.soft} stroke={ink} strokeWidth="5" />
      {body[role.shape]}
      <circle cx="82" cy="118" r="6" fill={ink} /><circle cx="118" cy="118" r="6" fill={ink} />
      <path d="M90 136 Q100 144 110 136" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="66" cy="134" rx="10" ry="6" fill="#FFB3C1" opacity=".85" /><ellipse cx="134" cy="134" rx="10" ry="6" fill="#FFB3C1" opacity=".85" />
    </svg>
  );
}

function RoleCardPage() {
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const role = useMemo(() => {
    if (!date) return null;
    const [y, m, d] = date.split("-").map(Number);
    if (!y || !m || !d) return null;
    const gz = dayGanzhi(y, m, d);
    return { gz, r: ROLES.find((x) => x.stem === gz[0])! };
  }, [date]);
  const share = async () => {
    if (!role) return;
    const text = `我是${role.r.stem}・${role.r.name}｜${role.r.metaphor} zhao-wu.com/role-card`;
    try { if (navigator.share) await navigator.share({ title: "八字角色卡", text, url: "https://zhao-wu.com/role-card/" }); else throw 0; }
    catch { await navigator.clipboard?.writeText(text); setCopied(true); }
  };
  return (
    <main className="rc-page">
      <p className="rc-kicker">昭梧 ZHAOWU</p>
      <h1>八字角色卡</h1>
      <p className="rc-sub">不用緊張，只是來找找你的專屬小夥伴。</p>
      {!done || !role ? (
        <form className="rc-card" onSubmit={(e) => { e.preventDefault(); if (role) setDone(true); }}>
          <label>你的生日<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>出生時辰（不知道也沒關係）<input type="time" value={hour} onChange={(e) => setHour(e.target.value)} /></label>
          <button type="submit">生成我的角色卡 →</button>
          <p className="rc-note">只用生日找日干，不儲存、不上傳。</p>
        </form>
      ) : (
        <section className="rc-result" style={{ background: role.r.soft }} aria-live="polite">
          <Mascot role={role.r} />
          <p className="rc-i-am">我是</p>
          <h2>{role.r.stem}・{role.r.name}</h2>
          <p className="rc-metaphor">{role.r.metaphor}</p>
          <div className="rc-tags">{role.r.tags.map((t) => <span key={t}>#{t}</span>)}</div>
          <div className="rc-rows">
            <p><span>日柱</span><b>{role.gz}</b></p>
            <p><span>最合拍</span><b>{role.r.mate}</b></p>
          </div>
          <button className="rc-share" onClick={share}>{copied ? "已複製，去分享吧" : "分享我的角色卡"}</button>
          <button className="rc-again" onClick={() => setDone(false)}>再測一個</button>
          <p className="rc-note">角色卡是性格比喻，不是命盤結論。想看真盤，回首頁排盤。</p>
        </section>
      )}
      <div className="rc-all">{ROLES.map((r) => <span key={r.stem} style={{ background: r.soft }}>{r.stem}・{r.name}</span>)}</div>
    </main>
  );
}
