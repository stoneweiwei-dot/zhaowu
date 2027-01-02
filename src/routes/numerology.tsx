import { pageHead } from "@/lib/route-meta";
import { ChartTable } from "@/components/specialist-chart";
import { ReportAccessGate } from "@/components/report-access-gate";
import { oncePerSession, trackConversion } from "@/lib/observability/conversion-telemetry";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import {
  MASTER_NUMBERS,
  NUMEROLOGY_PROFILES as P,
  calculateLifeNumber,
  sumDigits,
  tx,
  t,
} from "@/lib/numerology";
import {
  buildNumerologyPaidReading,
  METHOD_DISCLOSURE_EN,
  METHOD_DISCLOSURE_HANS,
  METHOD_DISCLOSURE_ZH,
} from "@/lib/numerology/paid-reading";
import { readSharedBirthRecord, SHARED_BIRTH_EVENT, type SharedBirthRecord } from "@/lib/shared-birth";

export const Route = createFileRoute("/numerology")({ head: pageHead, component: NumerologyPage });

function NumerologyPage(){
  const {locale}=useI18n();
  const [birth,setBirth]=useState<SharedBirthRecord|null>(()=>readSharedBirthRecord());
  useEffect(()=>{ const sync=()=>setBirth(readSharedBirthRecord()); window.addEventListener(SHARED_BIRTH_EVENT,sync); window.addEventListener("storage",sync); return()=>{window.removeEventListener(SHARED_BIRTH_EVENT,sync);window.removeEventListener("storage",sync);}; },[]);
  const result=useMemo(()=>birth?calculateLifeNumber(birth.year,birth.month,birth.day):null,[birth]);
  useEffect(() => {
    if (result && oncePerSession("chart-completed:numerology")) trackConversion("chart_completed", { system: "numerology" });
  }, [result]);
  const c={title:tx(locale,t("生命靈數報告","生命灵数报告","Numerology report")),noBirth:tx(locale,t("還沒有出生年月日資料。先回首頁填寫一次，這裡就會自動生成。","还没有出生年月日资料。先回首页填写一次，这里就会自动生成。","No birth date is available yet. Enter it once on the home page and this report will generate automatically.")),home:tx(locale,t("回首頁填寫","回首页填写","Enter birth date")),master:tx(locale,t("大師數／卓越數","大师数／卓越数","Master Number")),calc:tx(locale,t("計算","计算","Calculation")),who:tx(locale,t("你是怎樣的人","你是怎样的人","How this tends to show up")),talents:tx(locale,t("五項天賦","五项天赋","Five strengths")),challenge:tx(locale,t("容易卡在哪裡","容易卡在哪里","Where it can get stuck")),lesson:tx(locale,t("真正的人生課題","真正的人生课题","Core life lesson")),directions:tx(locale,t("適合發展方向","适合发展方向","Useful directions")),action:tx(locale,t("現實行動","现实行动","Practical action")),knowledge:tx(locale,t("看昭梧觀世錄","看昭梧观世录","Open Zhaowu Notes on Life")),soul:tx(locale,t("靈魂獨白","灵魂独白","Soul monologue")),role:tx(locale,t("人生角色","人生角色","Life role")),words:tx(locale,t("五個核心詞","五个核心词","Five core words")),center:tx(locale,t("中央命象","中央命象","Central pattern"))};
  if(!birth||!result) return <main className="mx-auto max-w-3xl pb-6" data-specialist-empty-scope><section className="seal-border rounded-2xl bg-cream p-5 sm:p-8"><p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · NUMEROLOGY</p><h1 className="mt-2 font-display text-3xl text-ink">{c.title}</h1><p className="mt-4 text-[15px] leading-7 text-ink-soft">{c.noBirth}</p><div className="mt-5 flex flex-wrap gap-3"><Link to="/" hash="birth-form" className="inline-flex min-h-12 items-center rounded-full bg-cinnabar px-5 py-3 text-sm text-cream">{c.home}</Link><Link to="/pricing" className="inline-flex min-h-12 items-center rounded-full border border-line bg-paper px-5 py-3 text-sm text-ink">{tx(locale,t("查看完整價目","查看完整价目","View report prices"))}</Link></div><div className="mt-6 border-t border-line pt-5 text-sm leading-7 text-ink-soft"><p>{tx(locale,t("免費盤包含：出生日期數字逐步加總過程與生命靈數主數。","免费盘包含：出生日期数字逐步加总过程与生命灵数主数。","Free chart includes: the step-by-step birth-date digit reduction and your primary life number."))}</p><p className="mt-2">{tx(locale,t("完整解讀可單次解鎖：人生角色、五項天賦、容易卡關處、核心課題與現實行動建議，不自動續費。","完整解读可单次解锁：人生角色、五项天赋、容易卡关处、核心课题与现实行动建议，不自动续费。","Optional full reading: life role, five strengths, sticking points, core lesson and practical actions, unlocked once with no subscription."))}</p></div></section></main>;
  const p=P[result.number], isMaster=MASTER_NUMBERS.has(result.number), base=isMaster?sumDigits(result.number):null;
  const paidReading=useMemo(()=>buildNumerologyPaidReading({year:birth.year,month:birth.month,day:birth.day},{locale}),[birth.year,birth.month,birth.day,locale]);
  const methodDisclosure=locale==="en"?METHOD_DISCLOSURE_EN:locale==="zh-Hans"?METHOD_DISCLOSURE_HANS:METHOD_DISCLOSURE_ZH;
  const calculation=`${result.digits.join("+")}=${result.steps.join(" → ")}`;
  return <main className="mx-auto max-w-4xl space-y-5 pb-16" style={{ fontFamily: "var(--font-display, \"Songti TC\", \"Songti SC\", \"STSong\", \"Noto Serif CJK TC\", \"Noto Serif SC\", serif)" }}>
    <section className="zw-chart" data-natal-chart="numerology"><ChartTable title={locale === "en" ? "Numerology calculation chart" : locale === "zh-Hans" ? "生命灵数 · 命盘计算表" : "生命靈數 · 命盤計算表"} headers={[locale === "en" ? "Input / step" : locale === "zh-Hans" ? "资料／步骤" : "資料／步驟",locale === "en" ? "Value" : locale === "zh-Hans" ? "数值" : "數值"]} rows={[[locale === "en" ? "Birth date" : "出生日期", `${birth.year}-${birth.month}-${birth.day}`],[locale === "en" ? "Birth digits" : locale === "zh-Hans" ? "生日数字" : "生日數字",result.digits.join(" + ")],...result.steps.map((value,i)=>[`${locale === "en" ? "Reduction" : locale === "zh-Hans" ? "加总" : "加總"} ${i+1}`,value]),[locale === "en" ? "Life number" : locale === "zh-Hans" ? "生命灵数" : "生命靈數",result.number]]}/></section>

    <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8"><p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · NUMEROLOGY</p><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-ink-mute">{tx(locale,t("你的生命靈數","你的生命灵数","Your life number"))}</p><h1 className="mt-1 font-display text-7xl leading-none text-ink sm:text-8xl">{result.number}</h1></div><div className="max-w-sm text-right">{isMaster?<span className="inline-flex rounded-full border border-cinnabar/30 bg-paper px-3 py-1 text-xs font-semibold text-cinnabar">{c.master}</span>:null}<h2 className="mt-2 font-display text-3xl text-ink">{tx(locale,p.name)}</h2>{base?<p className="mt-2 text-sm leading-6 text-ink-soft">{tx(locale,t(`${result.number} 同時要與基礎數 ${base} 一起理解；它不是較高等級，也不是另一個命格。`,`${result.number} 同时要与基础数 ${base} 一起理解；它不是较高等级，也不是另一个命格。`,`${result.number} is read together with its underlying ${base}. It is not a higher rank or a separate destiny.`))}</p>:null}</div></div><div className="mt-5 break-words rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink-soft"><b className="text-ink">{c.calc}：</b>{calculation}<p className="mt-2 text-xs leading-6 text-ink-mute" data-numerology-method-note>{methodDisclosure}</p></div></section>

    <ReportAccessGate
      system="numerology"
      locale={locale}
      birth={birth}
      poeticContext={{ conclusion: `${tx(locale,p.core)} ${tx(locale,p.lesson)}`, action: tx(locale,p.action) }}
      quick={<section data-reading-prose className="seal-border rounded-2xl bg-paper p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.who}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft first-letter:font-display first-letter:text-xl first-letter:text-cinnabar">{tx(locale,p.core)}</p></section>}
      full={<div data-reading-prose className="space-y-5">
        <section className="seal-border rounded-2xl bg-[#f7efdc] p-5 sm:p-8" data-numerology-soul><p className="text-xs tracking-[0.22em] text-cinnabar">{c.soul}</p><blockquote className="mt-4 border-l-2 border-cinnabar pl-5 font-display text-[26px] leading-relaxed text-ink">{tx(locale,p.soul)}</blockquote></section>
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.role}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft first-letter:font-display first-letter:text-xl first-letter:text-cinnabar">{tx(locale,p.role)}</p></section>
        <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.words}</h3><div className="mt-4 flex flex-wrap gap-2">{p.words.map(w=><span key={tx(locale,w)} className="rounded-full border border-[#c9a86a] bg-[#fbf6e9] px-4 py-2 text-sm font-semibold text-cinnabar">{tx(locale,w)}</span>)}</div></section>
        <section className="seal-border rounded-2xl bg-cream p-5 text-center sm:p-8"><p className="text-xs tracking-[0.22em] text-ink-mute">{c.center}</p><div className="mx-auto mt-5 flex h-40 w-40 items-center justify-center rounded-full border-2 border-[#c9a86a] bg-paper sm:h-48 sm:w-48"><span className="font-display text-7xl text-cinnabar sm:text-8xl">{result.number}</span></div><h3 className="mt-5 font-display text-2xl text-ink">{tx(locale,p.name)}</h3></section>
        <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.who}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft first-letter:font-display first-letter:text-xl first-letter:text-cinnabar">{tx(locale,p.core)}</p></section>
        <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8"><div className="flex items-end justify-between gap-4"><h3 className="font-display text-xl text-ink">{c.talents}</h3><span className="text-xs text-ink-mute sm:hidden">← swipe →</span></div><div className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible">{p.gifts.map((gift,i)=><article key={tx(locale,gift.name)} className="min-w-[78%] snap-start rounded-xl border border-line bg-cream p-4 sm:min-w-0"><span aria-hidden="true" className="mb-3 block h-[3px] w-12 rounded-full bg-[#965342]" /><span className="text-2xl font-semibold text-cinnabar">0{i+1}</span><h4 className="mt-2 font-display text-lg text-ink">{tx(locale,gift.name)}</h4><p className="mt-2 text-sm leading-6 text-ink-soft">{tx(locale,gift.body)}</p></article>)}</div></section>
        <section className="grid gap-4 sm:grid-cols-2"><article className="seal-border rounded-2xl bg-paper p-5 sm:p-7"><h3 className="font-display text-xl text-ink">{c.challenge}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft">{tx(locale,p.challenge)}</p><ul className="mt-4 space-y-2 text-sm leading-6 text-ink-soft">{p.challenges.map((item)=><li key={tx(locale,item)}>· {tx(locale,item)}</li>)}</ul></article><article className="rounded-2xl border border-line bg-[#f5e9cd] p-5 sm:p-7"><h3 className="font-display text-xl text-ink">{c.lesson}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft">{tx(locale,p.lesson)}</p></article></section>
        <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.directions}</h3><div className="mt-4 grid gap-3 sm:grid-cols-3">{p.directions.map(d=><div key={tx(locale,d)} className="rounded-xl border border-line border-l-2 border-l-cinnabar bg-cream px-4 py-4 text-sm leading-6 text-ink-soft">{tx(locale,d)}</div>)}</div><p className="mt-3 text-xs leading-6 text-ink-mute">{tx(locale,t("這裡是能力傾向，不是職業命定。","这里是能力倾向，不是职业命定。","These are ability tendencies, not a fixed career prescription."))}</p></section>
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8"><h3 className="font-display text-xl text-ink">{c.action}</h3><p className="mt-3 text-[15px] leading-7 text-ink-soft">{tx(locale,p.action)}</p><div className="mt-5 border-t border-[#c9a86a] pt-5"><p className="font-display text-xl leading-8 text-ink">{tx(locale,t("數字不是人生等級；真正重要的是你怎麼使用自己的特質。","数字不是人生等级；真正重要的是你怎么使用自己的特质。","A number is not a life rank. What matters is how you use the traits it describes."))}</p></div></section>
        <div className="space-y-4" data-numerology-paid-reading>
          {paidReading.sections.map((section) => {
            const highlightLabel = locale === "en" ? "Key takeaway" : locale === "zh-Hans" ? "核心重点" : "核心重點";
            const cautionLabel = locale === "en" ? "Watch point" : locale === "zh-Hans" ? "留意之处" : "留意之處";
            const actionLabel = locale === "en" ? "Practical step" : locale === "zh-Hans" ? "实际建议" : "實際建議";
            return (
              <article key={section.number} className="rounded-2xl border border-[#b99755]/35 bg-[#fffaf2] p-5 sm:p-7" data-numerology-paid-section={section.number}>
                <h3 className="font-display text-xl font-semibold tracking-[0.04em] text-ink">{section.title}</h3>
                <p className="mt-3 text-[15px] leading-7 text-ink-soft">{section.body}</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{highlightLabel}：</strong>{section.highlight}</p>
                <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{cautionLabel}：</strong>{section.caution}</p>
                <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{actionLabel}：</strong>{section.action}</p>
              </article>
            );
          })}
        </div>
      </div>}
    />
    <div className="flex flex-wrap items-center justify-between gap-3 px-1"><p className="max-w-2xl text-xs leading-6 text-ink-mute">{tx(locale,t("生命靈數是象徵性的自我探索工具，不是命運定論，也不取代昭梧的子平八字主判。","生命灵数是象征性的自我探索工具，不是命运定论，也不取代昭梧的子平八字主判。","Numerology is a symbolic self-reflection tool. It is not a fixed prediction and does not replace Zhaowu's BaZi judgement."))}</p><Link to="/knowledge" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink-soft">{c.knowledge}</Link></div>
  </main>;
}
