import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/five-elements-talent")({
  head: pageHead,
  component: FiveElementsTalentArticle,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const TALENTS = [
  {
    key: "wood",
    glyph: "木",
    stems: ["甲 乙 · 寅 卯", "甲 乙 · 寅 卯", "Jia Yi · Yin Mao"],
    type: ["成長型", "成长型", "Growth type"],
    gift: [
      "天賦在「長」：學新東西快、喜歡把懂的東西講給別人聽，也擅長把想法排成一步步往前推的計劃。",
      "天赋在“长”：学新东西快、喜欢把懂的东西讲给别人听，也擅长把想法排成一步步往前推的计划。",
      "The gift is growing: learning new things quickly, teaching what you know, and turning an idea into a step-by-step plan that keeps moving.",
    ],
    scene: [
      "適合場景：教育、設計、文創、身心照顧，凡是需要持續生長與疏通的工作。",
      "适合场景：教育、设计、文创、身心照顾，凡是需要持续生长与疏通的工作。",
      "Where it fits: education, design, creative work and care — anything that needs steady growth and opening up.",
    ],
    className: "border-wood/30 bg-wood/5",
  },
  {
    key: "fire",
    glyph: "火",
    stems: ["丙 丁 · 巳 午", "丙 丁 · 巳 午", "Bing Ding · Si Wu"],
    type: ["表達型", "表达型", "Expression type"],
    gift: [
      "天賦在「亮」：一開口就能把氣氛帶起來，啟動快、回應快，天生適合站在人前把事情說清楚、點燃別人。",
      "天赋在“亮”：一开口就能把气氛带起来，启动快、回应快，天生适合站在人前把事情说清楚、点燃别人。",
      "The gift is shining: the moment you speak, the room warms up. Fast to start and quick to respond, you are built to stand in front of people and light things up.",
    ],
    scene: [
      "適合場景：業務、主持、行銷、自媒體，凡是需要表達與啟動的工作。",
      "适合场景：业务、主持、营销、自媒体，凡是需要表达与启动的工作。",
      "Where it fits: sales, hosting, marketing and media — anything that runs on expression and ignition.",
    ],
    className: "border-fire/30 bg-fire/5",
  },
  {
    key: "earth",
    glyph: "土",
    stems: ["戊 己 · 辰 戌 丑 未", "戊 己 · 辰 戌 丑 未", "Wu Ji · Chen Xu Chou Wei"],
    type: ["守護型", "守护型", "Guardian type"],
    gift: [
      "天賦在「穩」：答應的事會做到，擅長承載、整理與持續，別人慌的時候，你是那個把局面守住的人。",
      "天赋在“稳”：答应的事会做到，擅长承载、整理与持续，别人慌的时候，你是那个把局面守住的人。",
      "The gift is steadiness: what you promise gets done. You carry, organise and persist — when others panic, you are the one holding the ground.",
    ],
    scene: [
      "適合場景：管理、行政、不動產、餐飲，凡是需要承載與長期守護的工作。",
      "适合场景：管理、行政、不动产、餐饮，凡是需要承载与长期守护的工作。",
      "Where it fits: management, administration, property and food — anything that needs carrying and long-term guarding.",
    ],
    className: "border-earth/30 bg-earth/5",
  },
  {
    key: "metal",
    glyph: "金",
    stems: ["庚 辛 · 申 酉", "庚 辛 · 申 酉", "Geng Xin · Shen You"],
    type: ["判斷型", "判断型", "Judgement type"],
    gift: [
      "天賦在「斷」：做決定快、有原則，擅長取捨與劃界線，能把混亂的局面收束成清楚的標準。",
      "天赋在“断”：做决定快、有原则，擅长取舍与划界线，能把混乱的局面收束成清楚的标准。",
      "The gift is decisiveness: quick calls, clear principles. You cut, choose and draw boundaries, turning a messy situation into a clean standard.",
    ],
    scene: [
      "適合場景：財務、法律、工程、品管，凡是需要判斷與界線的工作。",
      "适合场景：财务、法律、工程、品管，凡是需要判断与界线的工作。",
      "Where it fits: finance, law, engineering and quality control — anything that runs on judgement and boundaries.",
    ],
    className: "border-metal/30 bg-metal/5",
  },
  {
    key: "water",
    glyph: "水",
    stems: ["壬 癸 · 亥 子", "壬 癸 · 亥 子", "Ren Gui · Hai Zi"],
    type: ["智慧型", "智慧型", "Wisdom type"],
    gift: [
      "天賦在「通」：點子多、看得懂人心，擅長觀察、儲備與應變，局勢變的時候你最先找到新的路。",
      "天赋在“通”：点子多、看得懂人心，擅长观察、储备与应变，局势变的时候你最先找到新的路。",
      "The gift is flow: full of ideas and able to read people, you observe, reserve and adapt — when the situation shifts, you find the new path first.",
    ],
    scene: [
      "適合場景：企劃、貿易、研究、諮詢，凡是需要智慧與應變的工作。",
      "适合场景：企划、贸易、研究、咨询，凡是需要智慧与应变的工作。",
      "Where it fits: planning, trade, research and consulting — anything that runs on insight and adaptation.",
    ],
    className: "border-water/30 bg-water/5",
  },
] as const;

