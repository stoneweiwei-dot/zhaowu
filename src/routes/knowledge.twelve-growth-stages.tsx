import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";

export const Route = createFileRoute("/knowledge/twelve-growth-stages")({
  head: pageHead,
  component: TwelveGrowthStagesArticle,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const STAGES = [
  { glyph: "長生", name: ["長生", "长生", "Chang Sheng · Birth"], seed: ["種子破土，嫩芽探出地面。", "种子破土，嫩芽探出地面。", "The seed breaks the soil and the sprout reaches up."], read: ["力量剛出生，弱但有方向：適合起步、學習與試探，不適合一開始就壓重注。", "力量刚出生，弱但有方向：适合起步、学习与试探，不适合一开始就压重注。", "Strength is newborn — weak but pointed. Good for starting, learning and testing; not for betting heavily at once."] },
  { glyph: "沐浴", name: ["沐浴", "沐浴", "Mu Yu · Bathing"], seed: ["嫩芽淋雨，洗去泥土，也最怕風折。", "嫩芽淋雨，洗去泥土，也最怕风折。", "The sprout is rained on, washed clean, and most easily snapped by wind."], read: ["初露頭角、容易被看見，也容易被環境左右：先站穩，再談表現。", "初露头角、容易被看见，也容易被环境左右：先站稳，再谈表现。", "Newly visible and easily swayed by the surroundings: find your footing before performing."] },
  { glyph: "冠帶", name: ["冠帶", "冠带", "Guan Dai · Capping"], seed: ["枝葉成形，像人成年加冠，開始有自己的樣子。", "枝叶成形，像人成年加冠，开始有自己的样子。", "Branches and leaves take shape, like a young adult receiving the cap."], read: ["本事開始成形，可以正式上場，但還在長，別把現階段當終點。", "本事开始成形，可以正式上场，但还在长，别把现阶段当终点。", "Skill is taking form and can go on stage, but it is still growing — do not mistake this stage for the finish."] },
  { glyph: "臨官", name: ["臨官", "临官", "Lin Guan · Office"], seed: ["樹幹粗壯，能獨自站立、承重。", "树干粗壮，能独自站立、承重。", "The trunk thickens; the tree stands and bears weight on its own."], read: ["力量能獨當一面：適合扛責任、定位置，把本事變成職位與收入。", "力量能独当一面：适合扛责任、定位置，把本事变成职位与收入。", "Strength can hold its own: take responsibility, claim a position, turn skill into role and income."] },
  { glyph: "帝旺", name: ["帝旺", "帝旺", "Di Wang · Peak"], seed: ["樹冠最盛，葉最密、蔭最廣，一年中最旺的一刻。", "树冠最盛，叶最密、荫最广，一年中最旺的一刻。", "The canopy is at its fullest — the peak moment of the cycle."], read: ["力量到頂：適合擴張與收割，但頂點之後就是轉折，旺時要留餘地。", "力量到顶：适合扩张与收割，但顶点之后就是转折，旺时要留余地。", "Strength at its peak: expand and harvest, but the turn comes right after the top — leave room while you are strong."] },
  { glyph: "衰", name: ["衰", "衰", "Shuai · Decline"], seed: ["葉色轉淡，生長放慢，開始把力氣收回來。", "叶色转淡，生长放慢，开始把力气收回来。", "Leaves pale, growth slows, energy begins to draw back."], read: ["不是失敗，是節奏換擋：守成、整理、把經驗變成方法，比硬衝有用。", "不是失败，是节奏换挡：守成、整理、把经验变成方法，比硬冲有用。", "Not failure but a gear change: consolidate, organise and turn experience into method instead of forcing ahead."] },
  { glyph: "病", name: ["病", "病", "Bing · Illness"], seed: ["枝葉帶病，樹身虛弱，需要休養。", "枝叶带病，树身虚弱，需要休养。", "Foliage sickens; the tree is weak and needs rest."], read: ["力量低谷：先照顧身體與基本盤，減少新承諾，低谷是修復期不是判決。", "力量低谷：先照顾身体与基本盘，减少新承诺，低谷是修复期不是判决。", "A low point of strength: tend to health and basics, take on fewer new commitments. A trough is for repair, not a verdict."] },
  { glyph: "死", name: ["死", "死", "Si · Death"], seed: ["葉落盡，枝幹枯立，這一輪的形體結束。", "叶落尽，枝干枯立，这一轮的形体结束。", "Leaves all fallen, bare branches standing — this round's form ends."], read: ["舊階段結束：放下不再生長的東西，結束本身是下一輪的前提。", "旧阶段结束：放下不再生长的东西，结束本身是下一轮的前提。", "An old phase ends: let go of what no longer grows. The ending itself is the precondition of the next round."] },
  { glyph: "墓", name: ["墓", "墓", "Mu · Tomb"], seed: ["落葉入土，養分被收進大地，像入庫封存。", "落叶入土，养分被收进大地，像入库封存。", "Fallen leaves return to the soil; nourishment is stored away like grain in a vault."], read: ["力量被收存：適合積累、沉澱、把資源與經驗存起來，暫時不外露。", "力量被收存：适合积累、沉淀、把资源与经验存起来，暂时不外露。", "Strength is put into storage: accumulate, settle, bank resources and experience without showing them yet."] },
  { glyph: "絕", name: ["絕", "绝", "Jue · Severance"], seed: ["地面上什麼都看不見，種子還沒成形，氣息最弱。", "地面上什么都看不见，种子还没成形，气息最弱。", "Nothing shows above ground; the seed is not yet formed, breath at its weakest."], read: ["最安靜的一格：不適合證明什麼，適合斷捨離與重新定向。", "最安静的一格：不适合证明什么，适合断舍离与重新定向。", "The quietest station: not for proving anything — for cutting away and re-aiming."] },
  { glyph: "胎", name: ["胎", "胎", "Tai · Conception"], seed: ["土裡一顆新種子成胎，開始孕育。", "土里一颗新种子成胎，开始孕育。", "Underground, a new seed is conceived and begins to gestate."], read: ["新方向在暗處成形：先保護它，別太早拿出來給人評價。", "新方向在暗处成形：先保护它，别太早拿出来给人评价。", "A new direction forms in the dark: protect it, and do not bring it out for judgement too early."] },
  { glyph: "養", name: ["養", "养", "Yang · Nourishing"], seed: ["種子吸足水分養分，蓄勢待發，只等破土。", "种子吸足水分养分，蓄势待发，只等破土。", "The seed drinks in water and nourishment, gathering force, waiting to break the soil."], read: ["積蓄完成的前夜：準備、補給、等時機，長生就在下一步。", "积蓄完成的前夜：准备、补给、等时机，长生就在下一步。", "The eve of readiness: prepare, replenish and wait for the moment — Birth is the very next step."] },
] as const;

function TwelveGrowthStagesArticle() {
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
          {tr(locale, "十二長生：一顆種子的一圈旅程", "十二长生：一颗种子的一圈旅程", "The Twelve Growth Stages: One Seed, One Full Circle")}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-ink-soft">
          {tr(locale,
            "十二長生講的是同一股力量在十二個位置上的旺衰：發芽、長大、鼎盛、落葉、入土、積蓄，再回到新芽。把五行想成一顆種子，十二地支就是它走過的一圈路——走到哪一格，力量就呈現哪一種狀態。這一頁用種子的旅程把十二格講清楚，也講清它的邊界。",
            "十二长生讲的是同一股力量在十二个位置上的旺衰：发芽、长大、鼎盛、落叶、入土、积蓄，再回到新芽。把五行想成一颗种子，十二地支就是它走过的一圈路——走到哪一格，力量就呈现哪一种状态。这一页用种子的旅程把十二格讲清楚，也讲清它的边界。",
            "The Twelve Growth Stages describe how one force waxes and wanes across twelve stations: sprouting, growing, peaking, shedding leaves, returning to the soil, storing up, and coming back as a new sprout. Picture an element as a seed and the twelve branches as the circle it travels — whichever station it stands in is the state its strength is in. This page walks the twelve stations as a seed's journey, and states where the idea stops."
          )}
        </p>
        <figure className="mt-5">
          <img src="/articles/twelve-growth-stages-seed-circle.svg" alt={tr(locale, "一顆種子沿金線走完十二個位置回到新芽的循環圖", "一颗种子沿金线走完十二个位置回到新芽的循环图", "A seed travelling a gold line through twelve stations back to a new sprout")} className="w-full rounded-xl border border-line" loading="lazy" />
          <figcaption className="mt-2 text-center text-xs text-ink-soft">
            {tr(locale, "種子一圈：發芽、鼎盛、落葉、積蓄，回到新芽。", "种子一圈：发芽、鼎盛、落叶、积蓄，回到新芽。", "One circle of the seed: sprout, peak, fallen leaves, stored force, new sprout.")}
          </figcaption>
        </figure>
      </header>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "十二格：種子走到哪，力量在哪", "十二格：种子走到哪，力量在哪", "The twelve stations: where the seed stands, strength stands")}
        </h2>
        <p className="mt-2 text-sm leading-7 text-ink-soft">
          {tr(locale,
            "順序固定：長生、沐浴、冠帶、臨官、帝旺、衰、病、死、墓、絕、胎、養，然後回到長生。沒有哪一格是「壞」的——落葉與入土，正是下一輪發芽的養分。",
            "顺序固定：长生、沐浴、冠带、临官、帝旺、衰、病、死、墓、绝、胎、养，然后回到长生。没有哪一格是“坏”的——落叶与入土，正是下一轮发芽的养分。",
            "The order is fixed: Birth, Bathing, Capping, Office, Peak, Decline, Illness, Death, Tomb, Severance, Conception, Nourishing — then back to Birth. No station is “bad”: fallen leaves and burial in soil are exactly the nourishment of the next sprouting."
          )}
        </p>
        <div className="mt-5 space-y-3">
          {STAGES.map((item, index) => (
            <article key={item.glyph} className="rounded-xl border border-line bg-paper p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-cream font-display text-base text-ink">
                  {item.glyph}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl text-ink">
                    {index + 1} · {tr(locale, item.name[0], item.name[1], item.name[2])}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{tr(locale, item.seed[0], item.seed[1], item.seed[2])}</p>
                  <p className="mt-2 text-sm leading-6 text-ink">{tr(locale, item.read[0], item.read[1], item.read[2])}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "怎麼用：先看你的日主在哪一格", "怎么用：先看你的日主在哪一格", "How to use it: find which station your day master stands in")}
        </h2>
        <div className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,
            "八字裡最常用十二長生的地方，是看日主（出生日的天干，代表你自己）落在出生月支的哪一格：落在臨官、帝旺，自身力量偏旺，做事容易有主導權；落在衰、病、死、絕，自身偏弱，更適合借力、合作與蓄勢；落在墓，力量被收存，常見「有本事但不外露」；落在長生、冠帶、養，則是正在生長或蓄勢待發。同一格換到大運、流年的地支上，就變成那段時間的節奏提示。",
            "八字里最常用十二长生的地方，是看日主（出生日的天干，代表你自己）落在出生月支的哪一格：落在临官、帝旺，自身力量偏旺，做事容易有主导权；落在衰、病、死、绝，自身偏弱，更适合借力、合作与蓄势；落在墓，力量被收存，常见“有本事但不外露”；落在长生、冠带、养，则是正在生长或蓄势待发。同一格换到大运、流年的地支上，就变成那段时间的节奏提示。",
            "In BaZi the most common use is to see which station the day master — the stem of your birth day, standing for you — occupies in the branch of your birth month. Office or Peak means your own strength runs strong and you tend to hold the initiative; Decline, Illness, Death or Severance means it runs weaker, favouring leverage, partnership and gathering force; Tomb stores strength away, the classic “capable but not showing it”; Birth, Capping or Nourishing means still growing or about to break ground. The same station read against a luck cycle or a given year becomes a rhythm hint for that period."
          )}</p>
        </div>
        <a href="/#birth-form" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-cinnabar/25 bg-paper px-4 py-2 text-sm text-cinnabar">
          {tr(locale, "免費排盤，看你的日主在哪一格", "免费排盘，看你的日主在哪一格", "Free chart: see your day master's station")} →
        </a>
      </section>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">
          {tr(locale, "邊界：旺衰是節奏，不是判決", "边界：旺衰是节奏，不是判决", "The boundary: waxing and waning is rhythm, not verdict")}
        </h2>
        <div className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,
            "先說清楚：十二長生是看力量狀態的一把尺，不是吉凶判決。落在「死」「絕」不等於倒霉，落在「帝旺」也不等於萬事順利——還要連同月令、格局、用神與大運一起判斷；弱而有扶、旺而有制，都可以是好命局。陰干與陽干的順逆排法各家有別，昭梧正式判讀以命書內的標示為準。",
            "先说清楚：十二长生是看力量状态的一把尺，不是吉凶判决。落在“死”“绝”不等于倒霉，落在“帝旺”也不等于万事顺利——还要连同月令、格局、用神与大运一起判断；弱而有扶、旺而有制，都可以是好命局。阴干与阳干的顺逆排法各家有别，昭梧正式判读以命书内的标示为准。",
            "To be clear: the Twelve Growth Stages are a ruler for the state of a force, not a verdict of fortune. Standing in Death or Severance is not bad luck, and Peak is not a guarantee — the month command, chart structure, useful element and luck cycles all enter the judgement. Weak but supported, or strong but governed, can both be fine charts. Schools differ on the direction for yin stems; Zhaowu's formal reading follows the marking inside your report."
          )}</p>
          <p>{tr(locale,
            "這一頁適合當節奏地圖：知道自己現在站在哪一格，就知道該衝、該守、該藏還是該等。種子不會因為冬天就停止是種子——每一格，都是下一格的準備。",
            "这一页适合当节奏地图：知道自己现在站在哪一格，就知道该冲、该守、该藏还是该等。种子不会因为冬天就停止是种子——每一格，都是下一格的准备。",
            "Use this page as a rhythm map: knowing your station tells you whether to push, hold, store or wait. A seed does not stop being a seed in winter — every station is preparation for the next."
          )}</p>
        </div>
      </section>

      <footer className="flex justify-between gap-3">
        <Link to="/knowledge" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink">
          {tr(locale, "← 返回知識庫", "← 返回知识库", "← Back to Knowledge")}
        </Link>
        <a href="/#birth-form" className="inline-flex min-h-11 items-center rounded-full bg-pine px-4 py-2 text-sm text-white">
          {tr(locale, "開始分析", "开始分析", "Start an analysis")}
        </a>
      </footer>
      <KnowledgeReadingNav path="/knowledge/twelve-growth-stages" />
      <ContentContinuation currentPath="/knowledge/twelve-growth-stages" {...knowledgeContinuation("/knowledge/twelve-growth-stages", locale)} />
    </main>
  );
}
