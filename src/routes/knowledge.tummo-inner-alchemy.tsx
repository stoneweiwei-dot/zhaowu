import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/tummo-inner-alchemy")({
  head: pageHead,
  component: Article,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const SECTIONS = [
  {
    "h": [
      "兩套功法，同一個爐子",
      "两套功法，同一个炉子",
      "Two methods, one furnace"
    ],
    "p": [
      [
        "拙火以觀想與呼吸點燃臍下之火，讓熱沿中脈上行；內丹以精、氣、神為藥物，在丹田結丹。語言不同，結構卻像：都是先把散在四處的能量收回身體中心，再讓它有序地運轉。昭梧看，這正是五行裡「火要歸位」的意思——火不在爐裡，就只是耗散。",
        "拙火以观想与呼吸点燃脐下之火，让热沿中脉上行；内丹以精、气、神为药物，在丹田结丹。语言不同，结构却像：都是先把散在四处的能量收回身体中心，再让它有序地运转。昭梧看，这正是五行里“火要归位”的意思——火不在炉里，就只是耗散。",
        "Tummo kindles fire below the navel through visualisation and breath, sending heat up the central channel; inner alchemy refines essence, qi and spirit into an elixir in the dantian. Different languages, similar structure: gather scattered energy back to the body's centre, then let it circulate in order. In Five-Element terms, fire must return to its place — fire outside the furnace is only dissipation."
      ]
    ]
  },
  {
    "h": [
      "實測說了什麼，沒說什麼",
      "实测说了什么，没说什么",
      "What measurements show, and what they do not"
    ],
    "p": [
      [
        "1981 年哈佛團隊曾實測拙火修行者的手指溫度變化，確實出現明顯上升。這證明「意念與呼吸能改變末梢循環」，不證明任何超自然宣稱。昭梧的態度一貫：能測的就測，測不到的就標明未驗，不拿一半證據賣整套結論。",
        "1981 年哈佛团队曾实测拙火修行者的手指温度变化，确实出现明显上升。这证明“意念与呼吸能改变末梢循环”，不证明任何超自然宣称。昭梧的态度一贯：能测的就测，测不到的就标明未验，不拿一半证据卖整套结论。",
        "In 1981 a Harvard team measured finger-temperature changes in tummo practitioners and found clear rises. That shows mind and breath can alter peripheral circulation; it proves no supernatural claim. Zhaowu's stance is consistent: measure what can be measured, mark the rest unverified, and never sell a whole conclusion on half the evidence."
      ]
    ]
  },
  {
    "h": [
      "邊界：對抗熵增的是秩序，不是逞強",
      "边界：对抗熵增的是秩序，不是逞强",
      "The boundary: order fights entropy, not bravado"
    ],
    "p": [
      [
        "熵增是身體與生活共同的方向：不收拾，就散。拙火與內丹給現代人的啟示，不是去雪山逞強，而是給能量一個爐子——固定的作息、呼吸與專注。具體功法須依具格上師與傳承，閉氣、觀想等操作自行亂練有風險，這一頁不提供步驟。",
        "熵增是身体与生活共同的方向：不收拾，就散。拙火与内丹给现代人的启示，不是去雪山逞强，而是给能量一个炉子——固定的作息、呼吸与专注。具体功法须依具格上师与传承，闭气、观想等操作自行乱练有风险，这一页不提供步骤。",
        "Entropy is the shared direction of body and life: untended, things scatter. The lesson of tummo and inner alchemy is not bravado in the snow but giving energy a furnace — regular sleep, breath and attention. The actual methods require a qualified teacher and lineage; breath retention and visualisation practised alone carry risk, and this page gives no steps."
      ]
    ]
  }
] as const;

function Article() {
  const { locale } = useI18n();
  return (
    <main data-reading-prose className="mx-auto max-w-3xl space-y-5 pb-16">
      <header className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <Link to="/knowledge" className="inline-flex min-h-6 items-center py-0.5 text-sm text-cinnabar">
          {tr(locale, "← 返回昭梧 · 知識庫", "← 返回昭梧 · 知识库", "← Back to Zhaowu Knowledge")}
        </Link>
        <p className="mt-5 text-xs tracking-[0.24em] text-cinnabar">
          {tr(locale, "昭梧 · 知識", "昭梧 · 知识", "ZHAOWU · KNOWLEDGE")}
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">
          {tr(locale, "拙火與內丹：古人如何用身體對抗熵增", "拙火与内丹：古人如何用身体对抗熵增", "Tummo and Inner Alchemy: How the Ancients Fought Entropy with the Body")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale, "雪山上的僧人只穿一件布衣，山洞裡的道士把爐子搬進身體。藏傳的拙火與道家的內丹，是兩套把身體當爐灶的功法。這一頁只講原理與對照，不教方法——兩者都須依具格上師與傳承，切勿自行練習。", "雪山上的僧人只穿一件布衣，山洞里的道士把炉子搬进身体。藏传的拙火与道家的内丹，是两套把身体当炉灶的功法。这一页只讲原理与对照，不教方法——两者都须依具格上师与传承，切勿自行练习。", "A monk in the snow wearing one cloth robe; a Daoist in a cave moving the furnace into his own body. Tibetan tummo and Daoist inner alchemy both treat the body as a stove. This page covers principles and comparison only, not methods — both require a qualified teacher and lineage; do not practise on your own.")}
        </p>
      </header>
      {SECTIONS.map((s, i) => (
        <section key={s.h[0]} className={`seal-border rounded-2xl p-5 sm:p-8 ${i % 2 ? "bg-paper" : "bg-cream"}`}>
          <h2 className="font-display text-2xl text-ink">{tr(locale, s.h[0], s.h[1], s.h[2])}</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
            {s.p.map((para) => (
              <p key={para[0].slice(0, 12)}>{tr(locale, para[0], para[1], para[2])}</p>
            ))}
          </div>
        </section>
      ))}
      <footer className="flex justify-between gap-3">
        <Link to="/knowledge" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink">
          {tr(locale, "← 返回知識庫", "← 返回知识库", "← Back to Knowledge")}
        </Link>
        <a href="/#birth-form" className="inline-flex min-h-11 items-center rounded-full bg-pine px-4 py-2 text-sm text-white">
          {tr(locale, "開始分析", "开始分析", "Start an analysis")}
        </a>
      </footer>
      <KnowledgeReadingNav path="/knowledge/tummo-inner-alchemy" />
      <ContentContinuation currentPath="/knowledge/tummo-inner-alchemy" {...knowledgeContinuation("/knowledge/tummo-inner-alchemy", locale)} />
    </main>
  );
}
