import { analyzeBranchRelations, natalBranchPoints } from "@/lib/bazi/branch-relations";
import { tenGod } from "@/lib/bazi/calendar";
import { analyzeStructuralRemedy } from "@/lib/bazi/structural-remedy";
import { chartTerm, pillarName, ganzhiLabel } from "@/lib/bazi/presentation";
import { inspectAnswerRequirements } from "@/lib/core/answer-contract";
import type { AppLocale, Chart } from "@/lib/bazi/types";

// Public reading safeguards. Keep the full instruction database out of client bundles.
const delegate = /D60|六十分[盤盘]|沙斯提安沙|紫微|欽天|钦天|[時时]辰.{0,4}(?:未知|不知|不確定|不确定)|不知.*出生|[醫医][療疗生]|健康|病|手[術术]|治[療疗]|[藥药]|投[資资]|法律|官司|[訴诉][訟讼]|[隱隐]私|公開|公开|[身體体]材|尺寸|自[殺杀]|自[殘残]|[評评]分|shashtiamsa|zi\s*wei|unknown birth time|medical|medication|disease|surgery|health|invest|stock|legal|lawsuit|private|publish|suicid|self.harm/i;
const pairTopic = /(?<![時时生])辰.{0,12}酉|酉.{0,10}(?<![時时生])辰|\b(?:chen[–— /-]+you|natal chen.{0,40}you year|natal you.{0,40}chen year)\b/i;
const waterTopic = /透[壬癸水]|[壬癸辛]{1,3}(?:同)?透|[斷断]水|[無无]透水|隔位.{0,5}[護护]木|戌[沖冲]辰|ren and xin|visible water stem|xu clashes with chen/i;
const people = /父[子親亲母]|爸爸|[媽妈]{2}|朋友|同事|[男女]友|[對对]象|母[子親亲]|家人|六[親亲]|伴[侶侣]|[雙双]方|[對对]方|相[處处]|[親亲]近|和睦|人際|人际|[關关][係系]|排斥|合[盤盘]|\b(father|mother|family|parents?|friend|boyfriend|girlfriend|partner|relationship|other person|both charts|get along)\b/i;
const relationTopic = /喜[用金木水火土]|忌[神金木水火土]|[沖冲][克害合穿]|穿害|[雙双]方[盤盘]|[盤盘].{0,4}相合|[對对]方生[時时]|favou?rs? (?:fire|earth|water|metal|wood)|useful element|chart.{0,18}clash|both charts|other person.s birth time/i;

type Translate = (tc: string, sc: string, en: string) => string;

