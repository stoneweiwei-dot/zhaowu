import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/dao-gives-birth-to-one")({
  head: pageHead,
  component: Article,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const SECTIONS = [
  {
    "h": [
      "一、二、三分別是什麼",
      "一、二、三分别是什么",
      "What One, Two and Three are"
    ],
    "p": [
      [
        "「一」是未分的整體，「二」是陰陽兩面分出來，「三」是陰陽相交、和氣生成——有了交感，才有萬物。昭梧的講法：世界不是從零件拼起來的，是從關係長出來的。先有對立，再有交會，事物才成立。",
        "“一”是未分的整体，“二”是阴阳两面分出来，“三”是阴阳相交、和气生成——有了交感，才有万物。昭梧的讲法：世界不是从零件拼起来的，是从关系长出来的。先有对立，再有交会，事物才成立。",
        "One is the undivided whole; Two is yin and yang separating out; Three is their meeting, where harmony arises — only with interaction do things exist. Zhaowu's phrasing: the world is not assembled from parts, it grows from relationships. Opposition first, then meeting, then things."
      ]
    ]
  },
  {
    "h": [
      "和八字五行怎麼接",
      "和八字五行怎么接",
      "How it connects to the Five Elements"
    ],
    "p": [
      [
        "陰陽分出之後，氣的運行分出五行：木火土金水是五種「動法」，不是五種物質。所以看八字看的不是你「屬什麼」，而是你命局裡五種動法怎麼配比、怎麼相生相剋。道生一是源頭，五行是分工，十天干是落到每個人身上的具體形狀。",
        "阴阳分出之后，气的运行分出五行：木火土金水是五种“动法”，不是五种物质。所以看八字看的不是你“属什么”，而是你命局里五种动法怎么配比、怎么相生相克。道生一是源头，五行是分工，十天干是落到每个人身上的具体形状。",
        "After yin and yang separate, the movement of qi differentiates into the Five Elements: Wood, Fire, Earth, Metal and Water are five ways of moving, not five substances. So a BaZi reading is not about which element you 'belong to', but how the five movements are proportioned and interact in your chart. The Dao giving birth to One is the source; the elements are the division of labour; the ten stems are the concrete shape it takes in a person."
      ]
    ]
  },
  {
    "h": [
      "邊界：負陰而抱陽",
      "边界：负阴而抱阳",
      "The boundary: carrying yin, embracing yang"
    ],
    "p": [
      [
        "同章後半句：萬物負陰而抱陽，沖氣以為和。昭梧把這句當判讀的底線——任何命局、任何人，都是陰陽兩面同時在，差別只在配比與時機。只講吉不講凶、只講陽不講陰的說法，都違背這一章。看盤如此，做人如此。",
        "同章后半句：万物负阴而抱阳，冲气以为和。昭梧把这句当判读的底线——任何命局、任何人，都是阴阳两面同时在，差别只在配比与时机。只讲吉不讲凶、只讲阳不讲阴的说法，都违背这一章。看盘如此，做人如此。",
        "The same chapter continues: all things carry yin and embrace yang, and harmony comes from their blending. Zhaowu treats this as the floor of any reading — every chart and every person holds both sides at once; only proportion and timing differ. Any account that speaks only of fortune and never of difficulty breaks with this chapter, in chart reading and in life."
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
          {tr(locale, "道生一：一生二，二生三，三生萬物", "道生一：一生二，二生三，三生万物", "The Dao Gives Birth to One: One, Two, Three, and the Ten Thousand Things")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale, "《道德經》第四十二章只有幾句話，卻是整個東方宇宙論的骨架：道生一，一生二，二生三，三生萬物。這一頁用昭梧的話把這條生成鏈講清楚，也講它和八字五行怎麼接上。", "《道德经》第四十二章只有几句话，却是整个东方宇宙论的骨架：道生一，一生二，二生三，三生万物。这一页用昭梧的话把这条生成链讲清楚，也讲它和八字五行怎么接上。", "Chapter 42 of the Daodejing is only a few lines, yet it is the skeleton of Eastern cosmology: the Dao gives birth to One, One to Two, Two to Three, Three to the ten thousand things. This page explains that chain of generation in Zhaowu's words, and how it connects to the Five Elements of BaZi.")}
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
      <KnowledgeReadingNav path="/knowledge/dao-gives-birth-to-one" />
      <ContentContinuation currentPath="/knowledge/dao-gives-birth-to-one" {...knowledgeContinuation("/knowledge/dao-gives-birth-to-one", locale)} />
    </main>
  );
}
