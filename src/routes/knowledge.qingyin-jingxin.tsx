import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { QINGYIN_AUDIO_BASE64 } from "@/lib/qingyin-audio";
import { MINGYUE_DIZANG_ART } from "@/lib/mingyue-dizang-art";
import { FANQU_WODAO_ART } from "@/lib/fanqu-wodao-art";
import { pageHead } from "@/lib/route-meta";
import { useI18n, type Locale } from "@/lib/i18n";

export const Route = createFileRoute("/knowledge/qingyin-jingxin")({
  head: pageHead,
  component: QingyinJingxin,
});

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const MANTRAS = [
  {
    slug: "jingxin",
    name: "淨心神咒",
    nameHans: "净心神咒",
    nameEn: "Heart-Purifying Mantra",
    scene: "心緒不寧",
    sceneHans: "心绪不宁",
    sceneEn: "When the mind will not settle",
    text: "太上臺星，應變無停。驅邪縛魅，保命護身。智慧明淨，心神安寧。三魂永久，魄無喪傾。急急如律令。",
  },
  {
    slug: "jingkou",
    name: "淨口神咒",
    nameHans: "净口神咒",
    nameEn: "Mouth-Purifying Mantra",
    scene: "口舌是非",
    sceneHans: "口舌是非",
    sceneEn: "When words have stirred trouble",
    text: "丹朱口神，吐穢除氛。舌神正倫，通命養神。羅千齒神，卻邪衛真。喉神虎賁，氣神引津。心神丹元，令我通真。思神煉液，道炁常存。急急如律令。",
  },
  {
    slug: "jingshen",
    name: "淨身神咒",
    nameHans: "净身神咒",
    nameEn: "Body-Purifying Mantra",
    scene: "身心疲憊受驚",
    sceneHans: "身心疲惫受惊",
    sceneEn: "When body and spirit feel worn or startled",
    text: "靈寶天尊，安慰身形。弟子魂魄，五臟玄冥。青龍白虎，隊仗紛紜。朱雀玄武，侍衛我真。急急如律令。",
  },
  {
    slug: "antudi",
    name: "安土地神咒",
    nameHans: "安土地神咒",
    nameEn: "Earth-Settling Mantra",
    scene: "搬家・陌生環境",
    sceneHans: "搬家・陌生环境",
    sceneEn: "Moving house, or an unfamiliar place",
    text: "元始安鎮，普告萬靈。嶽瀆真官，土地祇靈。左社右稷，不得妄驚。回向正道，內外澄清。各安方位，備守壇庭。太上有命，搜捕邪精。護法神王，保衛誦經。皈依大道，元亨利貞。急急如律令。",
  },
  {
    slug: "jingtiandi",
    name: "淨天地神咒",
    nameHans: "净天地神咒",
    nameEn: "Heaven-and-Earth Purifying Mantra",
    scene: "居家淨化",
    sceneHans: "居家净化",
    sceneEn: "Clearing the air at home",
    text: "天地自然，穢氣分散。洞中玄虛，晃朗太元。八方威神，使我自然。靈寶符命，普告九天。乾羅答那，洞罡太玄。斬妖縛邪，殺鬼萬千。中山神咒，元始玉文。持誦一遍，卻病延年。按行五嶽，八海知聞。魔王束首，侍衛我軒。凶穢消散，道炁常存。急急如律令。",
  },
  {
    slug: "zhuxiang",
    name: "祝香神咒",
    nameHans: "祝香神咒",
    nameEn: "Incense-Offering Mantra",
    scene: "上香祈福",
    sceneHans: "上香祈福",
    sceneEn: "Offering incense and a prayer",
    text: "道由心學，心假香傳。香爇玉爐，心存帝前。真靈下盼，仙旆臨軒。令臣關告，徑達九天。急急如律令。",
  },
  {
    slug: "jinguang",
    name: "金光神咒",
    nameHans: "金光神咒",
    nameEn: "Golden Light Mantra",
    scene: "情緒消耗・求護持",
    sceneHans: "情绪消耗・求护持",
    sceneEn: "When drained, asking for protection",
    text: "天地玄宗，萬炁本根。廣修億劫，證吾神通。三界內外，惟道獨尊。體有金光，覆映吾身。視之不見，聽之不聞。包羅天地，養育群生。受持萬遍，身有光明。三界侍衛，五帝司迎。萬神朝禮，役使雷霆。鬼妖喪膽，精怪亡形。內有霹靂，雷神隱名。洞慧交徹，五炁騰騰。金光速現，覆護真人。急急如律令。",
  },
  {
    slug: "xuanyun",
    name: "開經玄蘊咒",
    nameHans: "开经玄蕴咒",
    nameEn: "Scripture-Opening Mantra",
    scene: "開經修持・求智慧",
    sceneHans: "开经修持・求智慧",
    sceneEn: "Opening a scripture, seeking wisdom",
    text: "雲篆太虛，浩劫之初。乍遐乍邇，或沉或浮。五方徘徊，一丈之餘。天真皇人，按筆迺書。以演洞章，次書靈符。元始下降，真文誕敷。昭昭其有，冥冥其無。",
  },
] as const;