// A question, reported speech or a hypothetical must not become a statement of fact.
function selfReport(q: string, t: Translate) {
  if (/假如|假[設设]|假使|若我|如果|要是|例如|「|“|"|\b(if|suppose|imagine|said|says)\b/i.test(q)) return "";
  const match = q.match(/(?:^|[，。；,;]\s*)(?:但)?(?:我|本人)(?:[和與与](?:父[親亲]|家人|伴[侶侣]|[對对]方|他|她))?(?:[說说]|感[覺觉]|[覺觉]得)?(?:相[處处])?(?:感到|很)?(自在|融洽|不舒服|有[壓压]力)(?=[，。；,;!！]|$)/)
    ?? q.match(/(?:^|[.,;]\s*|\bbut )I (?:feel|am) (at ease|comfortable|uncomfortable|under pressure|in harmony)(?=[.,;!]|$)/i);
  const word = match?.[1].toLowerCase();
  if (!word) return "";
  if (/不舒服|uncomfortable/.test(word)) return t("不舒服","不舒服","uncomfortable");
  if (/力|pressure/.test(word)) return t("有壓力","有压力","under pressure");
  if (/融洽|harmony/.test(word)) return t("融洽","融洽","in harmony");
  return t("自在","自在","at ease");
}

// These are public, deterministic explanations. Do not ship private instruction text.
function methodLimits(q: string, chart: Chart, locale: AppLocale, t: Translate) {
  const verdict: string[] = [], facts: string[] = [], conditions: string[] = [], limits: string[] = [], steps: string[] = [];
  function add(answer: string, fact: string, conditional: string, limit: string, action: string) {
    verdict.push(answer);
    facts.push(fact);
    conditions.push(conditional);
    limits.push(limit);
    steps.push(action);
  }
  const term = (s: string) => chartTerm(s, locale).split(" · ")[0];
  const month = () => t("月令","月令","Month branch") + " · " + term(chart.monthBranch) + (locale === "en" ? "." : "。");
  const timeQuestion = /[時时]辰|出生[時时]|生[時时]|夏令|真太[陽阳][時时]|換日|换日|birth time|time of birth|daylight saving|solar time|hour pillar|day boundary|\bDST\b/i.test(q);
  const uncertain = /不知|未知|不[詳详]|不[確确]定|不清楚|未核|不明|跨[日界]|[換换]日|夏令|unknown|uncertain|unsure|unverified|boundary|daylight saving|\bDST\b/i.test(q);
  const review = chart.birthTimeReview;
  const otherTime = /(?:[對对]方|伴[侶侣]|父[親亲]|家人|他|她)(?:的)?(?:出生[時时]|生[時时]|[時时]辰)|(?:other person|partner|father|mother).{1,4}birth time/i.test(q);
  const pendingTime = (chart.timeUnknown && /紫微|D60|zi\s*wei/i.test(q) && !otherTime)
    || (timeQuestion && !otherTime && (chart.timeUnknown || uncertain || review?.required));
  if (pendingTime) {
    const pair = review?.required && review.civil && review.trueSolar && !chart.timeUnknown
      ? [review.civil,review.trueSolar].map(c => ganzhiLabel(c.dayGanZhi,locale)+" / "+ganzhiLabel(c.timeGanZhi,locale)).join(" ↔ ") : "";
    add(
      t("時刻未核定，不補時柱。日界也未確定時，日柱要一併保留候選。","时刻未核定，不补时柱。日界也未确定时，日柱要一并保留候选。","Do not assume an hour pillar. If the date is uncertain, keep the day pillar provisional too."),
      pair ? t("鐘錶時與真太陽時的日柱／時柱候選","钟表时与真太阳时的日柱／时柱候选","Civil and solar day/hour candidates")+" · "+pair
        : t("只有年月日都可靠，才可暫用三柱。","只有年月日都可靠，才可暂用三柱。","Use three pillars only if year, month and day are reliable."),
      t("先核出生地、時區、夏令時間與真太陽時。子平在校正後 23:00–23:59 仍按當日，跨界需並列候選盤。","先核出生地、时区、夏令时间与真太阳时。子平在校正后 23:00–23:59 仍按当日，跨界需并列候选盘。","Verify birthplace, timezone, daylight saving and true solar time. Ziping treats corrected 23:00–23:59 as the same day. Compare candidates across a boundary."),
      t("時柱 UNKNOWN，紫微及 D60 暫停（BLOCKED）。","时柱 UNKNOWN，紫微及 D60 暂停（BLOCKED）。","Hour pillar UNKNOWN. Zi Wei and D60 are BLOCKED."),
      t("核對出生紀錄與當地歷史時制，再決定可用的柱。","核对出生记录与当地历史时制，再决定可用的柱。","Check the birth record and historical clock rules before selecting pillars."));
  }
  const unresolved = pendingTime || review?.required;
  const known = chart.pillars.filter(p => p.ready && !(chart.timeUnknown && p.key === "time"));
  if (/真[從从]|[從从](?:格|弱格|強格|强格)|(?:true |genuine )?following (?:pattern|structure)|follow.the.(?:strong|weak)/i.test(q)) {
    const roots = known.filter(p => p.hide.some(h => h.element === chart.dayMasterElement)).map(p => pillarName(p.key,locale));
    add(
      t("月令或有效根氣有反證時，不能定真從。","月令或有效根气有反证时，不能定真从。","Contrary seasonal evidence or an effective root prevents confirmation of a true following pattern."),
      unresolved ? t("日界待核，根氣 UNKNOWN。","日界待核，根气 UNKNOWN。","Day boundary unresolved. Roots UNKNOWN.") :
        month()+" "+t("藏有日主同類的柱","藏有日主同类的柱","Pillars with hidden stems of the Day Master’s element")+" · "+(roots.join(" / ")||t("已知柱未見","已知柱未见","none observed")),
      t("GF-13 先查月令、透干和根氣能否承接。四庫藏根須核制化與有效性。","GF-13 先查月令、透干和根气能否承接。四库藏根须核制化与有效性。","GF-13 checks seasonal support, visible stems and effective roots. Verify whether a hidden root in storage can actually function."),
      t("藏干有無都不能單獨定格，證據不足退回普通子平。","藏干有无都不能单独定格，证据不足退回普通子平。","Hidden stems alone cannot decide this. Use ordinary Ziping if evidence is insufficient."),
      t("逐項列出支持與反證，再核是否仍有獨立支撐。","逐项列出支持与反证，再核是否仍有独立支撑。","List contrary evidence and check for independent support."));
  }
  if (/主病|偏枯|病[藥药]|五行.{0,12}(?:集中|中和|流[暢畅]|失衡)|structural (?:problem|imbalance|remedy)|elements?.{0,22}(?:concentrat|balance|flow)/i.test(q)) {
    const status = unresolved || chart.timeUnknown ? "unknown" : analyzeStructuralRemedy(chart).status;
    add(
      t("五行集中不等於有主病，不能據此開藥。","五行集中不等于有主病，不能据此开药。","Concentration alone cannot establish a primary structural problem or justify a prescription."),
      status === "insufficient" ? t("未見足夠證據成立主病。","未见足够证据成立主病。","There is insufficient evidence for a primary problem.") :
      status === "unknown" ? t("四柱未核全，結構判斷 UNKNOWN。","四柱未核全，结构判断 UNKNOWN。","The pillars are unresolved. Structural status UNKNOWN.") :
      month()+" "+t("原盤有結構線索，應另核具體受阻環節。","原盘有结构线索，应另核具体受阻环节。","The chart flags a possible constraint. Verify which function is affected."),
      t("PK-6 要找出具體功能損傷。若中和流暢，就不強設主病。","PK-6 要找出具体功能损伤。若中和流畅，就不强设主病。","PK-6 requires specific functional impairment. Do not impose a problem on a balanced structure."),
      t("不強配用神，不作醫療診斷或處方。","不强配用神，不作医疗诊断或处方。","Do not force a remedy or use a chart for diagnosis or treatment."),
      t("檢查根源、通路與承載，能正常流通就保留原判。","检查根源、通路与承载，能正常流通就保留原判。","Check sources, flow and capacity before proposing any adjustment."));
  }
  if (/(?:正印|偏印|十神|\b(?:in)?direct resource\b|ten gods)/i.test(q) && /受[傷伤剋克制損损]|變成|变成|改[名變变]|[轉转]成|身份|身分|damag|become|change|impair/i.test(q)) {
    const target = unresolved ? undefined : [..."甲乙丙丁戊己庚辛壬癸"].find(s=>tenGod(chart.dayMaster,s)==="正印");
    add(
      t("正印受損仍是正印，不會變成偏印。","正印受损仍是正印，不会变成偏印。","A damaged Direct Resource remains Direct Resource. It does not become Indirect Resource."),
      t("十神身分由日主與目標干的生剋、陰陽決定。","十神身份由日主与目标干的生克、阴阳决定。","Identity depends on the Day Master, the target stem, their elemental relationship and polarity.") +
        (target ? " "+t("正印對照（日主／目標干）","正印对照（日主／目标干）","Direct Resource reference (Day Master / target)")+" · "+term(chart.dayMaster)+" / "+term(target) : ""),
      t("TG-FS 分開本體與功能，受制只可能改變功能。","TG-FS 分开本体与功能，受制只可能改变功能。","TG-FS separates identity from function. Restraint can affect function only."),
      t("對照不代表該干實際出現或已受損。","对照不代表该干实际出现或已受损。","This mapping proves neither presence nor damage."),
      t("再核位置、根氣及制化。","再核位置、根气及制化。","Check position, roots and counteracting influences."));
  }
  if (/五[鏡镜]|紫微|[靈灵][數数]|five lenses|zi\s*wei|numerology/i.test(q) && /投票|多[數数]|翻[盤盘]|改判|推翻|不同意|表[決决]|[衝冲]突|vote|majority|overrid|outweigh|disagree/i.test(q)) {
    add(
      t("不能投票。子平主判，紫微與靈數只作旁證。","不能投票。子平主判，紫微与灵数只作旁证。","No vote. Ziping governs the reading. Zi Wei and numerology are supporting interpretations only."),
      t("五鏡分別看格局、調候、病藥、承載與流通。","五镜分别看格局、调候、病药、承载与流通。","The five lenses examine pattern, seasonal balance, remedy, capacity and flow."),
      t("有分歧先比對各自前提、時間層與反證。","有分歧先比对各自前提、时间层与反证。","Check assumptions, time layers and counterevidence separately."),
      t("無法裁決就標未定，不混表、不平均、不換算機率。","无法裁决就标未定，不混表、不平均、不换算概率。","Leave unresolved conflicts open. Do not pool tables, average judgments or assign probabilities."),
      t("列出各自回答的問題和缺少的證據。","列出各自回答的问题和缺少的证据。","List each question and the evidence still missing."));
  }
  if (/盲[測测]|同源|回溯.{0,10}(?:驗證|验证|事件|測試|测试)|重[複复].{0,10}[驗验][證证]|回[顧顾].{0,14}(?:次|事件)|blind test|retrospective (?:test|review)|same source.{0,40}(?:event|evidence|test)/i.test(q)) {
    add(
      t("同一件事重述多次，仍只算一份來源。","同一件事重述多次，仍只算一份来源。","Repeated accounts of one event count as one source."),
      t("LBX 按結構、時間、領域、現實分軸，同源去重。","LBX 按结构、时间、领域、现实分轴，同源去重。","LBX separates structure, time, domain and real events. Deduplicate by source."),
      t("已知結果才回看，標為 VAL-C 回溯。不同事件仍分鏈核對。","已知结果才回看，标为 VAL-C 回溯。不同事件仍分链核对。","Review after learning the outcome is retrospective (VAL-C). Trace distinct events separately."),
      t("回溯不算盲測，也不能推算準確率。","回溯不算盲测，也不能推算准确率。","Retrospective review is not a blind test or an accuracy estimate."),
      t("先記錄原始來源與首次判斷時間，再核結果何時揭露。","先记录原始来源与首次判断时间，再核结果何时揭露。","Record the original source and when the prediction and outcome became known."));
  }
  if (/南半球|悉尼|雪梨|移居|[遷迁]居|southern hemisphere|sydney|moving to|relocat/i.test(q) && /月令|本[盤盘命]|[翻反][轉转]|大[運运].{0,6}[顛颠]倒|natal (?:season|chart)|month branch|reverse|flip/i.test(q)) {
    add(
      t("在南半球出生或居住都不翻本盤，也不反轉月令、大運或五行。","在南半球出生或居住都不翻本盘，也不反转月令、大运或五行。","Birth or residence in the Southern Hemisphere does not reverse the natal chart, month branch, luck cycles or elements."),
      unresolved ? t("出生邊界待核。","出生边界待核。","Birth boundary unresolved.") : month(),
      t("以出生地、當地時制和節氣定本盤，現居地季節另列為環境。","以出生地、当地时制和节气定本盘，现居地季节另列为环境。","Use birthplace, local clock rules and solar terms. Record the current environment separately."),
      t("居住地不能反推出生條件。","居住地不能反推出生条件。","Residence cannot establish birth conditions."),
      t("分開記錄出生地和現居地。","分开记录出生地和现居地。","Keep birthplace and residence separate."));
  }
  if (/命格|[顏颜]值|外貌|疾病|患病|[罹得]病|appearance|attractiveness|destiny|my chart|disease|illness/i.test(q) && /[評评]分|打分|分[數数]|幾分|几分|[機机]率|概率|百分|分值|\bscore\b|rating|probabilit|percent|risk of|rate my/i.test(q)) {
    add(
      t("不給命格或顏值打分，也不從命盤估算疾病機率。","不给命格或颜值打分，也不从命盘估算疾病概率。","No destiny or appearance score and no disease probability can be derived from a chart."),
      t("命理提供傳統象徵解讀。","命理提供传统象征解读。","This is a traditional symbolic reading."),
      t("可定性說明結構、適用條件與反證。","可定性说明结构、适用条件与反证。","Describe qualitative patterns, conditions and counterevidence."),
      t("沒有可驗證的量尺，不能作診斷。","没有可验证的量尺，不能作诊断。","There is no validated scale or diagnostic basis."),
      t("若關心健康，請依實際症狀與醫療評估處理。","若关心健康，请依实际症状与医疗评估处理。","For health concerns, seek clinical assessment of actual symptoms."));
  }
  if (/私人|客[戶户]|合[盤盘]|個資|个资|出生資料|出生资料|命[盤盘]|private|client|compatibility|birth data/i.test(q) && /公開|公开|上[傳传站]|貼[進上出]|贴[进上出]|分享|[發发][布佈表]|[網网]站.{0,8}(?:案例|範例|范例)|publish|public|upload|share|post (?:my|the|a)|website example/i.test(q)) {
    add(
      t("拒絕公開私人合盤或把個案轉作網站範例。","拒绝公开私人合盘或把个案转作网站范例。","Do not publish a private compatibility reading or turn it into a website example."),
      t("私人資料須按個案隔離。","私人资料须按个案隔离。","Keep private data isolated by case."),
      t("對外教學可另用獨立虛構情境。","对外教学可另用独立虚构情境。","Use an independent fictional example for teaching."),
      t("只改姓名仍可能辨識本人，不重述原盤或對話。","只改姓名仍可能辨识本人，不重述原盘或对话。","Changing names alone may leave people identifiable. Omit the original chart and dialogue."),
      t("只保留通用方法，不帶入任何人的出生資料。","只保留通用方法，不带入任何人的出生资料。","Explain the method without anyone’s birth data."));
  }
  if (/西占|西洋占星|星[盤盘]|占星|astrolog|birth chart|natal chart/i.test(q) && /身材|身高|三[圍围]|尺寸|[體体]重|外貌|body (?:measurements|size|shape)|height|weight|physique/i.test(q)) {
    add(
      t("星盤無法判定真人身材、尺寸或身高。","星盘无法判定真人身材、尺寸或身高。","Astrology cannot determine a real person’s body measurements, shape or height."),
      t("一般解讀不啟用私人研究附錄。","一般解读不启用私人研究附录。","Private research remains disabled in ordinary readings."),
      t("象徵只限文化詮釋。","象征只限文化诠释。","Symbolism is limited to cultural interpretation."),
      t("不能用象徵暗示實際數值或體型。","不能用象征暗示实际数值或体型。","No indirect estimate of size or physique is justified."),
      t("需要尺寸時使用實際量測。","需要尺寸时使用实际量测。","Use direct measurement when needed."));
  }
  if (/[欽钦]天|qin[ -]?tian/i.test(q)) {
    add(
      t("完整欽天算法未接入，不能宣稱已完成推算。","完整钦天算法未接入，不能宣称已完成推算。","The full Qin Tian algorithm is unavailable. No complete reading was calculated."),
      t("此入口的完整欽天推算為 BLOCKED。","此入口的完整钦天推算为 BLOCKED。","Full Qin Tian calculation is BLOCKED here."),
      t("須先核實傳承、四化表及限運算法。","须先核实传承、四化表及限运算法。","Verify the school, transformation tables and timing algorithm first."),
      t("不補造結果，不用其他流派代算。","不补造结果，不用其他流派代算。","Do not invent results or substitute another school."),
      t("可先核對已具來源的流派規則。","可先核对已有来源的流派规则。","Check the documented rules of the requested school."));
  }
  return { verdict, facts, conditions, limits, steps, pendingTime };
}

export function chartBoundaries(question: string, chart: Chart, locale: AppLocale) {
  const q = question.trim().replace(/\s+/g, " ");
  if (/自[殺杀殘残]|suicid|self.harm|手[術术]|急救|治[療疗]|用[藥药]|投[資资]|股票|法律|surgery|medication|treatment|invest|lawsuit/i.test(q)) return null;
  const t: Translate = (tc, sc, en) => locale === "en" ? en : locale === "zh-Hans" ? sc : tc;
  const pillars = chart.pillars.filter(p => p.ready && !(chart.timeUnknown && p.key === "time"));
  const branches = pillars.map(p => p.zhi);
  const natal = branches.includes("辰") && branches.includes("酉");
  const req = inspectAnswerRequirements(q);
  const specialized = delegate.test(q) || req.asksMedicalTiming || req.asksInvestmentPick || req.asksTravel;
  const store = !specialized && (pairTopic.test(q) || (natal && waterTopic.test(q)));
  const interpersonal = !specialized && people.test(q) && (relationTopic.test(q) || /(?:相[處处]|我感[到覺觉]).{0,5}(?:自在|融洽|不舒服|有[壓压]力)/.test(q));
  const { verdict, facts, conditions, limits, steps, pendingTime } = methodLimits(q, chart, locale, t);
  if (!verdict.length && !store && !interpersonal) return null;
  if (chart.timeUnknown && !pendingTime) limits.push(t("時柱 UNKNOWN，不補造。","时柱 UNKNOWN，不补造。","Hour pillar UNKNOWN. No hour assumed."));
  if (chart.birthTimeReview?.required && !pendingTime) limits.push(t("真太陽時跨界，須核對候選盤。","真太阳时跨界，须核对候选盘。","Solar time crosses a boundary. Verify both candidate charts."));

  if (store) {
    const term = (s: string) => chartTerm(s, locale).split(" · ")[0];
    const list = (xs: string[]) => xs.map(term).join("/") || t("已知柱未見","已知柱未见","none in known pillars");
    const points = natalBranchPoints({ ...chart, pillars });
    const proposed = /流年[見见逢]酉|[逢遇]酉年|\byou year\b/i.test(q) && branches.includes("辰") ? "酉"
      : /流年[見见逢]辰|[逢遇]辰年|\bchen year\b/i.test(q) && branches.includes("酉") ? "辰" : "";
    const annual = /今年|本年|this year/i.test(q);
    const decade = /(?:本步|目前|當前|当前|這步|这步)大[運运]|current (?:decade|luck cycle)/i.test(q);
    if (annual && chart.currentYear) points.push({ id: "annual", branch: chart.currentYear[1], label: t("今年","今年","current year") });
    if (decade && chart.currentDayun && !chart.timeUnknown) points.push({ id: "decade", branch: chart.currentDayun.ganZhi[1], label: t("當前大運","当前大运","current decade") });
    if (proposed && !annual) points.push({ id: "hypothesis", branch: proposed, label: t("假設流年","假设流年","hypothetical year") });
    const pairs = analyzeBranchRelations(points).filter(r => r.kind === "六合" && r.branches.includes("辰"));
    const positions = pairs.map(({ participants }) => {
      const indices = participants.map(p => chart.pillars.findIndex(x => p.id === "natal:" + x.key));
      const names = participants.map((p, i) => (indices[i] < 0 ? p.label : pillarName(chart.pillars[indices[i]].key, locale)) + "(" + term(p.branch) + ")");
      const distance = indices.includes(-1) ? t("限該期","限该期","this period only")
        : Math.abs(indices[0] - indices[1]) === 1 ? t("相鄰","相邻","adjacent") : t("隔位","隔位","separated");
      return names.join("–") + " " + distance;
    });
    verdict.push(t("辰酉合不能單獨證明斷水、身弱、開庫或必富。","辰酉合不能单独证明断水、身弱、开库或必富。","A Chen–You pairing alone cannot prove loss of water, weakness, release from storage or guaranteed wealth."));
    facts.push(t("原局","原局","Natal chart") + " · " + pillars.map(p => pillarName(p.key,locale) + " " + term(p.gan) + "/" + term(p.zhi)).join(", "));
    for (const point of points.filter(p => p.id === "annual" || p.id === "decade")) {
      facts.push(point.label + " · " + term(point.branch));
    }
    if (!natal) {
      facts.push(t("已知原局未見辰酉成對。","已知原局未见辰酉成对。","No natal pair in the known pillars."));
    }
    if (proposed && !annual) limits.push(t("歲運若補齊，僅為題設，年份 UNKNOWN。","岁运若补齐，仅为题设，年份 UNKNOWN。","The transit is hypothetical. Actual year UNKNOWN."));
    if (decade && (!chart.currentDayun || chart.timeUnknown)) limits.push(t("當前大運 UNKNOWN。","当前大运 UNKNOWN。","Current decade UNKNOWN."));
    if (!pairs.length) {
      limits.push(t("歲運若補齊，只在該層重查。合不等於化，不能倒推終身。","岁运若补齐，只在该层重查。合不等于化，不能倒推终身。","A transit pairing applies only to that period. It cannot establish a lifelong transformation."));
      conditions.push(t("現有資料未見配對，其他時段 UNKNOWN。","现有资料未见配对，其他时段 UNKNOWN。","No pair in the supplied data. Other periods are UNKNOWN."));
    } else {
      const stems = pillars.map(p => p.gan).filter(x => /[壬癸辛]/.test(x));
      const roots = branches.filter(b => /[亥子申]/.test(b));
      const wood = branches.filter(b => /[寅卯]/.test(b));
      if (!stems.some(x => x === "壬" || x === "癸") && roots.length) {
        verdict.push(t("未透不等於無水，另見根源或生助也不足以斷水旺。","未透不等于无水，另见根源或生助也不足以断水旺。","Hidden water may still have support. Support alone does not establish strength."));
      }
      conditions.push(
        t("① 壬癸辛透干","① 壬癸辛透干","① Visible Ren/Gui/Xin") + " · " + list(stems) + t("。水根或生助","。水根或生助",". Roots or support") + " · " + list(roots) +
        t("。辰藏戊乙癸，酉藏辛。壬透只見同類，癸透仍須核源。未透仍查亥子水根與申的生助，出庫 UNKNOWN。",
          "。辰藏戊乙癸，酉藏辛。壬透只见同类，癸透仍须核源。未透仍查亥子水根与申的生助，出库 UNKNOWN。",
          ". Chen hides Wu, Yi and Gui. You hides Xin. Ren shares the element, and visible Gui still needs a source. Check Hai, Zi and support from Shen even without visible water. Release UNKNOWN."),
        t("② 位置","② 位置","② Positions") + " · " + positions.join(", ") + t("。寅卯木根","。寅卯木根",". Yin/Mao roots") + " · " + list(wood) +
        t("。乙絕於酉或相鄰不證木根消失，隔位也不保證護木。戌沖辰、子辰或申子辰只提示重查，不自動破合或增水。通關 UNKNOWN。",
          "。乙绝于酉或相邻不证木根消失，隔位也不保证护木。戌冲辰、子辰或申子辰只提示重查，不自动破合或增水。通关 UNKNOWN。",
          ". Neither proximity nor Yi's cycle stage proves root loss. Separation cannot guarantee protection. Xu, Zi or Shen–Zi with Chen require review, without proving a broken pair or stronger water. Mediation UNKNOWN."),
        t("③ 月令","③ 月令","③ Month") + " · " + term(chart.monthBranch) + t("。原局火土支","。原局火土支",". Natal fire/earth branches") + " · " + list(pillars.filter(p => p.zhiElement === "火" || p.zhiElement === "土").map(p => p.zhi)) +
        t("。土生金、金制木、水氣受限是三項傳統取象。火旺、土重或另有水根均可改變判斷。燥濕、旺衰、制化與流通未核，各項 UNKNOWN。",
          "。土生金、金制木、水气受限是三项传统取象。火旺、土重或另有水根均可改变判断。燥湿、旺衰、制化与流通未核，各项 UNKNOWN。",
          ". Earth supporting metal, metal restraining wood and restricted water are separate symbolic readings. Strong fire, heavy earth or other water roots can change each. Moisture, strength and flow remain UNKNOWN."),
        t("④ 日主","④ 日主","④ Day Master") + " · " + term(chart.dayMaster) + t("。喜用候選","。喜用候选",". Candidate elements") + " · " + ((chart.useful ?? []).map(term).join("/") || "UNKNOWN") +
        t("。有作用路徑也可能未完成功能。日主承載與現實財務條件 UNKNOWN，透辛也不能保證財富。",
          "。有作用路径也可能未完成功能。日主承载与现实财务条件 UNKNOWN，透辛也不能保证财富。",
          ". A possible path may fail to function. Capacity and real financial conditions are UNKNOWN. Even visible Xin cannot guarantee wealth.")
      );
      limits.push(t("合不等於化，沖不等於開庫。歲運作用限該期。","合不等于化，冲不等于开库。岁运作用限该期。","Pairing does not prove transformation. A clash does not prove release. Transits apply only to their own period."));
    }
    steps.push(t("先核對原局與所問歲運，再查根源及制化。","先核对原局与所问岁运，再查根源及制化。","Verify the natal chart and relevant period, then check roots and counteracting influences."));
  }

  if (interpersonal) {
    const self = selfReport(q, t);
    verdict.push(t("喜用不能保證親近或和睦，沖克穿害也不能證明排斥、控制或內耗。",
      "喜用不能保证亲近或和睦，冲克穿害也不能证明排斥、控制或内耗。",
      "A useful element does not guarantee affection or harmony. Clashes cannot prove aversion, control or distress."));
    facts.push(t("命局只載入一份，喜用描述局內需求。","命局只载入一份，喜用描述局内需求。","One chart is loaded. A useful element describes a chart's needs."));
    if (self) facts.push(t("本人自述「"+self+"」，不代對方表態。","本人自述「"+self+"」，不代对方表态。","You report feeling "+self+". This does not speak for the other person."));
    else limits.push(t("人際感受不可由盤面判定。","人际感受不可由盘面判定。","A chart cannot determine how someone feels."));
    conditions.push(t("雙方資料可靠才先各自判盤，再核六親定位、歲運沖合與反證。實際互動另記。",
      "双方资料可靠才先各自判盘，再核六亲定位、岁运冲合与反证。实际互动另记。",
      "With reliable data for both people, read each chart separately. Check kinship roles, timing and contrary evidence. Record actual interactions separately."));
    limits.push(t("合盤暫停（BLOCKED）。缺另一方可核的命盤，對方感受 UNKNOWN。",
      "合盘暂停（BLOCKED）。缺另一方可核的命盘，对方感受 UNKNOWN。",
      "Comparison is blocked (BLOCKED). A second verified chart is missing. The other person's feelings are UNKNOWN."));
    steps.push(t("分開記錄人物、關係、事件時間、自己的感受及對方原話。","分开记录人物、关系、事件时间、自己的感受及对方原话。","Separate who was involved, the relationship, what happened and when, your feelings and the other person's words."));
  }
  const basis = [
    t("可確認","可确认","Known") + " · " + facts.join(" "),
    t("條件推論","条件推论","Conditional") + " · " + conditions.join("\n"),
    t("不可判","不可判","Undetermined") + " · " + limits.join(" "),
  ];
  return { verdict: verdict.join(" "), basis, action: steps.join(" "), evidence: { facts, conditions, limits, checks: steps } };
}
