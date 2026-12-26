import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/hungry-ghost-realm")({
  head: pageHead,
  component: Article,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const SECTIONS = [
  {
    "h": [
      "餓鬼怎麼「生孩子」",
      "饿鬼怎么“生孩子”",
      "How hungry ghosts are born"
    ],
    "p": [
      [
        "經典裡餓鬼有胎生也有化生：有的如人畜般懷胎生產，有的忽然化現。那些朝生暮食的故事，重點不在生物學，而在因果的形狀——貪吝的習氣長成什麼樣，果報就長成什麼樣：永遠在生、永遠在吃、永遠吃不飽。",
        "经典里饿鬼有胎生也有化生：有的如人畜般怀胎生产，有的忽然化现。那些朝生暮食的故事，重点不在生物学，而在因果的形状——贪吝的习气长成什么样，果报就长成什么样：永远在生、永远在吃、永远吃不饱。",
        "Texts describe both womb-birth and spontaneous manifestation for hungry ghosts. The stories of bearing and devouring are not biology but the shape of cause and effect: the habit of grasping grows into a result that looks exactly like it — forever producing, forever consuming, never full."
      ]
    ]
  },
  {
    "h": [
      "鬼子母：從吃人子到護法",
      "鬼子母：从吃人子到护法",
      "Hariti: from devouring children to protecting them"
    ],
    "p": [
      [
        "鬼子母原是專吃人家孩子的鬼母，佛陀藏起她最小的孩子，她才第一次嘗到「失去」的滋味，從此改為護持孩童的護法。昭梧看這段的關鍵：勸化不是講道理，是讓她親身經歷自己造成的痛。命理勸人也一樣，道理人人會講，痛過才會改。",
        "鬼子母原是专吃人家孩子的鬼母，佛陀藏起她最小的孩子，她才第一次尝到“失去”的滋味，从此改为护持孩童的护法。昭梧看这段的关键：劝化不是讲道理，是让她亲身经历自己造成的痛。命理劝人也一样，道理人人会讲，痛过才会改。",
        "Hariti once devoured other people's children, until the Buddha hid her youngest and she tasted loss herself; she became a protector of children. Zhaowu's reading: transformation came not from argument but from experiencing the pain she caused. Advice works the same way — everyone can recite reasons; people change after it hurts."
      ]
    ]
  },
  {
    "h": [
      "邊界：餓鬼道照的是貪，不是嚇人",
      "边界：饿鬼道照的是贪，不是吓人",
      "The boundary: the realm mirrors greed, it is not a scare story"
    ],
    "p": [
      [
        "昭梧不拿六道嚇人，也不把經典故事當新聞報。餓鬼道的用處，是給「永遠不夠」這種心態一面鏡子：收入漲了還焦慮、擁有了還空虛，就是餓鬼相在人間的樣子。看懂它，是為了在還能選擇的時候鬆手。",
        "昭梧不拿六道吓人，也不把经典故事当新闻报。饿鬼道的用处，是给“永远不够”这种心态一面镜子：收入涨了还焦虑、拥有了还空虚，就是饿鬼相在人间的样子。看懂它，是为了在还能选择的时候松手。",
        "Zhaowu does not use the six realms to frighten, nor treat scripture as news. The hungry ghost realm is a mirror for the mind that never has enough: income rises and anxiety stays, possessions grow and emptiness stays. Seeing it clearly is for loosening your grip while you still can choose."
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
          {tr(locale, "餓鬼道：生一個，吃一個——佛教宇宙裡的飢餓", "饿鬼道：生一个，吃一个——佛教宇宙里的饥饿", "The Hungry Ghost Realm: Hunger in the Buddhist Cosmos")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale, "佛教六道裡，餓鬼道是最難看的一道：《餓鬼事經》裡有朝生五子、暮生五子的餓鬼母親，《雜寶藏經》裡有鬼子母。這一頁用昭梧的話講清餓鬼道的胎生與化生，也講它照見的是人心的哪一面。", "佛教六道里，饿鬼道是最难看的一道：《饿鬼事经》里有朝生五子、暮生五子的饿鬼母亲，《杂宝藏经》里有鬼子母。这一页用昭梧的话讲清饿鬼道的胎生与化生，也讲它照见的是人心的哪一面。", "Among the six realms, the hungry ghosts are the hardest to look at: the Petavatthu tells of a mother bearing five children by morning and five by evening, and other texts tell of Hariti, mother of demons. This page explains birth in that realm in Zhaowu's words, and which part of the human heart it mirrors.")}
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
      <KnowledgeReadingNav path="/knowledge/hungry-ghost-realm" />
      <ContentContinuation currentPath="/knowledge/hungry-ghost-realm" {...knowledgeContinuation("/knowledge/hungry-ghost-realm", locale)} />
    </main>
  );
}
