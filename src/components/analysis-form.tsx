import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import { publicShareUrl } from "@/lib/share-url";
import "./result-page.css";
import { BaziReadingUnlock, useBaziReadingAccess } from "@/components/bazi-reading-unlock";
import { FreeSummaryEmail } from "@/components/free-summary-email";
import { JourneySteps } from "@/components/journey-steps";
import { currentJourneyStep, type JourneyStep } from "@/lib/site-journey";
import { CharacterPanel } from "@/components/character-panel";
import { FreeStemBranchAtlas } from "@/components/free-stem-branch-atlas";
import { BirthDataNotice } from "@/components/birth-data-notice";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { analyzeLife } from "@/lib/actions";
import type { AnalyzeInput, BirthTimeSource, CityHit } from "@/lib/bazi/types";
import { assessBirthRecord } from "@/lib/bazi/data-grade";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";
import { oncePerSession, trackConversion } from "@/lib/observability/conversion-telemetry";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { createEngineReportRecord, saveVisitorChart, updateBirthData } from "@/lib/supabase-rest";
import {
  formatSharedBirthRecord,
  readSharedBirthRecord,
  sharedBirthFromUnknown,
  validDate,
  writeSharedBirthRecord,
  type SharedBirthRecord,
} from "@/lib/shared-birth";
import { CityPicker } from "@/components/city-picker";
import { BaziChart } from "@/components/bazi-chart";
import { buildChart } from "@/lib/bazi/chart";
import { analyzeStructure } from "@/lib/bazi/structure";
import { chartTerm, pillarName, ganzhiLabel, UNKNOWN_TIME_COPY } from "@/lib/bazi/presentation";
import { UnifiedBirthReport } from "@/components/unified-birth-report";
import { ChartTrustPanel, copyPlainText } from "@/components/chart-trust-panel";
import { buildPlainChartSummary } from "@/lib/bazi/plain-summary";
import {
  clearLocalDailyWatch,
  dailyWatchOneLiner,
  LOCAL_DAILY_WATCH_EVENT,
  readLocalDailyWatch,
  writeLocalDailyWatch,
  type LocalDailyWatchProfile,
} from "@/lib/local-daily-watch";

const EN_STRENGTH: Record<string, string> = {
  "偏旺": "Relatively strong",
  "中和偏旺或中和": "Balanced to moderately strong",
  "偏弱": "Relatively weak",
};

const EN_COMPLETION: Record<string, string> = {
  "格局未定": "Not yet determined",
  "格局方向": "Structural direction only",
  "成格有條件": "Conditional formation",
  "成格可用": "Usable formation",
  "結構完成度高": "High structural completion",
};

const EN_PATTERN: Record<string, string> = {
  "殺印相生": "Challenge supported by resource",
  "食神制殺的可見條件": "Visible conditions for expression regulating challenge",
  "傷官配印的可見條件": "Visible conditions for independent expression supported by resource",
  "官殺配印的可見主線": "Responsibility and challenge supported by resource",
  "財生官殺的可見主線": "Resources feeding responsibility and challenge",
  "食傷生財的可見主線": "Expression generating resources",
  "殺印相生的可見主線": "Challenge supported by resource",
};