function QingyinJingxin() {
  const { locale } = useI18n();
  const [loopSlug, setLoopSlug] = useState<string | null>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const audioUrls = useMemo(() => {
    const urls: Record<string, string> = {};
    for (const [slug, b64] of Object.entries(QINGYIN_AUDIO_BASE64)) {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      urls[slug] = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
    }
    return urls;
  }, []);
  useEffect(() => () => Object.values(audioUrls).forEach((u) => URL.revokeObjectURL(u)), [audioUrls]);

  const toggleLoop = (slug: string) => {
    const next = loopSlug === slug ? null : slug;
    setLoopSlug(next);
    const el = audioRefs.current[slug];
    if (el) {
      el.loop = next === slug;
      if (next === slug && el.paused) void el.play();
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-5 pb-16">
      <header
        className="overflow-hidden rounded-2xl px-5 py-10 text-center sm:px-8"
        style={{
          background:
            "radial-gradient(ellipse at 50% -10%, #1d3a8a 0%, #0a1638 45%, #050b24 100%)",
          border: "1px solid rgba(212,175,55,0.45)",
          boxShadow: "inset 0 0 60px rgba(212,175,55,0.12)",
        }}
      >
        <p className="text-xs tracking-[0.4em]" style={{ color: "#d4af37" }}>
          {tr(locale, "昭梧 · 清音靜心閣", "昭梧 · 清音静心阁", "ZHAOWU · HALL OF CLEAR SOUND")}
        </p>
        <h1
          className="mt-4 font-display text-4xl leading-tight sm:text-5xl"
          style={{ color: "#f3e5b8", textShadow: "0 0 24px rgba(212,175,55,0.45)" }}
        >
          {tr(locale, "八大神咒", "八大神咒", "The Eight Divine Mantras")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7" style={{ color: "#c9d4f2" }}>
          {tr(
            locale,
            "道教宮觀誦經之前，先唸這八篇短咒：先清淨自己的心、口、身，再安頓所在的地方，上香通達、請金光護持，最後開經。心緒不寧、口舌是非、身心疲憊的時候，挑一篇，慢慢聽，慢慢唸。免費開放，循環靜心。",
            "道教宫观诵经之前，先念这八篇短咒：先清净自己的心、口、身，再安顿所在的地方，上香通达、请金光护持，最后开经。心绪不宁、口舌是非、身心疲惫的时候，挑一篇，慢慢听，慢慢念。免费开放，循环静心。",
            "Before chanting scripture, Taoist temples recite these eight short mantras: purify heart, mouth and body, settle the place, offer incense, invite the golden light, then open the scripture. When unsettled, choose one, listen slowly, chant slowly. Free, with loop mode for quiet sitting.",
          )}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {MANTRAS.map((m, i) => (
          <article
            key={m.slug}
            className="rounded-2xl px-5 py-6"
            style={{
              background: "linear-gradient(160deg, #0d1d4d 0%, #060f2e 70%)",
              border: "1px solid rgba(212,175,55,0.35)",
              boxShadow: "inset 0 0 40px rgba(29,58,138,0.35)",
            }}
          >
            <p className="text-xs tracking-[0.3em]" style={{ color: "#d4af37" }}>
              {tr(locale, `第${"一二三四五六七八"[i]}咒`, `第${"一二三四五六七八"[i]}咒`, `Mantra ${i + 1}`)}
              {" · "}
              {tr(locale, m.scene, m.sceneHans, m.sceneEn)}
            </p>
            <h2 className="mt-2 font-display text-2xl" style={{ color: "#f3e5b8" }}>
              {tr(locale, m.name, m.nameHans, m.nameEn)}
            </h2>
            <p className="mt-3 text-[15px] leading-8" style={{ color: "#e6ecfb" }}>
              {m.text}
            </p>
            <audio
              ref={(el) => {
                audioRefs.current[m.slug] = el;
              }}
              className="mt-4 w-full"
              controls
              preload="none"
              src={audioUrls[m.slug]}
              aria-label={tr(locale, `${m.name}誦念`, `${m.nameHans}诵念`, `${m.nameEn} recitation`)}
            />
            <button
              type="button"
              onClick={() => toggleLoop(m.slug)}
              aria-pressed={loopSlug === m.slug}
              className="mt-3 min-h-11 rounded-full px-5 text-sm"
              style={{
                border: "1px solid rgba(212,175,55,0.6)",
                color: loopSlug === m.slug ? "#0a1638" : "#f3e5b8",
                background: loopSlug === m.slug ? "#d4af37" : "transparent",
              }}
            >
              {loopSlug === m.slug
                ? tr(locale, "循環靜心中 · 點按停止循環", "循环静心中 · 点按停止循环", "Looping · tap to stop loop")
                : tr(locale, "循環靜心", "循环静心", "Loop for quiet sitting")}
            </button>
          </article>
        ))}
      </div>

      <section
        id="dizang-moon"
        className="overflow-hidden rounded-2xl px-4 py-8 sm:px-6"
        style={{
          background:
            "radial-gradient(ellipse at 50% -10%, #16295e 0%, #0a1638 45%, #050b24 100%)",
          border: "1px solid rgba(212,175,55,0.45)",
          boxShadow: "inset 0 0 60px rgba(212,175,55,0.10)",
        }}
      >
        <p className="text-center text-xs tracking-[0.4em]" style={{ color: "#d4af37" }}>
          {tr(locale, "明月地藏", "明月地藏", "KSHITIGARBHA UNDER THE BRIGHT MOON")}
        </p>
        <h2
          className="mt-3 text-center font-display text-3xl leading-tight"
          style={{ color: "#f3e5b8", textShadow: "0 0 24px rgba(212,175,55,0.45)" }}
        >
          {tr(locale, "地獄不空，誓不成佛", "地狱不空，誓不成佛", "Until hell is empty, no Buddhahood")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[15px] leading-7" style={{ color: "#c9d4f2" }}>
          {tr(
            locale,
            "一柄錫杖震開地獄門，一顆寶珠照亮幽冥路。眾生度盡，方證菩提。",
            "一柄锡杖震开地狱门，一颗宝珠照亮幽冥路。众生度尽，方证菩提。",
            "One staff shakes open the gates of hell; one jewel lights the road through the dark. Only when all beings are delivered, awakening.",
          )}
        </p>
        <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
          {[
            {
              src: MINGYUE_DIZANG_ART[0],
              title: tr(locale, "錫杖開地獄門", "锡杖开地狱门", "The staff opens hell's gate"),
            },
            {
              src: MINGYUE_DIZANG_ART[1],
              title: tr(locale, "寶珠照幽冥路", "宝珠照幽冥路", "The jewel lights the dark road"),
            },
            {
              src: MINGYUE_DIZANG_ART[2],
              title: tr(locale, "度六道眾生", "度六道众生", "Delivering beings of the six realms"),
            },
            {
              src: MINGYUE_DIZANG_ART[3],
              title: tr(locale, "眾生度盡望明月", "众生度尽望明月", "All delivered, gazing at the moon"),
            },
          ].map((art, i) => (
            <figure key={art.src} className="w-[78vw] shrink-0 snap-center sm:w-[46vw] md:w-auto">
              <img
                src={art.src}
                alt={tr(
                  locale,
                  `深藍黑金雲氣工筆《明月地藏》：${art.title}`,
                  `深蓝黑金云气工笔《明月地藏》：${art.title}`,
                  `Deep-blue and black-gold gongbi painting, Ksitigarbha under the Bright Moon: ${art.title}`,
                )}
                width={720}
                height={1280}
                loading={i === 0 ? "eager" : "lazy"}
                className="aspect-[9/16] w-full rounded-xl object-cover"
                style={{ border: "1px solid rgba(212,175,55,0.5)" }}
              />
              <figcaption
                className="mt-3 border-t pt-2 text-center text-sm tracking-[0.2em]"
                style={{ color: "#f3e5b8", borderColor: "rgba(212,175,55,0.35)" }}
              >
                {art.title}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="fanqu-wodao" className="overflow-hidden rounded-2xl" style={{ border: "1px solid rgba(212,175,55,0.45)", background: "#050b24" }}>
        <img src={FANQU_WODAO_ART} alt={tr(locale, "凡軀握道", "凡躯握道", "A mortal body holding the Dao")} width={720} height={1280} loading="lazy" className="mx-auto aspect-[9/16] w-full max-w-md object-cover" />
        <p className="py-4 text-center text-sm tracking-[0.3em]" style={{ color: "#f3e5b8" }}>{tr(locale, "凡軀握道", "凡躯握道", "A MORTAL BODY HOLDING THE DAO")}</p>
      </section>

      <footer
        className="rounded-2xl px-5 py-6 text-sm leading-7"
        style={{
          background: "#060f2e",
          border: "1px solid rgba(212,175,55,0.25)",
          color: "#aebadd",
        }}
      >
        <p>
          {tr(
            locale,
            "咒文底本：全真《太上玄門早壇功課經》，公版經典原文。各派課誦本字句略有出入，照自己常去宮廟的本子唸亦可。在家唸安土地神咒，「備守壇庭」亦有作「備守家庭」。",
            "咒文底本：全真《太上玄门早坛功课经》，公版经典原文。各派课诵本字句略有出入，照自己常去宫庙的本子念亦可。在家念安土地神咒，“备守坛庭”亦有作“备守家庭”。",
            "Texts follow the Quanzhen morning liturgy (public-domain classics). Wording varies slightly between schools; following your own temple's book is fine.",
          )}
        </p>
        <p className="mt-2">
          {tr(
            locale,
            "誦念：玄鑒清音慢誦。這裡是靜心的地方，不是保證書——身體或心理不舒服，請找醫師或專業人員。",
            "诵念：玄鉴清音慢诵。这里是静心的地方，不是保证书——身体或心理不舒服，请找医师或专业人员。",
            "Recitation by Xuanjian, slow and clear. This is a place for quiet, not a guarantee — for physical or mental distress, please seek professional care.",
          )}
        </p>
      </footer>
    </main>
  );
}
