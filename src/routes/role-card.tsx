import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import "./role-card.css";

export const Route = createFileRoute("/role-card")({ head: pageHead, component: RoleCardPage });

function RoleCardPage() {
  return (
    <main className="rc-page">
      <p className="rc-kicker">昭梧 ZHAOWU</p>
      <h1>八字角色卡</h1>
      <section className="rc-card" aria-live="polite">
        <p className="rc-metaphor">十天干小夥伴正在重新繪製中。</p>
        <p className="rc-note">舊版已下線。新版完成並通過手機版驗收後才會重新開放。</p>
        <a className="rc-share" href="/" style={{ textAlign: "center", textDecoration: "none" }}>回首頁排盤</a>
      </section>
    </main>
  );
}
