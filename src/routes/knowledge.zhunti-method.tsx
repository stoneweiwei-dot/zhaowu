import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/zhunti-method")({
  head: pageHead,
  component: Article,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const SECTIONS = [
  {
    "h": [
      "為什麼說「一咒總攝」",
      "为什么说“一咒总摄”",
      "Why one mantra is said to contain all"
    ],
    "p": [
      [
        "書中的主張是：準提咒一咒總攝二十五部，身、語、意同時用上，所以不必在許多法門之間切換。昭梧的看法是，這句話的價值不在咒的數量，而在「專一」——把散掉的心收回一處，本身就是修行的骨架。命理看盤也一樣：方法再多，心不專一，判讀就散。",
        "书中的主张是：准提咒一咒总摄二十五部，身、语、意同时用上，所以不必在许多法门之间切换。昭梧的看法是，这句话的价值不在咒的数量，而在“专一”——把散掉的心收回一处，本身就是修行的骨架。命理看盘也一样：方法再多，心不专一，判读就散。",
        "The book claims the Zhunti mantra gathers all twenty-five divisions, engaging body, speech and mind at once, so there is no need to switch between many methods. In Zhaowu's view, the point is not the mantra's count but single-pointedness — gathering a scattered mind into one place is itself the skeleton of practice. Chart reading is the same: many methods with an unfocused mind produce scattered judgements."
      ]
    ]
  },
  {
    "h": [
      "九品成就與日課的形狀",
      "九品成就与日课的形状",
      "Nine grades and the shape of daily practice"
    ],
    "p": [
      [
        "書中把成就分九品，從最下品到「只於此生得證無上菩提」的上品，並給出一條固定的日課次第。昭梧提醒：九品是古人給「程度」畫的刻度，不是拿來跟人比較的排行榜；日課的重點是次第固定、每天能做完，而不是一次做很多。",
        "书中把成就分九品，从最下品到“只于此生得证无上菩提”的上品，并给出一条固定的日课次第。昭梧提醒：九品是古人给“程度”画的刻度，不是拿来跟人比较的排行榜；日课的重点是次第固定、每天能做完，而不是一次做很多。",
        "Attainment is graded in nine levels, from the lowest to the highest said to realise awakening in this life, with a fixed daily sequence. Zhaowu's reminder: the nine grades are an old scale for depth, not a leaderboard; the daily practice matters because its order is fixed and finishable every day, not because it is large."
      ]
    ]
  },
  {
    "h": [
      "邊界：不疑、不取、不說",
      "边界：不疑、不取、不说",
      "The boundary: no doubt, no grasping, no display"
    ],
    "p": [
      [
        "作者自己的態度是三句話：莫生疑惑之心，勿起取舍之念，不得宣說咒中所現境界。昭梧把這三句當作所有修法與術數的共同邊界——不拿體驗炫耀，不拿境界做生意。準提法的具體修持須依具格上師與灌頂，切勿自行照書練習；這一頁是知識整理，不是修法指導。",
        "作者自己的态度是三句话：莫生疑惑之心，勿起取舍之念，不得宣说咒中所现境界。昭梧把这三句当作所有修法与术数的共同边界——不拿体验炫耀，不拿境界做生意。准提法的具体修持须依具格上师与灌顶，切勿自行照书练习；这一页是知识整理，不是修法指导。",
        "The author's own stance is three lines: raise no doubt, grasp at nothing, and do not proclaim the states that appear. Zhaowu takes these as a shared boundary for practice and the divination arts alike — experiences are not for display, and states are not for sale. Actual Zhunti practice requires a qualified teacher and empowerment; do not practise from a book. This page is knowledge, not instruction."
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
          {tr(locale, "準提法：一面鏡子，一個咒，九品成就", "准提法：一面镜子，一个咒，九品成就", "The Zhunti Method: One Mirror, One Mantra, Nine Grades")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale, "遼代沙門道寂的《顯密圓通成佛心要集》提出一條被稱為「只於此生」的修行路：道具只有一面鏡子，核心只有一個準提咒，成就分九品。這一頁用昭梧的話講清它的結構，也講清邊界——修法須依具格上師與灌頂，這裡只談道理，不教方法。", "辽代沙门道寂的《显密圆通成佛心要集》提出一条被称为“只于此生”的修行路：道具只有一面镜子，核心只有一个准提咒，成就分九品。这一页用昭梧的话讲清它的结构，也讲清边界——修法须依具格上师与灌顶，这里只谈道理，不教方法。", "The Liao-dynasty monk Daoji's Essentials of Esoteric and Exoteric Perfection describes a path said to bear fruit within one lifetime: one mirror as the only implement, one Zhunti mantra at its core, and nine grades of attainment. This page explains its structure in Zhaowu's words, and its boundary — practice requires a qualified teacher and empowerment; here we discuss the idea, not the method.")}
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
      <KnowledgeReadingNav path="/knowledge/zhunti-method" />
      <ContentContinuation currentPath="/knowledge/zhunti-method" {...knowledgeContinuation("/knowledge/zhunti-method", locale)} />
    </main>
  );
}