function FiveElementsTalentArticle() {
  const { locale } = useI18n();

  return (
    <main data-reading-prose className="mx-auto max-w-3xl space-y-5 pb-16">
      <header className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <Link to="/knowledge" className="inline-flex min-h-6 items-center py-0.5 text-sm text-cinnabar">
          {tr(locale, "← 返回昭梧 · 知識庫", "← 返回昭梧 · 知识库", "← Back to Zhaowu Knowledge")}
        </Link>
        <p className="mt-5 text-xs tracking-[0.24em] text-cinnabar">
          {tr(locale, "昭梧 · 命理知識", "昭梧 · 命理知识", "ZHAOWU · BAZI KNOWLEDGE")}
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">
          {tr(locale, "八字裡最多的五行，看你的天賦落在哪一型", "八字里最多的五行，看你的天赋落在哪一型", "The Most Frequent Element in Your BaZi: Where Your Talent Sits")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale,
            "八字是出生年月日時四柱、八個字，每個字都有自己的五行。把八個字逐一歸行、數一數個數，民間常見一種簡單說法：出現最多的那一行，往往就是一個人最順手的天賦所在。這一頁用昭梧的話把五型講清楚，也把它的邊界講清楚。",
            "八字是出生年月日時四柱、八个字，每个字都有自己的五行。把八个字逐一归行、数一数个数，民间常见一种简单说法：出现最多的那一行，往往就是一个人最顺手的天赋所在。这一页用昭梧的话把五型讲清楚，也把它的边界讲清楚。",
            "A BaZi chart is four pillars — year, month, day and hour — eight characters in all, and each character belongs to one of the Five Elements. Count how often each element appears, and a common folk reading says the most frequent one is often where a person's most natural talent sits. This page explains the five types in Zhaowu's own words, and where the idea stops."
          )}
        </p>
      </header>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "怎麼數：先把八個字歸行", "怎么数：先把八个字归行", "How to count: sort the eight characters first")}
        </h2>
        <p className="mt-2 text-sm leading-7 text-ink-soft">
          {tr(locale,
            "天干與地支各有五行歸屬，照下面對照逐字歸行，再數每一行有幾個。最多的一行，就是這一頁說的天賦型。",
            "天干与地支各有五行归属，照下面对照逐字归行，再数每一行有几个。最多的一行，就是这一页说的天赋型。",
            "Every stem and branch belongs to an element. Sort each of the eight characters using the reference below, then count. The most frequent element is the talent type this page describes."
          )}
        </p>
        <div className="mt-5 space-y-3">
          {TALENTS.map((item) => (
            <article key={item.key} className={`rounded-xl border p-4 ${item.className}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-paper font-display text-2xl text-ink">
                  {item.glyph}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl text-ink">
                    {item.glyph} · {tr(locale, item.type[0], item.type[1], item.type[2])}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">
                    {tr(locale, "歸行", "归行", "Characters")}：{tr(locale, item.stems[0], item.stems[1], item.stems[2])}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-ink">
                    {tr(locale, item.gift[0], item.gift[1], item.gift[2])}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">
                    {tr(locale, item.scene[0], item.scene[1], item.scene[2])}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "兩個一樣多，與某一行是 0", "两个一样多，与某一行是 0", "A tie for first, and an element at zero")}
        </h2>
        <div className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,
            "兩行並列最多，不用硬分高下——那是雙天賦，兩種順手可以搭著用。例如土水並列的人，既守得住局面，又看得懂人心；火木並列的人，學得快也講得亮。",
            "两行并列最多，不用硬分高下——那是双天赋，两种顺手可以搭着用。例如土水并列的人，既守得住局面，又看得懂人心；火木并列的人，学得快也讲得亮。",
            "If two elements tie for most frequent, there is no need to force a winner — that is a double talent, and the two strengths work as a pair. Earth with Water holds the ground and reads people; Fire with Wood learns fast and speaks brightly."
          )}</p>
          <p>{tr(locale,
            "某一行是 0，也不等於沒有那方面的能力。照這個說法，它只是後天要多練的那一課：命裡少火的人，表達與曝光要靠刻意練習補上；少金的人，取捨與界線要自己建立。缺，不是有病，是提醒你哪裡值得下功夫。",
            "某一行是 0，也不等于没有那方面的能力。照这个说法，它只是后天要多练的那一课：命里少火的人，表达与曝光要靠刻意练习补上；少金的人，取舍与界线要自己建立。缺，不是有病，是提醒你哪里值得下功夫。",
            "An element at zero does not mean the ability is missing. In this reading it is simply the lesson to practise deliberately: little Fire means expression and visibility are built by training; little Metal means choices and boundaries are built by hand. Absence is not an illness — it points to where effort pays."
          )}</p>
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "邊界：天賦是起點，不是定論", "边界：天赋是起点，不是定论", "The boundary: talent is a starting point, not a verdict")}
        </h2>
        <div className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,
            "先說清楚：數個數看天賦，是流傳很廣的常見說法，不是昭梧的正式判讀。字數多不等於那一行真的強，字數少也不等於弱——地支裡藏的天干、出生月份的月令、季節冷暖，都會改變每一行的實際力量。",
            "先说清楚：数个数看天赋，是流传很广的常见说法，不是昭梧的正式判读。字数多不等于那一行真的强，字数少也不等于弱——地支里藏的天干、出生月份的月令、季节冷暖，都会改变每一行的实际力量。",
            "To be clear: counting elements to find talent is a widely shared folk reading, not Zhaowu's formal judgement. More characters do not make an element truly strong, and fewer do not make it weak — the hidden stems inside the branches, the month command of the birth month, and the season's climate all change each element's real strength."
          )}</p>
          <p>{tr(locale,
            "正式看盤時，天賦落在哪裡要連同日主強弱、月令、格局與大運一起判斷；同一個「土最多」，在不同命局裡可以是守護的本事，也可以是承載過重的提醒。這一頁適合當自我觀察的起點，不適合當職業或人生決定的唯一依據。",
            "正式看盘时，天赋落在哪里要连同日主强弱、月令、格局与大运一起判断；同一个“土最多”，在不同命局里可以是守护的本事，也可以是承载过重的提醒。这一页适合当自我观察的起点，不适合当职业或人生决定的唯一依据。",
            "In a formal reading, where talent sits is judged together with the day master's strength, the month command, the chart structure and the luck cycles. The same “Earth most frequent” can be a guardian's gift in one chart and a warning about over-carrying in another. Use this page as a starting point for self-observation, not as the sole basis for career or life decisions."
          )}</p>
        </div>
        <a href="/#birth-form" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-cinnabar/25 bg-paper px-4 py-2 text-sm text-cinnabar">
          {tr(locale, "查看命盤", "查看命盘", "Open chart")} →
        </a>
      </section>

      <footer className="flex justify-between gap-3">
        <Link to="/knowledge" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink">
          {tr(locale, "← 返回知識庫", "← 返回知识库", "← Back to Knowledge")}
        </Link>
        <a href="/#birth-form" className="inline-flex min-h-11 items-center rounded-full bg-pine px-4 py-2 text-sm text-white">
          {tr(locale, "開始分析", "开始分析", "Start an analysis")}
        </a>
      </footer>
      <KnowledgeReadingNav path="/knowledge/five-elements-talent" />
      <ContentContinuation currentPath="/knowledge/five-elements-talent" {...knowledgeContinuation("/knowledge/five-elements-talent", locale)} />
    </main>
  );
}