export function AnalysisForm({ onAnswerReady }: { onAnswerReady?: (id: string) => void } = {}) {
  const { t, locale } = useI18n();
  const { unlocked: readingUnlocked, pending: readingPaymentPending } = useBaziReadingAccess();
  const { user, profile, session } = useCurrentUserState();
  const setCurrent = useAppStore((s) => s.setCurrent);
  const setSavedId = useAppStore((s) => s.setSavedId);

  const [question, setQuestion] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [timeSource, setTimeSource] = useState<BirthTimeSource>("family-memory");
  const [gender, setGender] = useState<AnalyzeInput["gender"] | "">("");
  const [relation, setRelation] = useState<AnalyzeInput["relation"]>("unset");
  const [birthCity, setBirthCity] = useState<CityHit | null>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [liveCity, setLiveCity] = useState<CityHit | null>(null);
  const [dateError, setDateError] = useState(false);
  const [validateOnEdit, setValidateOnEdit] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"year" | "month" | "day" | "gender" | "hour" | "minute" | "city" | "question", string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [rememberedRecord, setRememberedRecord] = useState<SharedBirthRecord | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [actionStatus, setActionStatus] = useState("");
  const [questionOpen, setQuestionOpen] = useState(false);
  const [chartExpanded, setChartExpanded] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return params.get("checkout") === "success" || window.location.hash === "#bazi" || window.location.hash === "#bazi-reading";
  });
  const [dailyWatch, setDailyWatch] = useState<LocalDailyWatchProfile | null>(null);

  useEffect(() => {
    setDailyWatch(readLocalDailyWatch());
    const sync = () => setDailyWatch(readLocalDailyWatch());
    window.addEventListener(LOCAL_DAILY_WATCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LOCAL_DAILY_WATCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const copy = locale === "en"
    ? {
        customerKicker: "STEP 1 · BIRTH RECORD",
        customerTitle: "Enter your birth record",

        birthReady: "Birth record ready",

        edit: "Edit details",
        birthData: "Birth record",
        calibrationTitle: "Time correction is automatic",
        calibrationBody: "Enter the local time shown on the birth certificate and select the birthplace. Longitude, historical time zone, daylight saving and true solar time are handled automatically. If place search is unavailable, try again or select a matching offline city. Confirm the birthplace and time zone before continuing.",
        next: "Free chart",
        saving: "Saving…",
        saved: "Birth record saved on this phone.",
        saveError: "Could not save the birth record. Please try again.",
        chartTitle: "My BaZi chart",
        core: "Your core reading",
        reading: "Your chart interpretation",
        atlas: "Your illustrated atlas",
        deep: "Read your Destiny Book",
        nextSteps: "Next steps",
        artwork: "Original stem and branch artwork",
        full: "View full Destiny Book",
        share: "Share Destiny Book",
        copyChart: "Copy chart",
        unknownHour: "Unknown",
        copied: "Copied",
        failed: "Could not copy",
        ask: "Ask a question",


        foundation: "BaZi terms",
        dayMaster: "Day master",
        monthOrder: "Month command",
        strength: "Strength baseline",
        structure: "Structure direction",
        features: "Main structural feature",
        noFeature: "—",

        questionKicker: "STEP 3 · ASK YOUR DESTINY BOOK",
        questionTitle: "Ask a question (optional)",

        questionLabel: "Your question",
        questionPlaceholder: "For example: Should I stay in this job or leave? What changes most over the next six months?",
        quickPrompts: [
          "What should I eat today?",
          "Should I change jobs?",
          "How can I communicate better in my relationship?",
        ],
        quickPromptsLabel: "Quick questions",

        analyze: "Analyse this question",
        analysing: "Analysing…",
        editBirth: "Birth record",
      }
    : locale === "zh-Hans"
      ? {
          customerKicker: "第一步 · 出生资料",
          customerTitle: "录入生辰",

          birthReady: "生辰已准备好",

          edit: "修改资料",
          birthData: "出生资料",
          calibrationTitle: "时间校正由系统自动完成",
          calibrationBody: "只需填写出生证明上的当地时间并选择出生城市；经度、历史时区、夏令时与真太阳时由系统自动处理。若地点搜索暂时不可用，请重试或选择匹配的离线城市；确认出生地与时区后再继续排盘。",
          next: "免费排盘",
          saving: "正在保存…",
          saved: "生辰已保存在这台手机。",
          saveError: "保存失败，请再试一次。",
          chartTitle: "我的八字命盘",
          core: "你的核心命辞",
          reading: "你的命盘解读",
          atlas: "你的专属命理图鉴",
          deep: "深入阅读命书",
          nextSteps: "下一步",
          artwork: "天干地支原画",
          full: "查看完整命书",
          share: "分享命书",
          copyChart: "复制命盘",
          unknownHour: "时辰未知",
          copied: "已复制",
          failed: "复制失败",
          ask: "继续问问题",


          foundation: "八字术语",
          dayMaster: "日主",
          monthOrder: "月令",
          strength: "旺衰底盘",
          structure: "格局方向",
          features: "主要结构特点",
          noFeature: "—",

          questionKicker: "第三步 · 命书问答",
          questionTitle: "问个问题（选填）",

          questionLabel: "你的问题",
          questionPlaceholder: "例如：这份工作该继续还是离开？未来半年最大的变化在哪里？",
          quickPrompts: [
            "我今天适合吃什么？",
            "这份工作该不该换？",
            "感情沟通卡住了怎么办？",
          ],
          quickPromptsLabel: "快捷问题",

          analyze: "开始分析这个问题",
          analysing: "正在推演…",
          editBirth: "出生资料",
        }
      : {
          customerKicker: "第一步 · 出生資料",
          customerTitle: "錄入生辰",

          birthReady: "生辰已準備好",

          edit: "修改資料",
          birthData: "出生資料",
          calibrationTitle: "時間校正由系統自動完成",
          calibrationBody: "只需填寫出生證明上的當地時間並選擇出生城市；經度、歷史時區、夏令時與真太陽時由系統自動處理。若地點搜尋暫時不可用，請重試或選擇匹配的離線城市；確認出生地與時區後再繼續排盤。",
          next: "免費排盤",
          saving: "正在保存…",
          saved: "生辰已保存在這台手機。",
          saveError: "保存失敗，請再試一次。",
          chartTitle: "我的八字命盤",
          core: "你的核心命辭",
          reading: "你的命盤解讀",
          atlas: "你的專屬命理圖鑑",
          deep: "深入閱讀命書",
          nextSteps: "下一步",
          artwork: "天干地支原畫",
          full: "查看完整命書",
          share: "分享命書",
          copyChart: "複製命盤",
          unknownHour: "時辰未知",
          copied: "已複製",
          failed: "複製失敗",
          ask: "繼續問問題",


          foundation: "八字術語",
          dayMaster: "日主",
          monthOrder: "月令",
          strength: "旺衰底盤",
          structure: "格局方向",
          features: "主要結構特點",
          noFeature: "—",

          questionKicker: "第三步 · 命書問答",
          questionTitle: "問個問題（選填）",

          questionLabel: "你的問題",
          questionPlaceholder: "例如：這份工作該繼續還是離開？未來半年最大的變化在哪裡？",
          quickPrompts: [
            "我今天適合吃什麼？",
            "這份工作該不該換？",
            "感情溝通卡住了怎麼辦？",
          ],
          quickPromptsLabel: "快捷問題",

          analyze: "開始分析這個問題",
          analysing: "正在推演…",
          editBirth: "出生資料",
        };

  function applyBirth(record: SharedBirthRecord) {
    setYear(String(record.year));
    setMonth(String(record.month));
    setDay(String(record.day));
    setHour(record.timeUnknown ? "" : String(record.hour));
    setMinute(record.timeUnknown ? "" : String(record.minute));
    setTimeUnknown(record.timeUnknown);
    setTimeSource(record.timeSource === "certificate" ? "certificate" : "family-memory");
    setGender(record.gender);
    setRelation(record.relation);
    setBirthCity(record.city);
    setLiveCity(record.liveCity ?? null);
  }

  useEffect(() => {
    const localRecord = readSharedBirthRecord();
    const serverRecord = sharedBirthFromUnknown(user?.birthData);
    const record = localRecord ?? serverRecord;
    if (!record) return;
    applyBirth(record);
    setRememberedRecord(record);
    setDetailsOpen(false);
    if (!localRecord && serverRecord) writeSharedBirthRecord(serverRecord);
  }, [user?.id, user?.birthData]);

  useEffect(() => {
    // Funnel step 1: the birth form is shown. Once per session, so a
    // remount or a return visit does not inflate the count.
    if (oncePerSession("form:bazi")) trackConversion("zhaowu_form_opened", { system: "bazi" });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      if (params.get("checkout") === "success" || hash === "#bazi" || hash === "#bazi-reading") {
        setDetailsOpen(false);
        setQuestionOpen(false);
        setChartExpanded(true);
      }
    };
    window.addEventListener("hashchange", syncFromLocation);
    return () => window.removeEventListener("hashchange", syncFromLocation);
  }, []);

  const draftBirth = useMemo(() => gender && birthCity && !birthCity.standardTimeFallback ? sharedBirthFromUnknown({
    year,
    month,
    day,
    hour: timeUnknown ? 12 : hour,
    minute: timeUnknown ? 0 : minute || 0,
    timeUnknown,
    gender,
    relation,
    city: birthCity,
    liveCity,
    ziPolicy: "midnight",
    useTrueSolar: true,
    timeSource: timeUnknown ? undefined : timeSource,
  }) : null, [year, month, day, hour, minute, timeUnknown, timeSource, gender, relation, birthCity, liveCity]);

  async function saveBirthAndContinue(record: SharedBirthRecord) {
    writeSharedBirthRecord(record);
    setRememberedRecord(record);
    setDetailsOpen(false);
    setQuestionOpen(false);
    setChartExpanded(true);
    if (session) {
      void updateBirthData(session, record as unknown as Record<string, unknown>)
        .then(() => window.dispatchEvent(new Event("zhaowu-auth-change")))
        .catch(() => undefined);
    }
    window.setTimeout(() => document.getElementById("bazi")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  const validationCopy = locale === "en"
    ? {
        summaryHeading: (count: number) => `Please check ${count} ${count === 1 ? "field" : "fields"} before continuing:`,
        yearRequired: "Enter your birth year.",
        yearRange: "Birth year must be between 1900 and 2100.",
        monthRequired: "Enter your birth month.",
        monthRange: "Birth month must be between 1 and 12.",
        dayRequired: "Enter your birth day.",
        dayRange: "Birth day must be between 1 and 31.",
        genderRequired: "Choose a traditional chart option, or select Prefer not to say.",
        hourRequired: "Enter your birth hour (0–23), or tick “Time uncertain” above.",
        hourRange: "Birth hour must be between 0 and 23.",
        minuteRange: "Birth minute must be between 0 and 59.",
        cityRequired: "Please search and select your birth city to confirm its time zone.",
        cityNoMatch: "No confirmed birth city matched your search. Choose a city from the list or try its English name or a nearby town.",
        hourLabel: "Birth hour",
        minuteLabel: "Birth minute",
      }
    : locale === "zh-Hans"
      ? {
          summaryHeading: (count: number) => `请先修正以下 ${count} 项资料再继续排盘：`,
          yearRequired: "请填写出生年份。",
          yearRange: "出生年份需在 1900 至 2100 之间。",
          monthRequired: "请填写出生月份。",
          monthRange: "出生月份需在 1 至 12 之间。",
          dayRequired: "请填写出生日期（日）。",
          dayRange: "出生日期（日）需在 1 至 31 之间。",
          genderRequired: "请先选择性别排运选项，也可以选择“先不提供”。",
          hourRequired: "请填写出生小时（0–23），若不确定请勾选“时间不确定”。",
          hourRange: "出生小时需在 0 至 23 之间。",
          minuteRange: "出生分钟需在 0 至 59 之间。",
          cityRequired: "请搜索并选择出生城市以确认时区。",
          cityNoMatch: "找不到相符或未确认时区的出生城市，请从列表选择。若找不到，请试试英文地名或附近城镇。",
          hourLabel: "出生小时",
          minuteLabel: "出生分钟",
        }
      : {
          summaryHeading: (count: number) => `請先修正以下 ${count} 項資料再繼續排盤：`,
          yearRequired: "請填寫出生年份。",
          yearRange: "出生年份需在 1900 至 2100 之間。",
          monthRequired: "請填寫出生月份。",
          monthRange: "出生月份需在 1 至 12 之間。",
          dayRequired: "請填寫出生日期（日）。",
          dayRange: "出生日期（日）需在 1 至 31 之間。",
          genderRequired: "請先選擇性別排運選項，也可以選擇「先不提供」。",
          hourRequired: "請填寫出生小時（0–23），若不確定請勾選「時間不確定」。",
          hourRange: "出生小時需在 0 至 23 之間。",
          minuteRange: "出生分鐘需在 0 至 59 之間。",
          cityRequired: "請搜尋並選擇出生城市以確認時區。",
          cityNoMatch: "找不到相符或未確認時區的出生城市，請從清單選擇。若找不到，請試試英文地名或附近城鎮。",
          hourLabel: "出生小時",
          minuteLabel: "出生分鐘",
        };

  type BirthErrorField = "year" | "month" | "day" | "gender" | "hour" | "minute" | "city" | "question";

  function clearFieldError(...keys: BirthErrorField[]) {
    setFieldErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }

  const fieldTargetId: Record<BirthErrorField, string> = {
    year: "birth-year",
    month: "birth-month",
    day: "birth-day",
    gender: "birth-gender-first",
    hour: "birth-hour",
    minute: "birth-minute",
    city: "birth-city",
    question: "analysis-question",
  };

  const fieldDisplayLabel: Record<BirthErrorField, string> = {
    year: t("year"),
    month: t("month"),
    day: t("day"),
    gender: t("gender"),
    hour: validationCopy.hourLabel,
    minute: validationCopy.minuteLabel,
    city: t("city"),
    question: copy.questionLabel,
  };

  function validateBirthFields() {
    const next: Partial<Record<BirthErrorField, string>> = {};
    const yStr = year.trim();
    const mStr = month.trim();
    const dStr = day.trim();
    const yNum = Number(yStr);
    const mNum = Number(mStr);
    const dNum = Number(dStr);
    const yValid = Boolean(yStr) && Number.isInteger(yNum) && yNum >= 1900 && yNum <= 2100;
    const mValid = Boolean(mStr) && Number.isInteger(mNum) && mNum >= 1 && mNum <= 12;
    const dValid = Boolean(dStr) && Number.isInteger(dNum) && dNum >= 1 && dNum <= 31;

    if (!yStr) next.year = validationCopy.yearRequired;
    else if (!yValid) next.year = validationCopy.yearRange;

    if (!mStr) next.month = validationCopy.monthRequired;
    else if (!mValid) next.month = validationCopy.monthRange;

    if (!dStr) next.day = validationCopy.dayRequired;
    else if (!dValid) next.day = validationCopy.dayRange;

    let badCalendarDate = false;
    if (yValid && mValid && dValid && !validDate(yNum, mNum, dNum)) {
      next.day = t("errDate");
      badCalendarDate = true;
    }

    if (!gender) next.gender = validationCopy.genderRequired;

    if (!timeUnknown) {
      const hStr = hour.trim();
      const hNum = Number(hStr);
      if (!hStr) next.hour = validationCopy.hourRequired;
      else if (!Number.isInteger(hNum) || hNum < 0 || hNum > 23) next.hour = validationCopy.hourRange;

      const minStr = minute.trim();
      const minNum = Number(minStr);
      if (minStr && (!Number.isInteger(minNum) || minNum < 0 || minNum > 59)) {
        next.minute = validationCopy.minuteRange;
      }
    }

    if (!birthCity || birthCity.standardTimeFallback || !birthCity.timezone) {
      next.city = cityQuery.trim() ? validationCopy.cityNoMatch : validationCopy.cityRequired;
    }

    return { next, badCalendarDate };
  }

  useEffect(() => {
    if (!validateOnEdit) return;
    const { next, badCalendarDate } = validateBirthFields();
    setFieldErrors(next);
    setDateError(badCalendarDate);
  }, [validateOnEdit, year, month, day, gender, hour, minute, timeUnknown, birthCity, cityQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (detailsOpen || !rememberedRecord) {
      const { next, badCalendarDate } = validateBirthFields();
      setDateError(badCalendarDate);
      if (Object.keys(next).length > 0 || !draftBirth) {
        setFieldErrors(next);
        setValidateOnEdit(true);
        setDetailsOpen(true);
        window.requestAnimationFrame(() => {
          errorSummaryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          errorSummaryRef.current?.focus({ preventScroll: true });
        });
        return;
      }
      setFieldErrors({});
      setDateError(false);
      setValidateOnEdit(false);
      setBusy(true);
      try {
        await saveBirthAndContinue(draftBirth);
      } catch (err) {
        setError(locale === "en" ? copy.saveError : err instanceof Error ? err.message : copy.saveError);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!question.trim()) {
      setFieldErrors({ question: t("errQuestion") });
      setError(t("errQuestion"));
      document.getElementById("analysis-question")?.focus();
      return;
    }
    setFieldErrors({});

    setBusy(true);
    try {
      const payload: AnalyzeInput = { ...rememberedRecord, question: question.trim(), locale };
      trackConversion("chart_started", { system: "bazi", locale });
      trackConversion("zhaowu_birth_submitted", { system: "bazi" });
      const result = await analyzeLife({ data: payload });
      setCurrent(result);
      // Persistence is deliberately best effort: a backend outage must not interrupt chart delivery.
      void saveVisitorChart({ result, birth: payload }).catch(() => undefined);
      if (session) {
        setSavedId(result.id);
        void createEngineReportRecord({ session, profile, result })
          .then(() => window.dispatchEvent(new Event("zhaowu-auth-change")))
          .catch(() => undefined);
      }
      onAnswerReady?.(result.id);
    } catch (err) {
      setError(locale === "en" ? t("errAnalyze") : err instanceof Error ? err.message : t("errAnalyze"));
    } finally {
      setBusy(false);
    }
  }

  const showQuestion = Boolean(rememberedRecord && !detailsOpen);
  const previewChart = useMemo(() => {
    if (!showQuestion || !rememberedRecord) return null;
    try {
      return buildChart({ ...rememberedRecord, question: "", locale });
    } catch {
      return null;
    }
  }, [locale, rememberedRecord, showQuestion]);
  const rememberedGrade = useMemo(() => (rememberedRecord ? assessBirthRecord(rememberedRecord) : null), [rememberedRecord]);
  const structure = useMemo(() => {
    if (!previewChart) return null;
    try { return analyzeStructure(previewChart); } catch { return null; }
  }, [previewChart]);
  const plainItems = useMemo(() => {
    if (!previewChart) return [];
    try { return buildPlainChartSummary(previewChart, locale); } catch { return []; }
  }, [previewChart, locale]);
  const paidReadingNotes = useMemo(() => plainItems.slice(2), [plainItems]);
  const chartText = (value: string) => locale === "zh-Hans" ? toSimplifiedCustomerText(value) : value;
  const foundationValues = previewChart && structure
    ? locale === "en"
      ? {
          dayMaster: chartTerm(previewChart.dayMaster, locale),
          monthOrder: `${chartTerm(previewChart.monthBranch, locale)} · ${chartTerm(structure.monthMainStem, locale)} / ${chartTerm(structure.monthTenGod, locale)}`,
          strength: `${EN_STRENGTH[previewChart.strength.tendency] ?? "Baseline not determined"}. Seasonal support: ${previewChart.strength.deLing ? "present" : "limited"}; root support: ${previewChart.strength.deDi ? "present" : "limited"}; visible support: ${previewChart.strength.deShi ? "present" : "limited"}. This is a strength baseline, not a complete verdict.`,
          structure: `${chartTerm(structure.monthTenGod, locale)} structure${structure.established ? "" : " direction"} · ${EN_COMPLETION[structure.completion.label] ?? "Conditional"}`,
          features: structure.supportingPattern ? (EN_PATTERN[structure.supportingPattern] ?? copy.noFeature) : copy.noFeature,
        }
      : {
          dayMaster: `${previewChart.dayMaster}${previewChart.dayMasterElement}`,
          monthOrder: chartText(`${previewChart.monthBranch} · ${structure.monthMainStem}${structure.monthTenGod}`),
          strength: chartText(`${previewChart.strength.tendency} · ${previewChart.strength.summary}`),
          structure: chartText(`${structure.label}${structure.established ? "" : "方向"} · ${structure.completion.label}`),
          features: chartText(structure.supportingPattern ?? copy.noFeature),
        }
    : null;

  async function handleChartAction(action: "share" | "copy") {
    if (!previewChart) return;
    setActionStatus("");
    try {
      if (action === "share" && navigator.share) {
        try {
          await navigator.share({ title: copy.chartTitle, url: publicShareUrl() });
          return;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
        }
      }
      const summary = previewChart.pillars.map(pillar => {
        const value = pillar.ready && !(previewChart.timeUnknown && pillar.key === "time")
          ? ganzhiLabel(pillar.ganZhi, locale) : copy.unknownHour;
        return pillarName(pillar.key, locale) + " · " + value;
      }).join("\n");
      await copyPlainText(action === "share" ? publicShareUrl() : summary);
      setActionStatus(copy.copied);
    } catch {
      setActionStatus(copy.failed);
    }
  }

  function selectStep(step: JourneyStep) {
    if (step > 1 && (!rememberedRecord || detailsOpen)) return;
    setError(null);
    setActionStatus("");
    setDetailsOpen(step === 1);
    setQuestionOpen(step === 3);
    if (step === 2) setChartExpanded(true);
    window.requestAnimationFrame(() => {
      const id = step === 1 ? "birth-year" : step === 2 ? "bazi" : "analysis-question";
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (step !== 2) target?.focus({ preventScroll: true });
    });
  }

  const birthErrorEntries = (["year", "month", "day", "gender", "hour", "minute", "city"] as const)
    .filter((key) => Boolean(fieldErrors[key]))
    .map((key) => ({ key, message: fieldErrors[key]!, targetId: fieldTargetId[key], label: fieldDisplayLabel[key] }));

  const chartBarCopy = locale === "zh-Hant"
    ? {
        savedLabel: "已保存排盤資料",
        expand: "展開排盤結果",
        collapse: "收合結果",
        editRecast: "修改／重排",
      }
    : locale === "zh-Hans"
      ? {
          savedLabel: "已保存排盘资料",
          expand: "展开排盘结果",
          collapse: "收合结果",
          editRecast: "修改／重排",
        }
      : {
          savedLabel: "Saved birth chart",
          expand: "Show chart result",
          collapse: "Collapse result",
          editRecast: "Edit / recast",
        };

  return (
    <form id="birth-form" data-legacy-id="analysisForm" className="zhaowu-analysis-flow" noValidate onSubmit={(event) => void submit(event)} data-device-first-flow="true">
      <JourneySteps locale={locale} current={currentJourneyStep(Boolean(rememberedRecord), detailsOpen, questionOpen)} hasBirth={Boolean(rememberedRecord) && !detailsOpen} onSelect={selectStep} />
      <section id="customer-record" className="zhaowu-customer-record" aria-labelledby="zhaowu-customer-title">
        <header className="zhaowu-customer-head">
          <div>
            <p className="zhaowu-section-kicker">{copy.customerKicker}</p>
            <h2 id="zhaowu-customer-title">{copy.customerTitle}</h2>
          </div>
          {rememberedRecord && !detailsOpen ? (
            <button type="button" className="zhaowu-birth-edit" onClick={() => { setDetailsOpen(true); setError(null); }}>{copy.edit}</button>
          ) : null}
        </header>

        {rememberedRecord && !detailsOpen ? (
          <div className="zhaowu-birth-summary" aria-label={copy.birthReady}>
            <span>{copy.birthReady}</span>
            {questionOpen ? <strong>{formatSharedBirthRecord(rememberedRecord, locale)}</strong> : null}
          </div>
        ) : (
          <div className="zhaowu-birth-fields">
            {birthErrorEntries.length > 0 ? (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                className="zhaowu-error-summary"
                data-birth-error-summary
              >
                <p className="zhaowu-error-summary__title">{validationCopy.summaryHeading(birthErrorEntries.length)}</p>
                <ul className="zhaowu-error-summary__list">
                  {birthErrorEntries.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        className="text-left underline underline-offset-4"
                        onClick={() => document.getElementById(item.targetId)?.focus()}
                      >
                        <strong>{item.label}：</strong>{item.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="mb-2 text-xs leading-5 text-ink-mute">{locale === "en" ? "Four things only: birth date, chart type, time (or tick unknown), birth city. Advanced options stay folded." : locale === "zh-Hans" ? "只需四样：出生日期、乾造/坤造、时间（不知道可勾选）、出生城市。进阶选项默认收起。" : "只需四樣：出生日期、乾造／坤造、時間（不知道可勾選）、出生城市。進階選項預設收起。"}</p>
            <div className="zhaowu-birth-date-grid" data-invalid={dateError ? "true" : undefined}>
              {[
                { key: "year" as const, id: "birth-year", label: t("year"), value: year, set: setYear, min: 1900, max: 2100 },
                { key: "month" as const, id: "birth-month", label: t("month"), value: month, set: setMonth, min: 1, max: 12 },
                { key: "day" as const, id: "birth-day", label: t("day"), value: day, set: setDay, min: 1, max: 31 },
              ].map((field) => {
                const msg = fieldErrors[field.key];
                const errId = `${field.id}-error`;
                const isInvalid = Boolean(msg || dateError);
                return (
                  <div key={field.id} className="min-w-0">
                    <label htmlFor={field.id}>
                      <span>{field.label}</span>
                      <input
                        id={field.id}
                        type="number"
                        inputMode="numeric"
                        min={field.min}
                        max={field.max}
                        required
                        aria-invalid={isInvalid || undefined}
                        aria-describedby={msg ? errId : undefined}
                        value={field.value}
                        onChange={(event) => {
                          const raw = event.target.value;
                          // 貼上整段日期（1988-10-04 / 19881004）自動拆分，減少逐格輸入
                          const digits = raw.replace(/\D/g, "");
                          if (field.key === "year" && digits.length >= 8) {
                            setYear(digits.slice(0, 4)); setMonth(String(Number(digits.slice(4, 6)) || "")); setDay(String(Number(digits.slice(6, 8)) || ""));
                            clearFieldError("year", "month", "day"); setDateError(false);
                            document.getElementById("birth-gender-first")?.focus();
                            return;
                          }
                          field.set(raw);
                          clearFieldError(field.key);
                          if (dateError) {
                            setDateError(false);
                            clearFieldError("day");
                          }
                          // 填滿自動跳下一格：年4位→月，月2位→日，日2位→性別
                          const need = field.key === "year" ? 4 : 2;
                          if (digits.length >= need) {
                            const nextId = field.key === "year" ? "birth-month" : field.key === "month" ? "birth-day" : "birth-gender-first";
                            document.getElementById(nextId)?.focus();
                          }
                        }}
                      />
                      {msg ? <p id={errId} className="zhaowu-field-error">{msg}</p> : null}
                    </label>
                  </div>
                );
              })}
            </div>
            {dateError && !fieldErrors.day ? <p role="alert" className="mt-2 text-sm text-cinnabar">{t("errDate")}</p> : null}

            <div className="zhaowu-birth-select-grid">
              <fieldset className="min-w-0">
                <legend>{t("gender")}</legend>
                <div
                  className="zhaowu-gender-capsules"
                  role="radiogroup"
                  aria-label={t("gender")}
                  aria-invalid={Boolean(fieldErrors.gender) || undefined}
                  aria-describedby={fieldErrors.gender ? "birth-gender-error birth-gender-first-error" : undefined}
                >
                  <button
                    id="birth-gender-first"
                    type="button"
                    role="radio"
                    aria-checked={gender === "male"}
                    aria-invalid={Boolean(fieldErrors.gender) || undefined}
                    aria-describedby={fieldErrors.gender ? "birth-gender-error birth-gender-first-error" : undefined}
                    className={`zhaowu-gender-capsule ${gender === "male" ? "is-active" : ""}`}
                    onClick={() => { setGender("male"); clearFieldError("gender"); }}
                  >
                    {locale === "en" ? "Male (Qian)" : locale === "zh-Hans" ? "乾造 (男)" : "乾造 (男)"}
                  </button>
                  <button
                    id="birth-gender-female"
                    type="button"
                    role="radio"
                    aria-checked={gender === "female"}
                    className={`zhaowu-gender-capsule ${gender === "female" ? "is-active" : ""}`}
                    onClick={() => { setGender("female"); clearFieldError("gender"); }}
                  >
                    {locale === "en" ? "Female (Kun)" : locale === "zh-Hans" ? "坤造 (女)" : "坤造 (女)"}
                  </button>
                  <button
                    id="birth-gender-unspecified"
                    type="button"
                    role="radio"
                    aria-checked={gender === "unspecified"}
                    className={`zhaowu-gender-capsule ${gender === "unspecified" ? "is-active" : ""}`}
                    onClick={() => { setGender("unspecified"); clearFieldError("gender"); }}
                  >
                    {t("unset")}
                  </button>
                </div>
                <select
                  id="birth-gender"
                  required
                  value={gender}
                  aria-invalid={Boolean(fieldErrors.gender) || undefined}
                  aria-describedby={fieldErrors.gender ? "birth-gender-error" : undefined}
                  onChange={(event) => {
                    setGender(event.target.value as AnalyzeInput["gender"]);
                    clearFieldError("gender");
                  }}
                  className="sr-only"
                >
                  <option value="" disabled>{locale === "en" ? "Choose an option" : locale === "zh-Hans" ? "请选择" : "請選擇"}</option>
                  <option value="male">{t("male")}</option>
                  <option value="female">{t("female")}</option>
                  <option value="unspecified">{t("unset")}</option>
                </select>
                {fieldErrors.gender ? <p id="birth-gender-error" className="zhaowu-field-error"><span id="birth-gender-first-error">{fieldErrors.gender}</span></p> : null}
                <small>{locale === "en" ? "Used for traditional luck-cycle direction and certain family readings. Basic Four Pillars remain available." : locale === "zh-Hans" ? "用于传统大运顺逆及部分六亲判断。基本四柱仍可排出。" : "用於傳統大運順逆及部分六親判斷。基本四柱仍可排出。"}</small>
              </fieldset>
            </div>

            <div className="zhaowu-birth-time-block">
              <div className="zhaowu-birth-time-line">
                <span>{t("time")}</span>
                <label htmlFor="time-unknown">
                  <input
                    id="time-unknown"
                    aria-invalid={!timeUnknown && Boolean(fieldErrors.hour) ? true : undefined}
                    aria-describedby={!timeUnknown && fieldErrors.hour ? "birth-hour-error time-importance" : "time-importance"}
                    type="checkbox"
                    checked={timeUnknown}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setTimeUnknown(checked);
                      if (checked) clearFieldError("hour", "minute");
                    }}
                  />
                  {t("timeUnknown")}
                </label>
              </div>
              <p id="time-importance" className="zhaowu-time-warning">{timeUnknown ? UNKNOWN_TIME_COPY[locale] : locale === "en" ? "If you do not know the time, or only roughly, tick the box above." : locale === "zh-Hans" ? "不知道或只记得大概时间，请勾选后继续。" : "不知道或只記得大概時間，請勾選後繼續。"}</p>
              <div className="zhaowu-birth-time-grid">
                <div>
                  <input
                    id="birth-hour"
                    aria-label={t("hourPh")}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={23}
                    required={!timeUnknown}
                    disabled={timeUnknown}
                    aria-invalid={!timeUnknown && Boolean(fieldErrors.hour) ? true : undefined}
                    aria-describedby={fieldErrors.hour ? "birth-hour-error time-importance" : "time-importance"}
                    value={hour}
                    placeholder={t("hourPh")}
                    onChange={(event) => {
                      setHour(event.target.value);
                      clearFieldError("hour");
                      if (event.target.value.replace(/\D/g, "").length >= 2) document.getElementById("birth-minute")?.focus();
                    }}
                  />
                  {fieldErrors.hour ? <p id="birth-hour-error" className="zhaowu-field-error">{fieldErrors.hour}</p> : null}
                </div>
                <div>
                  <input
                    id="birth-minute"
                    aria-label={t("minutePh")}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={59}
                    disabled={timeUnknown}
                    aria-invalid={!timeUnknown && Boolean(fieldErrors.minute) ? true : undefined}
                    aria-describedby={fieldErrors.minute ? "birth-minute-error" : undefined}
                    value={minute}
                    placeholder={t("minutePh")}
                    onChange={(event) => {
                      setMinute(event.target.value);
                      clearFieldError("minute");
                    }}
                  />
                  {fieldErrors.minute ? <p id="birth-minute-error" className="zhaowu-field-error">{fieldErrors.minute}</p> : null}
                </div>
              </div>
            </div>

            <div className="zhaowu-birth-cities">
              <CityPicker
                id="birth-city"
                label={t("city")}
                placeholder={t("cityPh")}
                optionalLabel={t("optional")}
                popularLabel={t("popularCities")}
                locale={locale}
                value={birthCity}
                invalid={Boolean(fieldErrors.city)}
                errorMessage={fieldErrors.city}
                onQueryChange={(q) => {
                  setCityQuery(q);
                  if (q.trim()) clearFieldError("city");
                }}
                onSelect={(city) => {
                  setBirthCity(city);
                  if (city) {
                    setError(null);
                    clearFieldError("city");
                  }
                }}
              />

            </div>
            <details className="zw-advanced-details">
              <summary>{locale === "en" ? "Advanced Options (Time source, etc.)" : locale === "zh-Hans" ? "进阶选项 (时间来源/校正等)" : "進階選項 (時間來源/校正等)"}</summary>
              <div className="zw-advanced-content">
                <div className="zhaowu-time-calibration-note" data-auto-time-calibration="true">
                  <strong>{copy.calibrationTitle}</strong>
                  <p className="text-sm opacity-80">{copy.calibrationBody}</p>
                </div>
                {!timeUnknown && (
                  <label className="zhaowu-birth-time-source" htmlFor="birth-time-source">
                    <span>{locale === "en" ? "Time Source" : locale === "zh-Hans" ? "时间来源" : "時間來源"}</span>
                    <select id="birth-time-source" value={timeSource} onChange={(event) => setTimeSource(event.target.value === "certificate" ? "certificate" : "family-memory")}>
                      <option value="certificate">{locale === "en" ? "Birth certificate (precise)" : locale === "zh-Hans" ? "出生证明（精确）" : "出生證明（精確）"}</option>
                      <option value="family-memory">{locale === "en" ? "Family memory" : locale === "zh-Hans" ? "家人记忆" : "家人記憶"}</option>
                    </select>
                  </label>
                )}
                <div className="zhaowu-birth-select-grid">
                  <label htmlFor="relationship-preference">
                    <span>{t("relation")}</span>
                    <select id="relationship-preference" value={relation} onChange={(event) => setRelation(event.target.value as AnalyzeInput["relation"])}>
                      <option value="unset">{t("unset")}</option>
                      <option value="any">{t("relAny")}</option>
                      <option value="hetero">{t("relHet")}</option>
                      <option value="same">{t("relSame")}</option>
                    </select>
                  </label>
                </div>
                <div className="zhaowu-birth-cities">
                  <CityPicker id="current-city" label={t("liveCity")} placeholder={t("liveCity")} optional optionalLabel={t("optional")} popularLabel={t("popularCities")} locale={locale} value={liveCity} onSelect={setLiveCity} />
                </div>
                <div className="mt-4 pt-4 border-t border-white/10">
                  <BirthDataNotice locale={locale} variant="birth" />
                </div>
              </div>
            </details>
            <div className="zhaowu-analysis-submit-wrap" data-analysis-stage="birth">
              <button type="submit" className="zw-submit-primary" disabled={busy}>{busy ? copy.saving : copy.next}</button>
              {rememberedRecord ? <button type="button" className="zhaowu-birth-edit" onClick={() => { applyBirth(rememberedRecord); setDetailsOpen(false); setQuestionOpen(false); setError(null); setFieldErrors({}); setDateError(false); setValidateOnEdit(false); }}>{locale === "en" ? "Cancel edits" : locale === "zh-Hans" ? "取消修改" : "取消修改"}</button> : null}
            </div>
            <p className="zhaowu-privacy-minimal">
              {locale === "en" 
                ? "Your data is used for calculation only and is protected by our privacy policy." 
                : locale === "zh-Hans" 
                ? "您的资料仅用于命盘计算，受隐私政策保护。" 
                : "您的資料僅用於命盤計算，受隱私政策保護。"}
            </p>
          </div>
        )}
      </section>

      {showQuestion && !questionOpen ? <section id="bazi" className="zhaowu-bazi-stage zw-result-v2" data-chart-expanded={chartExpanded ? "true" : "false"} aria-label={copy.chartTitle}>
        <div className={`zw-saved-chart-bar${chartExpanded ? " is-expanded" : ""}`} data-saved-chart-bar>
          <div className="zw-saved-chart-bar__info">
            <span className="zw-saved-chart-bar__label">{chartBarCopy.savedLabel}</span>
            {rememberedRecord ? (
              <strong className="zw-saved-chart-bar__summary">
                {formatSharedBirthRecord(rememberedRecord, locale)}
              </strong>
            ) : null}
          </div>
          <div className="zw-saved-chart-bar__actions">
            <button
              type="button"
              className="zw-saved-chart-bar__toggle"
              aria-expanded={chartExpanded}
              aria-controls="bazi-result-panel"
              onClick={() => {
                setChartExpanded((open) => {
                  const next = !open;
                  if (!next) {
                    window.requestAnimationFrame(() => {
                      document.getElementById("bazi")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    });
                  }
                  return next;
                });
              }}
            >
              {chartExpanded ? chartBarCopy.collapse : chartBarCopy.expand}
            </button>
            <button
              type="button"
              className="zw-saved-chart-bar__edit"
              onClick={() => { setDetailsOpen(true); setError(null); }}
            >
              {chartBarCopy.editRecast}
            </button>
          </div>
        </div>
        {chartExpanded ? <div id="bazi-result-panel">
        {previewChart && rememberedRecord ? (
          <div className="zw-result-paper">
            <section data-result-section="01" aria-labelledby="bazi-title-01">
              <h2 id="bazi-title-01"><span className="zw-result-number">01</span>{copy.chartTitle}</h2>
              <p>{formatSharedBirthRecord(rememberedRecord, locale)}</p>
              {previewChart.locationFallback || rememberedRecord.city.standardTimeFallback ? <p className="zhaowu-time-warning" data-location-fallback>{locale === "en" ? "Birthplace was not verified. This chart uses Beijing standard time (UTC+8) and has not been corrected to true solar time." : locale === "zh-Hans" ? "出生地未确认：本盘暂按北京时间（UTC+8）计算，未校正真太阳时。" : "出生地未確認：本盤暫按北京標準時間（UTC+8）計算，未校正真太陽時。"}</p> : null}
              <div className="zw-result-pillars" data-bazi-chart>
                {previewChart.pillars.map(pillar => (
                  <div key={pillar.key} data-pillar={pillar.key}>
                    <b>{pillarName(pillar.key, locale)}</b>
                    {pillar.ready && !(previewChart.timeUnknown && pillar.key === "time") ? (
                      <strong aria-label={ganzhiLabel(pillar.ganZhi, locale)}>
                        <span data-ganzhi-part="stem" data-element={pillar.ganElement}>{chartTerm(pillar.gan, locale).split(" · ")[0]}</span>
                        <span data-ganzhi-part="branch" data-element={pillar.zhiElement}>{chartTerm(pillar.zhi, locale).split(" · ")[0]}</span>
                      </strong>
                    ) : <span>{copy.unknownHour}</span>}
                  </div>
                ))}
              </div>
              <dl className="zw-result-facts">
                <div><dt>{copy.dayMaster}</dt><dd data-element={previewChart.dayMasterElement}>{foundationValues?.dayMaster ?? chartTerm(previewChart.dayMaster, locale)}</dd></div>
                <div><dt>{copy.monthOrder}</dt><dd data-element={previewChart.pillars.find(pillar => pillar.key === "month")?.zhiElement}>{chartTerm(previewChart.monthBranch, locale)}</dd></div>
              </dl>
              <div className="zw-daily-watch-optin" data-local-daily-watch>
                <label className="zw-daily-watch-label">
                  <input
                    type="checkbox"
                    checked={Boolean(dailyWatch)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const pad = (v: number) => String(v).padStart(2, "0");
                        const birthLabel = `${rememberedRecord.year}-${pad(rememberedRecord.month)}-${pad(rememberedRecord.day)}`;
                        const saved = writeLocalDailyWatch({
                          dayMaster: previewChart.dayMaster,
                          dayMasterElement: previewChart.dayMasterElement,
                          birthLabel,
                        });
                        setDailyWatch(saved);
                      } else {
                        clearLocalDailyWatch();
                        setDailyWatch(null);
                      }
                    }}
                    data-daily-watch-checkbox
                  />
                  <span>
                    {locale === "en"
                      ? "Keep on this device for daily reading"
                      : locale === "zh-Hans"
                      ? "留在这台装置，每天看"
                      : "留在這台裝置，每天看"}
                  </span>
                </label>
                <p className="zw-daily-watch-note">
                  {locale === "en"
                    ? "Saved locally in this browser only (never uploaded). When checked, the Today’s sky tile on Home displays one tailored daily line."
                    : locale === "zh-Hans"
                    ? "仅存本机浏览器、不上传；勾选后首页「今日星象」小方格每日显示此命盘今日一句。"
                    : "僅存本機瀏覽器、不上傳；勾選後首頁「今日星象」小方格每日顯示此命盤今日一句。"}
                </p>
                {dailyWatch ? (
                  <div className="zw-daily-watch-active">
                    <p className="zw-daily-watch-preview" data-daily-watch-preview>
                      {dailyWatchOneLiner(dailyWatch, locale)}
                    </p>
                    <button
                      type="button"
                      className="zw-daily-watch-delete"
                      onClick={() => {
                        clearLocalDailyWatch();
                        setDailyWatch(null);
                      }}
                      data-daily-watch-delete
                    >
                      {locale === "en" ? "Delete local save" : locale === "zh-Hans" ? "一键删除" : "一鍵刪除"}
                    </button>
                  </div>
                ) : null}
              </div>
            </section>
            <section data-result-section="02" data-home-bazi-explanation data-plain-summary aria-labelledby="bazi-title-02">
              <h2 id="bazi-title-02"><span className="zw-result-number">02</span>{copy.core}</h2>
              {plainItems.slice(0, 1).map(item => (
                <div key={item.key} data-plain-item={item.key}><strong>{item.title}</strong><p>{item.body}</p></div>
              ))}
            </section>
            <section data-result-section="03" aria-labelledby="bazi-title-03">
              <h2 id="bazi-title-03"><span className="zw-result-number">03</span>{copy.reading}</h2>
              {plainItems.slice(1, 2).map(item => (
                <div key={item.key} data-plain-item={item.key}><strong>{item.title}</strong><p>{item.body}</p></div>
              ))}
              {readingUnlocked && !foundationValues ? paidReadingNotes.map(item => (
                <div key={item.key} data-plain-item={item.key}><strong>{item.title}</strong><p>{item.body}</p></div>
              )) : null}
            </section>
            {!readingUnlocked ? <BaziReadingUnlock locale={locale} grade={rememberedGrade} freeResults={plainItems.slice(0, 2).map(item => item.body)} pending={readingPaymentPending} /> : null}
            <section data-result-section="04" aria-labelledby="bazi-title-04">
              <h2 id="bazi-title-04"><span className="zw-result-number">04</span>{copy.atlas}</h2>
              <FreeStemBranchAtlas chart={previewChart} embedded />
              <details><summary>{copy.artwork}</summary><CharacterPanel chart={previewChart} /></details>
            </section>
            <section data-result-section="05" id="bazi-reading" tabIndex={-1} aria-labelledby="bazi-title-05">
              <h2 id="bazi-title-05"><span className="zw-result-number">05</span>{copy.deep}</h2>
              {readingUnlocked ? <>
                {foundationValues ? <UnifiedBirthReport birth={rememberedRecord} chart={previewChart ?? undefined} locale={locale} dayMaster={previewChart.dayMaster} notes={paidReadingNotes} termsLabel={copy.foundation} terms={
                  <dl data-bazi-terms className="zw-result-facts">
                    <div><dt>{copy.dayMaster}</dt><dd>{foundationValues.dayMaster}</dd></div>
                    <div><dt>{copy.monthOrder}</dt><dd>{foundationValues.monthOrder}</dd></div>
                    <div><dt>{copy.strength}</dt><dd>{foundationValues.strength}</dd></div>
                    <div><dt>{copy.structure}</dt><dd>{foundationValues.structure}</dd></div>
                    <div><dt>{copy.features}</dt><dd>{foundationValues.features}</dd></div>
                  </dl>
                } /> : null}
                <ChartTrustPanel chart={previewChart} locale={locale} />
              </> : null}
              <BaziChart chart={previewChart} showHeader={false} expandDetails={false} referenceOnly />
            </section>
            <section data-result-section="06" aria-labelledby="bazi-title-06">
              <h2 id="bazi-title-06"><span className="zw-result-number">06</span>{copy.nextSteps}</h2>
              <div className="zw-result-actions">
                <button type="button" className="zw-flow-next" onClick={() => selectStep(3)}>{copy.ask}</button>
                <a href={readingUnlocked ? "#bazi-reading" : "#bazi-decision"}>{copy.full}</a>
                <button type="button" onClick={() => void handleChartAction("share")}>{copy.share}</button>
                <button type="button" onClick={() => void handleChartAction("copy")}>{copy.copyChart}</button>
              </div>
              <span role="status">{actionStatus}</span>
              <FreeSummaryEmail locale={locale} />
            </section>
          </div>
        ) : <p role="status">{locale === "en" ? "Your chart could not be shown. Edit your birth details to try again." : locale === "zh-Hans" ? "命盘暂时无法显示，请修改出生资料后重试。" : "命盤暫時無法顯示，請修改出生資料後重試。"}</p>}
        </div> : null}
      </section> : null}

      {showQuestion && questionOpen ? (
        <section id="question-stage" className="zhaowu-question-sheet zhaowu-question-stage" aria-labelledby="zhaowu-question-title">
          <div className="zhaowu-question-stage-head">
            <div>
              <p className="zhaowu-section-kicker">{copy.questionKicker}</p>
              <h2 id="zhaowu-question-title">{copy.questionTitle}</h2>
            </div>
            <button type="button" className="zhaowu-question-birth-edit" onClick={() => { setDetailsOpen(true); setError(null); }}>{copy.editBirth}</button>
          </div>
          <label htmlFor="analysis-question" className="zhaowu-question-label">{copy.questionLabel}</label>
          <div className="zhaowu-quick-prompts" data-quick-prompts>
            <span className="zhaowu-quick-prompts-label">{copy.quickPromptsLabel}</span>
            <div className="zhaowu-quick-prompts-list">
              {copy.quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="zhaowu-quick-prompt-chip"
                  onClick={() => { setQuestion(prompt); document.getElementById("analysis-question")?.focus(); }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="analysis-question"
            value={question}
            maxLength={400}
            rows={5}
            required
            autoFocus={false}
            aria-invalid={Boolean(fieldErrors.question) || undefined}
            aria-describedby={fieldErrors.question ? "analysis-question-error" : undefined}
            placeholder={copy.questionPlaceholder}
            onChange={(event) => {
              setQuestion(event.target.value);
              clearFieldError("question");
            }}
          />
          {fieldErrors.question ? <p id="analysis-question-error" className="zhaowu-field-error">{fieldErrors.question}</p> : null}
          <BirthDataNotice locale={locale} variant="question" />
          <div className="zhaowu-question-meta">
            <span>{rememberedRecord ? formatSharedBirthRecord(rememberedRecord, locale) : ""}</span>
            <span>{question.length}/400</span>
          </div>
        </section>
      ) : null}

      {error ? <p role="alert" className="zhaowu-analysis-error">{error}</p> : null}
      {showQuestion && questionOpen ? (
        <div className="zhaowu-analysis-submit-wrap" data-analysis-stage="question">
          <button type="submit" disabled={busy}>{busy ? copy.analysing : copy.analyze}</button>
        </div>
      ) : null}
    </form>
  );
}
