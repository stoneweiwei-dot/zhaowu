import { KnowledgeReadingNav } from "@/components/content-reading-nav";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";
import { ContentContinuation } from "@/components/content-continuation";
import { knowledgeContinuation } from "@/lib/knowledge-sequence";
import { MingShiXuanLink } from "@/components/ming-shi-xuan-link";

export const Route = createFileRoute("/knowledge/benming-gua")({ head: pageHead, component: BenmingGuaArticle });

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

function BenmingGuaArticle() {
  const { locale } = useI18n();
  return (
    <main data-reading-prose className="mx-auto max-w-4xl space-y-5 pb-16">
      <article className="seal-border overflow-hidden rounded-2xl bg-paper">
        <header className="p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">{tr(locale,"昭梧專欄 · 命理深潛","昭梧专栏 · 命理深潜","ZHAOWU COLUMN · DEEP DIVE")}</p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">{tr(locale,"命理深潛：不談改運，只看你靈魂出廠設定的本命卦密碼","命理深潜：不谈改运，只看你灵魂出厂设置的本命卦密码","Destiny Deep Dive: No Fortune-Altering, Just Your Soul's Natal Gua Code")}</h1>
          <p className="mt-4 max-w-3xl text-[15px] leading-7 text-ink-soft">{tr(locale,"為什麼身處同樣的職場，有人總能輕輕巧巧帶著貴人上場，你卻總是默默咬牙、替所有人把爛攤子扛下？\n\n不是你的努力不夠，也不是運氣故意繞開了你。在東方玄學的視角裡，每個人自出生那一刻起，就內建了一套運作生命的預設底層邏輯——我們稱之為「本命卦」。","为什么身处同样的职场，有人总能轻轻巧巧带着贵人上场，你却总是默默咬牙、替所有人把烂摊子扛下？\n\n不是你的努力不够，也不是运气故意绕开了你。在东方玄学的视角里，每个人自出生那一刻起，就内建了一套运作生命的预设底层逻辑——我们称之为“本命卦”。","Why is it that in the same workplace, some always effortlessly bring mentors along, while you quietly grit your teeth and carry the mess for everyone?\n\nIt's not that you aren't working hard enough, nor did luck intentionally bypass you. From the perspective of Eastern metaphysics, from the very moment of birth, everyone has a built-in default underlying logic for operating life—we call it the \"Natal Gua\".")}</p>
        </header>
      </article>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <div className="space-y-4 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,"##### 怎麼找到你的本命卦？","##### 怎么找到你的本命卦？","##### How to Find Your Natal Gua?")}</p>
          <p>{tr(locale,"要解開這套密碼，我們需要回溯你的出生年份。在古老的易理換算中，會透過你的生辰年份，搭配性別來定出歸屬的先天八卦。簡單來說，男命與女命在計算時的推演軌跡不同（例如男命逆數、女命順排），最終會落入乾、坤、震、巽、坎、離、艮、兌這八種不同的生命頻率之中。這並非生硬的生肖或星座運勢，而是你靈魂本能的「發力方式」。","要解开这套密码，我们需要回溯你的出生年份。在古老的易理换算中，会透过你的生辰年份，搭配性别来定出归属的先天八卦。简单来说，男命与女命在计算时的推演轨迹不同（例如男命逆数、女命顺排），最终会落入乾、坤、震、巽、坎、离、艮、兑这八种不同的生命频率之中。这并非生硬的生肖或星座运势，而是你灵魂本能的“发力方式”。","To unlock this code, we need to trace back your birth year. In ancient I Ching calculations, your birth year and gender determine your corresponding Early Heaven Trigram. Simply put, male and female charts have different trajectories (e.g., males count backwards, females count forwards), eventually falling into one of eight distinct life frequencies: Qian, Kun, Zhen, Xun, Kan, Li, Gen, and Dui. This is neither rigid Chinese zodiac nor horoscope forecasts; it is your soul's instinctive \"mode of exertion\".")}</p>
          <p>{tr(locale,"##### 八卦性格：你的天賦優勢、盲點與此生功課","##### 八卦性格：你的天赋优势、盲点与此生功课","##### Trigram Personality: Your Innate Strengths, Blind Spots, and Life Lessons")}</p>
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"##### 怎麼找到你的本命卦？","##### 怎么找到你的本命卦？","##### How to Find Your Natal Gua?")}</h2>
        <div className="mt-4 space-y-4 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,"要解開這套密碼，我們需要回溯你的出生年份。在古老的易理換算中，會透過你的生辰年份，搭配性別來定出歸屬的先天八卦。簡單來說，男命與女命在計算時的推演軌跡不同（例如男命逆數、女命順排），最終會落入乾、坤、震、巽、坎、離、艮、兌這八種不同的生命頻率之中。這並非生硬的生肖或星座運勢，而是你靈魂本能的「發力方式」。","要解开这套密码，我们需要回溯你的出生年份。在古老的易理换算中，会透过你的生辰年份，搭配性别来定出归属的先天八卦。简单来说，男命与女命在计算时的推演轨迹不同（例如男命逆数、女命顺排），最终会落入乾、坤、震、巽、坎、离、艮、兑这八种不同的生命频率之中。这并非生硬的生肖或星座运势，而是你灵魂本能的“发力方式”。","To unlock this code, we need to trace back your birth year. In ancient I Ching calculations, your birth year and gender determine your corresponding Early Heaven Trigram. Simply put, male and female charts have different trajectories (e.g., males count backwards, females count forwards), eventually falling into one of eight distinct life frequencies: Qian, Kun, Zhen, Xun, Kan, Li, Gen, and Dui. This is neither rigid Chinese zodiac nor horoscope forecasts; it is your soul's instinctive \"mode of exertion\".")}</p>
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"##### 八卦性格：你的天賦優勢、盲點與此生功課","##### 八卦性格：你的天赋优势、盲点与此生功课","##### Trigram Personality: Your Innate Strengths, Blind Spots, and Life Lessons")}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"乾卦（天）：領袖之骨","乾卦（天）：领袖之骨","Qian (Heaven): The Leader's Backbone")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"天生帶有宏觀視野與決斷力，能在混亂中迅速理出秩序，責任感極強。","天生带有宏观视野与决断力，能在混乱中迅速理出秩序，责任感极强。","Born with macro vision and decisiveness, capable of quickly organizing chaos with an exceptionally strong sense of responsibility.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"過於剛強，習慣把所有壓力攬在自己肩上，難以向他人示弱。","过于刚强，习惯把所有压力揽在自己肩上，难以向他人示弱。","Too rigid, accustomed to shouldering all pressure on oneself, finding it difficult to show vulnerability to others.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「學會示弱不是退縮，而是給身邊的人成長的空間。」","“学会示弱不是退缩，而是给身边的人成长空间。”","\"Learning to show vulnerability is not retreating, but giving those around you room to grow.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"坤卦（地）：包容之母","坤卦（地）：包容之母","Kun (Earth): The Mother of Inclusion")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"承載力極強，心思細膩且具同理心，是團隊中最穩定的向心力。","承载力极强，心思细腻且具同理心，是团队中最稳定的向心力。","Extremely resilient, detail-oriented, and empathetic, serving as the most stable unifying force in a team.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"容易過度消耗自己去成全他人，經常在不知不覺中委屈了界線。","容易过度消耗自己去成全他人，经常在不知不觉中委屈了界线。","Prone to over-exhausting oneself to accommodate others, frequently compromising personal boundaries unconsciously.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「先照顧好自己的大地，才有餘力滋養萬物。」","“先照顾好自己的大地，才有余力滋养万物。”","\"Take care of your own earth first, before you have the energy to nourish all things.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"震卦（雷）：破局之聲","震卦（雷）：破局之声","Zhen (Thunder): The Sound of Breakthrough")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"行動力驚人，充滿開創性與爆發力，是危機中的第一個行動派。","行动力惊人，充满开创性与爆发力，是危机中的第一个行动派。","Incredible action-oriented drive, full of pioneering spirit and explosive power, being the first responder in crises.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"容易急躁，缺乏長遠的耐性，常因衝動而忽略細節。","容易急躁，缺乏长远的耐性，常因冲动而忽略细节。","Prone to impatience, lacking long-term endurance, often overlooking details due to impulsiveness.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「雷聲過後需要雨水滋潤，放慢腳步，看清方向再出發。」","“雷声过后需要雨水滋润，放慢脚步，看清方向再出发。”","\"After thunder comes the nourishing rain; slow down, see the direction clearly before setting off again.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"巽卦（風）：穿透之智","巽卦（风）：穿透之智","Xun (Wind): The Wisdom of Penetration")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"靈活多變，溝通協調能力極佳，總能看懂局勢並順勢而為。","灵活多变，沟通协调能力极佳，总能看懂局势并顺势而为。","Flexible and adaptable, with excellent communication and coordination skills, always able to read the situation and flow with it.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"心思多變，有時顯得缺乏定性，容易在選擇面前陷入內耗。","心思多变，有时显得缺乏定性，容易在选择面前陷入内耗。","Fickle-minded, sometimes lacking persistence, easily falling into internal friction when faced with choices.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「風可以吹拂四方，但心需要找到一處能夠停泊的根。」","“风可以吹拂四方，但心需要找到一处能够停泊的根。”","\"Wind can blow in all directions, but the heart needs to find a rooted anchor to dock.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"坎卦（水）：深沉之智","坎卦（水）：深沉之智","Kan (Water): The Wisdom of Depth")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"適應力極強，擁有極高的人性洞察力與危機處理能力。","适应力极强，拥有极高的人性洞察力与危机处理能力。","Extremely adaptable, possessing exceptionally high insight into human nature and crisis management skills.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"容易陷入過度防備的狀態，習慣封閉內心，顯得冷漠或多疑。","容易陷入过度防备的状态，习惯封闭内心，显得冷漠或多疑。","Prone to excessive defense, accustomed to closing off the inner self, appearing aloof or suspicious.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「允許自己信任，生命偶爾需要流動的光影。」","“允许自己信任，生命偶尔需要流动的光影。”","\"Allow yourself to trust; life occasionally needs flowing light and shadow.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"離卦（火）：明察之光","离卦（火）：明察之光","Li (Fire): The Light of Clarity")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"熱情、直覺敏銳，對美學與精神層面有高度追求，能點燃他人。","热情、直觉敏锐，对美学与精神层面有高度追求，能点燃他人。","Passionate, highly intuitive, with a high pursuit of aesthetics and spirituality, capable of igniting others.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"情緒起伏較大，容易三分鐘熱度，曲高和寡時易感寂寞。","情绪起伏较大，容易三分钟热度，曲高和寡时易感寂寞。","Large emotional fluctuations, prone to short-lived enthusiasm, feeling lonely when standing too high to be understood.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「真正的火光不需要向外燃燒證明自己，內斂的光芒同樣溫暖。」","“真正的火光不需要向外燃烧证明自己，内敛的光芒同样温暖。”","\"True firelight doesn't need to burn outward to prove itself; restrained radiance is equally warm.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"艮卦（山）：穩固之石","艮卦（山）：稳固之石","Gen (Mountain): The Solid Stone")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"內心極有原則與定見，誠實可靠，擅長長線的規劃與堅持。","内心极有原则与定见，诚实可靠，擅长长线的规划与坚持。","Deeply principled and resolute, honest and reliable, skilled in long-term planning and persistence.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"固執、抗拒改變，面對突發狀況時容易卡在自己的邏輯裡。","固执、抗拒改变，面对突发状况时容易卡在自己的逻辑里。","Stubborn, resistant to change, easily stuck in one's own logic when facing sudden situations.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「山不轉路轉，適度的鬆動是為了走更長遠的路。」","“山不转路转，适度的松动是为了走更长远的路。”","\"If the mountain won't turn, the road will; moderate loosening is for walking a longer path ahead.\"")}</p>
          </article>
          <article className="rounded-xl border border-line bg-cream p-5">
            <h3 className="font-display text-xl text-ink">{tr(locale,"兌卦（澤）：喜悅之源","兑卦（泽）：喜悦之源","Dui (Marsh): The Source of Joy")}</h3>
            <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"優勢","优势","Strength")}</strong>{tr(locale,"表達能力出色，擅長凝聚人氣，充滿感染力與生活情趣。","表达能力出色，擅长凝聚人气，充满感染力与生活情趣。","Excellent expression skills, skilled in gathering popularity, full of infectious charm and zest for life.")}</p>
            <p className="mt-1 text-sm leading-7 text-ink-soft"><strong className="text-ink">{tr(locale,"盲點","盲点","Blind spot")}</strong>{tr(locale,"容易在意他人評價，言語間偶有銳利之處，無意中傷人。","容易在意他人评价，语言间偶有锐利之处，无意中伤人。","Prone to caring about others' evaluations, occasionally sharp in speech, unintentionally hurting people.")}</p>
            <p className="mt-1 text-sm leading-7 text-cinnabar">{tr(locale,"「話語是流動的能量，先學會溫柔對待自己的內在聲音。」","“话语是流动的能量，先学会温柔对待自己的内在声音。”","\"Words are flowing energy; first learn to treat your inner voice with tenderness.\"")}</p>
          </article>
        </div>
      </section>

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <p className="text-xs tracking-[0.22em] text-cinnabar">{tr(locale,"深層模式 · 付費深批","深层模式 · 付费深批","DEEP PATTERN · PAID READING")}</p>
        <h2 className="mt-2 font-display text-2xl text-ink">{tr(locale,"#### 【付費牆後內容：深層模式與流年交織】","#### 【付费墙后内容：深层模式与流年交织】","#### [Behind Paywall: Deep Mode & Annual Interweaving]")}</h2>
        <div className="mt-4 space-y-4 text-[15px] leading-8 text-ink-soft">
          <p>{tr(locale,"知道了自己的本命卦，只是看見了你靈魂的「出廠設定」。然而，人生從不是一條直線，當我們把固定的本命卦，放進每年不斷流轉的「流年卦」之中，真正的深層劇本才正要上演。","知道了自己的本命卦，只是看见了你灵魂的“出厂设置”。然而，人生从不是一条直线，当我们把固定的本命卦，放进每年不断流转的“流年卦”之中，真正的深层剧本才正要上演。","Knowing your natal Gua is merely seeing your soul's \"factory settings\". However, life is never a straight line; when we place the fixed natal Gua into the constantly shifting annual Gua of each year, the true deep script is about to unfold.")}</p>
          <p>{tr(locale,"命理從不是為了給未來定罪，更無法保證你看了就能瞬間改運；它存在的意義，是當你深夜反覆質疑自己時，提供一面冷靜而溫柔的鏡子。\n\n如果你想更精準地找出自己的先天本命卦，並對照當下的流年走勢，建議您移步至站內的【八字排盤】工具進行初步檢視。若渴望進一步梳理自身結構與未來的決策盲點，歡迎體驗昭梧的【命・勢・選】付費深批服務，讓我們陪你把風雨走成風景。","命理从不是为了给未来定罪，更无法保证你看了就能瞬间改运；它存在的意义，是当你深夜反复质疑自己时，提供一面冷静而温柔的镜子。\n\n如果你想更精准地找出自己的先天本命卦，并对照当下的流年走势，建议您移步至站内的【八字排盘】工具进行初步检视。若渴望进一步梳理自身结构与未来的决策盲点，欢迎体验昭梧的【命・势・选】付费深批服务，让我们陪你把风雨走成风景。","Metaphysics is never meant to condemn the future, nor can it guarantee instant fortune alteration upon reading; its purpose is to provide a calm and gentle mirror when you repeatedly question yourself in the dead of night.\n\nIf you wish to more accurately find your innate natal Gua and compare it with current annual trends, you are welcome to use the [Bazi Charting] tool on our site for a preliminary review. If you desire to further sort out your personal structure and future decision-making blind spots, experience Zhaowu's [Destiny • Momentum • Choice] paid deep consultation service, and let us accompany you through the wind and rain into scenery.")}</p>
        </div>
        <MingShiXuanLink locale={locale} />
        <a href="/#birth-form" className="seal-border flex min-h-14 items-center justify-between rounded-2xl bg-paper px-5 py-4 text-sm text-ink">
          <span>{tr(locale,"先排自己的命盤","先排自己的命盘","Create your chart first")}</span>
          <span className="text-cinnabar">→</span>
        </a>
      </section>

      <Link to="/knowledge" className="seal-border flex min-h-14 items-center justify-between rounded-2xl bg-cream px-5 py-4 text-sm text-ink"><span>{tr(locale,"返回昭梧 · 命理知識","返回昭梧 · 命理知识","Back to Zhaowu Knowledge")}</span><span className="text-cinnabar">→</span></Link>
      <KnowledgeReadingNav path="/knowledge/benming-gua" />
      <ContentContinuation currentPath="/knowledge/benming-gua" {...knowledgeContinuation("/knowledge/benming-gua", locale)} />
    </main>
  );
}
