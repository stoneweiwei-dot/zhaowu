import { pageHead } from "@/lib/route-meta";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { QuizShareButton } from "@/components/quiz-share-button";
import { useI18n } from "@/lib/i18n";
import { SOUL_FLOWER_KEYS, SOUL_FLOWER_RESULTS, type SoulFlowerKey } from "@/lib/fun-tests/soul-flower";
import heroArt from "@/assets/soul-flower-hero.svg";

export const Route = createFileRoute("/quiz/soul-flower")({ head: pageHead, component: SoulFlowerQuiz });

const UI = {
  "zh-Hant": {
    kicker: "趣味測驗 · 十二花",
    title: "你的靈魂，會開成什麼花？",
    lead: "憑直覺按住畫面，記住停下來的字母；也可以直接點一朵花。讀一段花的往事，也讀一讀自己。免費測驗，不用出生資料。",
    hold: "按住我，憑直覺放開",
    holding: "放開就停在這一朵…",
    orPick: "或直接點一朵",
    guidance: "近期指引",
    task: "幸運任務",
    restart: "再測一次",
    formal: "免費排盤看你的本命花",
    formalNote: "想知道你的花對應哪種命格？昭梧免費排盤看你的本命花。",
    home: "返回首頁",
    alt: "十二朵花圍成一圈的測驗主圖",
  },
  "zh-Hans": {
    kicker: "趣味测验 · 十二花",
    title: "你的灵魂，会开成什么花？",
    lead: "凭直觉按住画面，记住停下来的字母；也可以直接点一朵花。读一段花的往事，也读一读自己。免费测验，不用出生资料。",
    hold: "按住我，凭直觉放开",
    holding: "放开就停在这一朵…",
    orPick: "或直接点一朵",
    guidance: "近期指引",
    task: "幸运任务",
    restart: "再测一次",
    formal: "免费排盘看你的本命花",
    formalNote: "想知道你的花对应哪种命格？昭梧免费排盘看你的本命花。",
    home: "返回首页",
    alt: "十二朵花围成一圈的测验主图",
  },
  en: {
    kicker: "FUN TEST · TWELVE FLOWERS",
    title: "What flower will your soul bloom into?",
    lead: "Press and hold, then release on instinct to stop on a letter — or simply tap a flower. Read a flower's story, and read yourself. Free, no birth details needed.",
    hold: "Press and hold, release on instinct",
    holding: "Release to stop on this one…",
    orPick: "Or tap a flower",
    guidance: "Guidance for now",
    task: "Lucky task",
    restart: "Take it again",
    formal: "Free chart — see your natal flower",
    formalNote: "Want to know which destiny pattern your flower matches? Cast a free Zhaowu chart.",
    home: "Back to home",
    alt: "Twelve flowers arranged in a circle",
  },
} as const;

function SoulFlowerQuiz() {
  const { locale } = useI18n();
  const copy = UI[locale];
  const results = SOUL_FLOWER_RESULTS[locale];
  const [spinning, setSpinning] = useState<SoulFlowerKey | null>(null);
  const [picked, setPicked] = useState<SoulFlowerKey | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  function startHold() {
    if (picked) return;
    let i = Math.floor(Math.random() * SOUL_FLOWER_KEYS.length);
    setSpinning(SOUL_FLOWER_KEYS[i]);
    timer.current = window.setInterval(() => {
      i = (i + 1) % SOUL_FLOWER_KEYS.length;
      setSpinning(SOUL_FLOWER_KEYS[i]);
    }, 90);
  }

  function endHold() {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    if (spinning) setPicked(spinning);
    setSpinning(null);
  }

  const shown = picked ?? spinning;
  const result = picked ? results[picked] : null;

  return (
    <main className="mx-auto max-w-3xl space-y-5 pb-16">
      <header className="seal-border overflow-hidden rounded-2xl bg-cream/95">
        <img src={heroArt} alt={copy.alt} className="w-full" width={1600} height={1000} />
        <div className="p-5 sm:p-8">
          <p className="text-xs tracking-[0.24em] text-cinnabar">ZHAOWU · {copy.kicker}</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{copy.title}</h1>
          <p className="mt-4 text-[15px] leading-7 text-ink-soft">{copy.lead}</p>
        </div>
      </header>

      {!result ? (
        <section className="seal-border rounded-2xl bg-cream/95 p-5 sm:p-8">
          <button
            type="button"
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            className="min-h-28 w-full touch-none select-none rounded-2xl bg-cinnabar px-5 py-6 text-cream"
          >
            <span className="block font-display text-5xl">{shown ?? "✿"}</span>
            <span className="mt-2 block text-sm">{spinning ? copy.holding : copy.hold}</span>
          </button>
          <p className="mt-6 text-center text-xs tracking-[0.2em] text-ink-mute">{copy.orPick}</p>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {SOUL_FLOWER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPicked(key)}
                className={`min-h-16 rounded-xl border px-3 py-3 text-center transition ${spinning === key ? "border-cinnabar bg-cream shadow-sm" : "border-line bg-paper hover:border-cinnabar/50"}`}
              >
                <b className="block text-cinnabar">{key}</b>
                <span className="mt-1 block text-sm text-ink">{results[key].name}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <article className="seal-border rounded-2xl bg-cream/95 p-5 sm:p-8">
            <p className="text-xs tracking-[0.24em] text-cinnabar">{picked} · {result.crystal}</p>
            <h2 className="mt-2 font-display text-3xl text-ink">{result.name}</h2>
            <p className="mt-4 text-[15px] leading-8 text-ink-soft">{result.story}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs tracking-[0.2em] text-ink-mute">{copy.guidance}</p>
                <p className="mt-2 text-sm leading-7 text-ink">{result.guidance}</p>
              </div>
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs tracking-[0.2em] text-ink-mute">{copy.task}</p>
                <p className="mt-2 text-sm leading-7 text-ink">{result.task}</p>
              </div>
            </div>
          </article>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setPicked(null)} className="min-h-12 rounded-full border border-line bg-cream px-5 py-3 text-sm text-ink">{copy.restart}</button>
            <Link to="/" className="grid min-h-12 place-items-center rounded-full bg-cinnabar px-5 py-3 text-sm text-cream">{copy.formal}</Link>
          </div>
          <p className="text-center text-xs leading-6 text-ink-mute">{copy.formalNote}</p>
          <QuizShareButton quizId="soul-flower" quizName={copy.title} resultLabel={`${picked} · ${result.name}`} description={result.story} />
        </section>
      )}

      <div className="text-center"><Link to="/" className="text-sm text-cinnabar">← {copy.home}</Link></div>
    </main>
  );
}
