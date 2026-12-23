import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { signOut } from "@/lib/auth/client";
import {
  deleteReportRecord,
  getReportRecord,
  listOwnerReportPage,
  type ReportListRecord,
  type ReportRecord,
} from "@/lib/bridge/supabase-rest";
import { useI18n, type Locale } from "@/lib/i18n";
import { customerCopy, customerDocument } from "@/lib/report/customer-copy";
import { composeFocusedReport } from "@/lib/report/focused-report";
import type { ReportSection } from "@/lib/report/focused-report";
import { CharacterPanel } from "@/components/character-panel";
import { foodPreferenceAnswer } from "@/lib/report/food-preference-answer";
import { ConsoleOverview, type OverviewTarget } from "@/components/owner/console-overview";
import { ReportEditor } from "@/components/owner/report-editor";

const PromoPanel = lazy(() => import("@/components/owner/promo-panel").then((m) => ({ default: m.PromoPanel })));
const OwnerThemeSkinsManager = lazy(() => import("@/components/owner-theme-skins-manager").then((m) => ({ default: m.OwnerThemeSkinsManager })));
const OwnerDevicesManager = lazy(() => import("@/components/owner-devices-manager").then((m) => ({ default: m.OwnerDevicesManager })));

type ConsoleView = "overview" | "reports" | "music" | "settings";
type ReportsSubTab = "reports" | "promo";
type SettingsSubTab = "themes" | "devices";

const CONSOLE_VIEWS: ConsoleView[] = ["overview", "reports", "music", "settings"];

function resolveLegacyConsoleView(requested: string | null): {
  view: ConsoleView;
  reportsSub?: ReportsSubTab;
  settingsSub?: SettingsSubTab;
} {
  if (!requested) return { view: "overview" };
  if (requested === "promo") return { view: "reports", reportsSub: "promo" };
  if (requested === "themes") return { view: "settings", settingsSub: "themes" };
  if (requested === "devices") return { view: "settings", settingsSub: "devices" };
  if ((CONSOLE_VIEWS as string[]).includes(requested)) return { view: requested as ConsoleView };
  return { view: "overview" };
}

function initialConsoleState() {
  try {
    const requested = new URLSearchParams(window.location.search).get("view");
    return resolveLegacyConsoleView(requested);
  } catch {
    return { view: "overview" as ConsoleView };
  }
}

function consoleViewHref(view: ConsoleView): string {
  return view === "overview" ? "/account" : `/account?view=${encodeURIComponent(view)}`;
}

export const Route = createFileRoute("/account")({ component: AccountPage });

function tr(locale: Locale, hant: string, hans: string, en: string) {
  if (locale === "en") return en;
  return locale === "zh-Hans" ? hans : hant;
}

function reportLevel(row: Pick<ReportRecord, "status" | "payment_tier">, locale: Locale) {
  if (row.status === "full_ready" || row.payment_tier === "full") return tr(locale, "完整版", "完整版", "Full report");
  if (row.status === "report_ready") return tr(locale, "完整報告", "完整报告", "Full report");
  if (row.status === "engine_ready") return tr(locale, "基礎盤", "基础盘", "Base chart");
  if (row.status === "ready") return tr(locale, "已完成", "已完成", "Ready");
  return tr(locale, "待生成", "待生成", "Pending");
}

function reportQuestion(row: ReportRecord): string {
  return String(row.context?.question ?? row.alias ?? "");
}

function fullText(row: ReportRecord): string | null {
  if (!row.paid_report || typeof row.paid_report !== "object") return null;
  const text = (row.paid_report as Record<string, unknown>).text;
  return typeof text === "string" ? customerDocument(text) : null;
}

function storedReportSections(row: ReportRecord, locale: Locale): ReportSection[] {
  const food = foodPreferenceAnswer(reportQuestion(row), locale);
  if (food) {
    return food.detail.map((body, index) => ({
      sectionNo: index + 1,
      pageNo: index + 1,
      key: `food-${index + 1}` as ReportSection["key"],
      title: index === 0 ? tr(locale, "先從一餐開始", "先从一餐开始", "Start with one meal") : tr(locale, "實際選擇", "实际选择", "Practical choices"),
      body: [body],
      optional: false,
      evidence: { facts: [], conditions: [], limits: [], checks: [] },
    }));
  }
  const sources = [row.mother_draft, row.paid_report];
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    const record = source as Record<string, unknown>;
    const candidate = record.reportSections ?? record.sections ?? record.ninePages;
    if (!Array.isArray(candidate)) continue;
    return candidate.map((raw, index) => {
      const item = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
      const sectionNo = Number(item.sectionNo ?? item.pageNo ?? index + 1);
      return {
        sectionNo,
        pageNo: sectionNo,
        key: String(item.key ?? `legacy-${index}`) as ReportSection["key"],
        title: customerCopy(String(item.title ?? "完整报告")),
        body: Array.isArray(item.body) ? item.body.map((line) => customerCopy(String(line))).filter(Boolean) : [],
        optional: Boolean(item.optional),
        evidence: (item.evidence && typeof item.evidence === "object" ? item.evidence : {
          facts: [], conditions: [], limits: [], checks: [],
        }) as ReportSection["evidence"],
      };
    });
  }
  if (row.engine_snapshot?.chart && row.engine_snapshot?.reading) {
    try { return composeFocusedReport(row.engine_snapshot); } catch { /* Preserve legacy fallback. */ }
  }
  return [];
}

function statusPill(ok: boolean, label: string, pendingLabel: string) {
  return {
    label: ok ? label : pendingLabel,
    className: ok
      ? "border-emerald-700/25 bg-emerald-700/5 text-emerald-800"
      : "border-line bg-paper/55 text-ink-mute",
  };
}

function AccountPage() {
  const { t, locale } = useI18n();
  const { user, session, isPending } = useCurrentUserState();
  const [initial] = useState(initialConsoleState);
  const [consoleView, setConsoleView] = useState<ConsoleView>(initial.view);
  const [reportsSub, setReportsSub] = useState<ReportsSubTab>(initial.reportsSub ?? "reports");
  const [settingsSub, setSettingsSub] = useState<SettingsSubTab>(initial.settingsSub ?? "themes");
  const [visitedViews, setVisitedViews] = useState<Set<ConsoleView>>(() => new Set([initial.view, "reports"]));
  const [refreshToken, setRefreshToken] = useState(0);

  function selectConsoleView(view: ConsoleView) {
    setConsoleView(view);
    setVisitedViews((previous) => new Set([...previous, view]));
    const href = consoleViewHref(view);
    if (`${window.location.pathname}${window.location.search}` !== href) {
      window.history.pushState(window.history.state, "", href);
    }
  }

  useEffect(() => {
    const restoreViewFromUrl = () => {
      const next = initialConsoleState();
      setConsoleView(next.view);
      if (next.reportsSub) setReportsSub(next.reportsSub);
      if (next.settingsSub) setSettingsSub(next.settingsSub);
      setVisitedViews((previous) => new Set([...previous, next.view]));
    };
    window.addEventListener("popstate", restoreViewFromUrl);
    return () => window.removeEventListener("popstate", restoreViewFromUrl);
  }, []);

  const [rows, setRows] = useState<ReportListRecord[]>([]);
  const [details, setDetails] = useState<Record<string, ReportRecord | null>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [moreBusy, setMoreBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(true);
  const [refreshBusy, setRefreshBusy] = useState(false);
  const [detailBusyId, setDetailBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportMessages, setReportMessages] = useState<Record<string, string>>({});
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);

  const c = useMemo(() => ({
    ownerTitle: tr(locale, "昭梧後台", "昭梧后台", "Zhaowu console"),
    reportsReadError: tr(locale, "報告讀取失敗。", "报告读取失败。", "Could not load reports."),
    reportReadError: tr(locale, "單筆報告讀取失敗。", "单笔报告读取失败。", "Could not load this report."),
    refreshAll: tr(locale, "刷新", "刷新", "Refresh"),
    refreshing: tr(locale, "刷新中…", "刷新中…", "Refreshing…"),
    refreshOne: tr(locale, "刷新這筆", "刷新这笔", "Refresh"),
    customerReports: tr(locale, "客戶報告", "客户报告", "Customer reports"),
    visitorChart: tr(locale, "訪客命盤", "访客命盘", "Visitor chart"),
    search: tr(locale, "搜尋 Email / 問題", "搜索 Email / 问题", "Search email / question"),
    empty: tr(locale, "目前沒有已上傳的報告。", "目前没有已上传的报告。", "No uploaded reports yet."),
    open: tr(locale, "閱讀完整報告", "阅读完整报告", "Read full report"),
    collapse: tr(locale, "收起", "收起", "Collapse"),
    noEmail: tr(locale, "未綁 Email", "未绑定 Email", "No email linked"),
    reportFallback: tr(locale, "昭梧報告", "昭梧报告", "Zhaowu report"),
    chartSummary: tr(locale, "命盤摘要", "命盘摘要", "Chart summary"),
    dayMaster: tr(locale, "日主", "日主", "Day Master"),
    monthCommand: tr(locale, "月令", "月令", "Month command"),
    finalSource: tr(locale, "保存版本", "保存版本", "Saved version"),
    chartDone: tr(locale, "命盤完成", "命盘完成", "Chart ready"),
    chartPending: tr(locale, "命盤待生成", "命盘待生成", "Chart pending"),
    answerDone: tr(locale, "最終答案完成", "最终答案完成", "Final answer ready"),
    answerPending: tr(locale, "最終答案待保存", "最终答案待保存", "Final answer pending"),
    reportDone: tr(locale, "完整報告完成", "完整报告完成", "Full report ready"),
    reportPending: tr(locale, "完整報告待生成", "完整报告待生成", "Full report pending"),
    fullReport: tr(locale, "完整報告", "完整报告", "Full report"),
    noReadable: tr(locale, "這筆記錄尚未保存最終可讀內容。", "这笔记录尚未保存最终可读内容。", "This record does not yet contain a saved final result."),
    copyAnswer: tr(locale, "複製最終答案", "复制最终答案", "Copy final answer"),
    copied: tr(locale, "最終答案已複製。", "最终答案已复制。", "Final answer copied."),
    deleteRecordConfirm: tr(locale, "刪除這筆報告？", "删除这笔报告？", "Delete this report?"),
    deleteRecord: tr(locale, "刪除記錄", "删除记录", "Delete record"),
    select: tr(locale, "選取", "选择", "Select"),
    selectedOne: tr(locale, "已選", "已选", "Selected"),
    batchManage: tr(locale, "批次管理", "批次管理", "Bulk actions"),
    selected: (n: number) => tr(locale, `已選 ${n} 筆`, `已选 ${n} 笔`, `${n} selected`),
    selectAllShown: tr(locale, "全選目前結果", "全选当前结果", "Select all results"),
    clearSelection: tr(locale, "清除選取", "清除选择", "Clear"),
    deleteSelected: tr(locale, "批次刪除", "批量删除", "Delete selected"),
    batchDeleteReportsConfirm: (n: number) => tr(locale, `刪除已選的 ${n} 筆報告？此操作不可復原。`, `删除已选的 ${n} 笔报告？此操作不可恢复。`, `Delete ${n} selected reports? This cannot be undone.`),
    batchReportsDeleted: (n: number) => tr(locale, `已刪除 ${n} 筆報告。`, `已删除 ${n} 笔报告。`, `Deleted ${n} reports.`),
    updateFailed: tr(locale, "更新失敗。", "更新失败。", "Update failed."),
    updated: tr(locale, "更新", "更新", "Updated"),
    manageActions: tr(locale, "管理操作", "管理操作", "Manage actions"),
  }), [locale]);

  async function loadReports() {
    if (!session || !user?.isOwner) {
      setRows([]);
      setBusy(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const page = await listOwnerReportPage();
      const nextRows = page.items;
      setNextOffset(page?.nextOffset ?? null);
      setRows(nextRows);
      const ids = new Set(nextRows.map((row) => row.id));
      setSelectedReportIds((current) => current.filter((id) => ids.has(id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : c.reportsReadError);
    } finally {
      setBusy(false);
    }
  }

  async function loadMoreReports() {
    if (nextOffset === null || moreBusy || !user?.isOwner) return;
    setMoreBusy(true);
    try {
      const page = await listOwnerReportPage(nextOffset);
      setRows((previous) => [...previous, ...page.items.filter((row) => !previous.some((old) => old.id === row.id))]);
      setNextOffset(page.nextOffset);
    } catch (err) {
      setError(err instanceof Error ? err.message : c.reportsReadError);
    } finally {
      setMoreBusy(false);
    }
  }

  async function refreshDetail(id: string, silent = false) {
    if (!session || !user?.isOwner) return null;
    setDetailBusyId(id);
    if (!silent) setReportMessages((prev) => ({ ...prev, [id]: "" }));
    try {
      const detail = await getReportRecord(session, id);
      setDetails((prev) => ({ ...prev, [id]: detail }));
      return detail;
    } catch (err) {
      const message = err instanceof Error ? err.message : c.reportReadError;
      setReportMessages((prev) => ({ ...prev, [id]: message }));
      setDetails((prev) => ({ ...prev, [id]: null }));
      return null;
    } finally {
      setDetailBusyId(null);
    }
  }

  async function refreshAll() {
    if (!session || !user?.isOwner) return;
    setRefreshBusy(true);
    setError(null);
    setRefreshToken((n) => n + 1);
    try {
      await loadReports();
      if (openId) await refreshDetail(openId, true);
    } finally {
      setRefreshBusy(false);
    }
  }

  useEffect(() => {
    void loadReports();
  }, [session?.access_token, user?.isOwner]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => [r.alias, r.user_email, r.context?.question].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [query, rows]);

  async function toggleReport(row: ReportListRecord) {
    if (openId === row.id) {
      setOpenId(null);
      return;
    }
    setOpenId(row.id);
    await refreshDetail(row.id);
  }

  async function copyFinalAnswer(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setReportMessages((prev) => ({ ...prev, [id]: c.copied }));
    } catch {
      setReportMessages((prev) => ({ ...prev, [id]: c.updateFailed }));
    }
  }

  async function deleteSelectedReports() {
    if (!session || !user?.isOwner || refreshBusy || !selectedReportIds.length || !window.confirm(c.batchDeleteReportsConfirm(selectedReportIds.length))) return;
    setRefreshBusy(true);
    setError(null);
    try {
      const ids = [...selectedReportIds];
      for (const id of ids) await deleteReportRecord(session, id);
      setSelectedReportIds([]);
      if (openId && ids.includes(openId)) setOpenId(null);
      setDetails((prev) => {
        const next = { ...prev };
        ids.forEach((id) => delete next[id]);
        return next;
      });
      await loadReports();
      setError(c.batchReportsDeleted(ids.length));
    } catch (err) {
      setError(err instanceof Error ? err.message : c.updateFailed);
    } finally {
      setRefreshBusy(false);
    }
  }

  if (isPending) return <div className="mx-auto h-52 max-w-xl animate-pulse rounded-xl bg-cream/70" />;

  if (!user?.isOwner) return <div className="mx-auto h-52 max-w-xl animate-pulse rounded-xl bg-cream/70" />;

  if (!session) {
    return (
      <main className="mx-auto max-w-3xl space-y-5" data-owner-independent-console>
        <section className="seal-border rounded-[1.35rem] bg-cream/95 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.22em] text-cinnabar">OWNER CONSOLE</p>
              <h1 className="mt-1 font-display text-3xl">{c.ownerTitle}</h1>
            </div>
            <button type="button" onClick={() => void signOut()} className="shrink-0 rounded-full border border-line bg-paper/70 px-4 py-2 text-xs text-ink-soft">
              {tr(locale, "登出", "登出", "Sign out")}
            </button>
          </div>
        </section>
      </main>
    );
  }

  const primaryTabs: [ConsoleView, string][] = [
    ["overview", tr(locale, "站況", "站况", "Status")],
    ["reports", tr(locale, "報告與優惠", "报告与优惠", "Reports")],
    ["music", tr(locale, "背景音樂", "背景音乐", "Music")],
    ["settings", tr(locale, "外觀與安全", "外观与安全", "Settings")],
  ];

  return (
    <main className="mx-auto max-w-2xl space-y-4 pb-10" data-owner-console="true" data-owner-console-minimal="true">
      <header className="seal-border rounded-xl bg-cream/95 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-cinnabar">OWNER CONSOLE</p>
            <h1 className="mt-0.5 font-display text-2xl sm:text-3xl">{c.ownerTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={refreshBusy}
              onClick={() => void refreshAll()}
              className="min-h-10 shrink-0 whitespace-nowrap rounded-full border border-line bg-paper/70 px-3.5 text-xs text-ink-soft disabled:opacity-50"
            >
              {refreshBusy ? c.refreshing : c.refreshAll}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="min-h-10 shrink-0 whitespace-nowrap rounded-full border border-line bg-paper/70 px-3.5 text-xs text-ink-soft"
            >
              {tr(locale, "登出", "登出", "Sign out")}
            </button>
          </div>
        </div>

        <nav className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={tr(locale, "後台主要分類", "后台主要分类", "Console sections")}>
          {primaryTabs.map(([view, label]) => (
            <a
              key={view}
              id={`console-tab-${view}`}
              href={consoleViewHref(view)}
              aria-current={consoleView === view ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                selectConsoleView(view);
              }}
              className={`flex min-h-11 items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-medium transition ${
                consoleView === view
                  ? "border-wood bg-wood text-cream"
                  : "border-line bg-paper/60 text-ink-soft hover:border-wood/50"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <div id="console-panel-overview" role="region" aria-labelledby="console-tab-overview" hidden={consoleView !== "overview"}>
        <ConsoleOverview
          locale={locale}
          reports={rows}
          hasMoreReports={nextOffset !== null}
          reportsLoading={busy}
          refreshToken={refreshToken}
          onNavigate={(target: OverviewTarget) => selectConsoleView(target)}
        />
      </div>

      <div id="console-panel-reports" role="region" aria-labelledby="console-tab-reports" hidden={consoleView !== "reports"} className="space-y-4">
        <div className="flex gap-2" role="tablist" aria-label={tr(locale, "營運分項", "运营分项", "Operations")}>
          <button
            type="button"
            role="tab"
            aria-selected={reportsSub === "reports"}
            onClick={() => setReportsSub("reports")}
            className={`min-h-10 flex-1 rounded-full border px-4 text-sm font-medium ${
              reportsSub === "reports" ? "border-wood bg-wood text-cream" : "border-line bg-cream/90 text-ink-soft"
            }`}
          >
            {tr(locale, "客戶報告", "客户报告", "Reports")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reportsSub === "promo"}
            onClick={() => setReportsSub("promo")}
            className={`min-h-10 flex-1 rounded-full border px-4 text-sm font-medium ${
              reportsSub === "promo" ? "border-wood bg-wood text-cream" : "border-line bg-cream/90 text-ink-soft"
            }`}
          >
            {tr(locale, "優惠碼", "优惠码", "Promo codes")}
          </button>
        </div>

        {reportsSub === "promo" ? (
          <Suspense fallback={<p role="status" className="p-5 text-sm text-ink-mute">{tr(locale, "載入優惠碼…", "加载优惠码…", "Loading promo codes…")}</p>}>
            <PromoPanel />
          </Suspense>
        ) : (
          <section className="seal-border rounded-xl bg-cream/95 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] tracking-[0.22em] text-cinnabar">REPORTS</p>
                <h2 className="mt-1 font-display text-xl">{c.customerReports}</h2>
              </div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-10 w-full rounded-full border border-line bg-cream px-4 text-sm outline-none focus:border-cinnabar sm:w-56"
                placeholder={c.search}
              />
            </div>

            <details className="mt-2">
              <summary className="min-h-11 cursor-pointer py-2 text-sm text-ink-soft">{c.batchManage} ＋</summary>
              <div data-owner-bulk-toolbar="reports" className="mt-2 flex flex-wrap items-center gap-1.5 border-y border-line/70 py-2.5">
                <span className="mr-auto font-display text-sm text-ink">{selectedReportIds.length ? c.selected(selectedReportIds.length) : c.batchManage}</span>
                <button type="button" disabled={refreshBusy || !filtered.length} className="min-h-9 rounded-full border border-line bg-paper/55 px-3 text-[11px] text-ink-soft disabled:opacity-35" onClick={() => setSelectedReportIds(filtered.map((row) => row.id))}>{c.selectAllShown}</button>
                <button type="button" disabled={refreshBusy || !selectedReportIds.length} className="min-h-9 rounded-full border border-line bg-paper/55 px-3 text-[11px] text-ink-soft disabled:opacity-35" onClick={() => setSelectedReportIds([])}>{c.clearSelection}</button>
                <button type="button" disabled={refreshBusy || !selectedReportIds.length} className="min-h-9 rounded-full bg-cinnabar px-3 text-[11px] text-cream disabled:opacity-35" onClick={() => void deleteSelectedReports()}>{c.deleteSelected}</button>
              </div>
            </details>

            {busy ? <div className="mt-4 h-20 animate-pulse rounded-lg bg-paper-deep" /> : null}
            {error ? <p className="mt-4 rounded-md border border-cinnabar/30 bg-cinnabar/5 px-4 py-3 text-sm text-cinnabar-deep">{error}</p> : null}
            {!busy && !filtered.length ? <p className="mt-4 text-sm leading-7 text-ink-mute">{c.empty}</p> : null}

            <div className="mt-4 space-y-3">
              {filtered.map((row) => {
                const open = openId === row.id;
                const detail = details[row.id] ?? null;
                const snapshot = detail?.engine_snapshot ?? null;
                const question = detail ? reportQuestion(detail) : String(row.context?.question ?? row.alias ?? "");
                const food = foodPreferenceAnswer(question, locale);
                const sections = detail ? storedReportSections(detail, locale) : [];
                const text = detail && !food ? fullText(detail) : null;
                const savedAnswer = sections[0]?.body?.[0] || null;
                const fallbackAnswer = snapshot?.reading?.directAnswer ? customerCopy(snapshot.reading.directAnswer) : null;
                const displayAnswer = food?.answer ?? savedAnswer ?? fallbackAnswer;
                const chartState = statusPill(Boolean(snapshot?.chart), c.chartDone, c.chartPending);
                const answerState = statusPill(Boolean(displayAnswer), c.answerDone, c.answerPending);
                const reportState = statusPill(food ? sections.length >= 3 : sections.length >= 4 || Boolean(text), c.reportDone, c.reportPending);
                const rowBusy = detailBusyId === row.id;

                return (
                  <article key={row.id} data-owner-selectable-file="report" className={`relative rounded-xl border bg-paper/35 p-3.5 ${selectedReportIds.includes(row.id) ? "border-wood/45 ring-1 ring-wood/15" : "border-line"}`}>
                    <button
                      type="button"
                      aria-pressed={selectedReportIds.includes(row.id)}
                      onClick={() => setSelectedReportIds((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])}
                      className={`absolute left-2 top-2 inline-flex min-h-9 items-center justify-center rounded-full border px-2.5 text-[10px] font-medium ${selectedReportIds.includes(row.id) ? "border-wood bg-wood text-cream" : "border-line bg-cream/95 text-ink-soft"}`}
                      aria-label={`${c.select} ${row.alias || c.reportFallback}`}
                    >
                      {selectedReportIds.includes(row.id) ? `✓ ${c.selectedOne}` : c.select}
                    </button>
                    <div className="pl-16 text-left">
                      <h3 className="font-display text-lg font-semibold break-words">{row.alias || String(row.context?.question ?? c.reportFallback)}</h3>
                      <p className="truncate text-xs text-cinnabar">{row.user_email || c.noEmail}</p>
                      <p className="mt-1 text-xs text-ink-mute">{new Date(row.created_at).toLocaleString(locale === "en" ? "en-AU" : locale === "zh-Hans" ? "zh-CN" : "zh-TW")} · {row.record_kind === "visitor_chart" ? c.visitorChart : reportLevel(row, locale)}</p>
                      <p className="mt-1 text-[11px] text-ink-mute">{c.updated} {new Date(row.updated_at).toLocaleString(locale === "en" ? "en-AU" : locale === "zh-Hans" ? "zh-CN" : "zh-TW")}</p>
                    </div>

                    <div data-report-primary-actions className="mt-3 flex flex-wrap justify-center gap-2">
                      <button type="button" onClick={() => void toggleReport(row)} className="rounded-full border border-line bg-cream px-4 py-2 text-sm text-ink-soft">{open ? c.collapse : c.open}</button>
                      <button type="button" disabled={rowBusy} onClick={() => void refreshDetail(row.id)} className="rounded-full border border-line bg-paper/70 px-4 py-2 text-sm text-ink-soft disabled:opacity-50">
                        {detailBusyId === row.id ? c.refreshing : c.refreshOne}
                      </button>
                    </div>

                    {open ? (
                      <div className="mt-4 border-t border-line pt-4 text-sm leading-7 text-ink-soft">
                        {detailBusyId === row.id ? <div className="h-28 animate-pulse rounded-lg bg-paper-deep" /> : null}
                        {detailBusyId !== row.id && detail ? (
                          <>
                            <div className="mb-4 rounded-lg border border-line bg-cream/70 p-3">
                              <p className="text-[11px] tracking-[0.18em] text-cinnabar">{c.finalSource}</p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {[chartState, answerState, reportState].map((s) => <span key={s.label} className={`rounded-full border px-2.5 py-1 text-[11px] ${s.className}`}>{s.label}</span>)}
                              </div>
                            </div>

                            {snapshot?.chart ? (
                              <div className="mb-4 rounded-md bg-cream/70 p-3">
                                <p className="text-xs tracking-[0.18em] text-cinnabar">{c.chartSummary}</p>
                                <p className="mt-2">{c.dayMaster} {snapshot.chart.dayMaster}{snapshot.chart.dayMasterElement} · {c.monthCommand} {snapshot.chart.monthBranch}</p>
                                <p>{snapshot.chart.pillars.map((p) => p.ganZhi).join("　")}</p>
                                {detail.context?.source === "visitor-chart" ? <p className="mt-2 break-words">{tr(locale, "出生資料", "出生资料", "Birth details")}: {String(detail.context.birth_datetime ?? "")} · {String(detail.context.gender ?? "")} · {String(detail.context.birthplace ?? "")}<br />{tr(locale, "真太陽時", "真太阳时", "True solar time")}: {String(detail.context.true_solar_time ?? "—")} · {tr(locale, "語言", "语言", "Language")}: {String(detail.context.language ?? "")}</p> : null}
                                {displayAnswer ? <p className="mt-3 font-medium text-ink">{displayAnswer}</p> : null}
                              </div>
                            ) : displayAnswer ? <p className="mb-4 font-medium text-ink">{displayAnswer}</p> : null}

                            <details data-report-secondary-actions className="mb-5 rounded-lg border border-line bg-paper/50 p-3">
                              <summary className="cursor-pointer list-none text-center text-xs font-medium text-ink-soft [&::-webkit-details-marker]:hidden">{c.manageActions} ＋</summary>
                              <div className="mt-3 flex flex-wrap justify-center gap-2 border-t border-line/70 pt-3">
                                {displayAnswer ? <button type="button" className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs text-ink-soft" onClick={() => void copyFinalAnswer(row.id, displayAnswer)}>{c.copyAnswer}</button> : null}
                                <button type="button" className="rounded-full px-3 py-1.5 text-xs text-cinnabar" onClick={async () => {
                                  if (!window.confirm(c.deleteRecordConfirm)) return;
                                  await deleteReportRecord(session, row.id);
                                  setOpenId(null);
                                  setDetails((prev) => { const next = { ...prev }; delete next[row.id]; return next; });
                                  await loadReports();
                                }}>{c.deleteRecord}</button>
                              </div>
                            </details>

                            {reportMessages[row.id] ? <p className="mb-4 rounded-md border border-line bg-cream/70 px-3 py-2 text-xs text-cinnabar">{reportMessages[row.id]}</p> : null}

                            {!food ? <ReportEditor reportId={row.id} sections={sections} onChanged={() => refreshDetail(row.id, true)} /> : null}

                            {sections.length ? (
                              <div className="space-y-4">
                                {sections.map((section, index) => (
                                  <details key={`${row.id}-${section.key}-${index}`} className="zw-record-section border-t border-line/70">
                                    <summary>{section.title || c.fullReport}</summary>
                                    {(section.body ?? []).map((line, j) => <p key={j} className="mt-1">{customerCopy(line)}</p>)}
                                  </details>
                                ))}
                              </div>
                            ) : text ? <div className="whitespace-pre-wrap">{text}</div> : !displayAnswer ? <p className="text-ink-mute">{c.noReadable}</p> : null}

                            {snapshot?.chart ? <div className="mt-5"><CharacterPanel chart={snapshot.chart} /></div> : null}
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
            {nextOffset !== null ? (
              <button type="button" disabled={moreBusy} className="mt-5 min-h-11 rounded-full border border-line px-5 text-sm" onClick={() => void loadMoreReports()}>
                {moreBusy ? c.refreshing : tr(locale, "載入更早的報告", "加载更早的报告", "Load older reports")}
              </button>
            ) : null}
          </section>
        )}
      </div>

      <div id="console-panel-music" role="region" aria-labelledby="console-tab-music" hidden={consoleView !== "music"}>
        <section className="seal-border rounded-xl bg-cream/95 p-5 sm:p-6">
          <p className="text-[11px] tracking-[0.22em] text-cinnabar">AUDIO</p>
          <h2 className="mt-1 font-display text-xl text-ink">{tr(locale, "網站背景音樂", "网站背景音乐", "Website music")}</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">{tr(locale,
            "點選下方即可上傳、試聽、啟用、改名或刪除背景音樂。",
            "点击下方即可上传、试听、启用、改名或删除背景音乐。",
            "Upload, preview, activate, rename or remove background music below.")}</p>
          <div data-owner-music-slot />
        </section>
      </div>

      <div id="console-panel-settings" role="region" aria-labelledby="console-tab-settings" hidden={consoleView !== "settings"} className="space-y-4">
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-cream p-4 text-ink sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-wood">{tr(locale, "站主密碼", "站主密码", "Owner password")}</h3>
            <p className="text-sm leading-6 text-ink-soft">{tr(locale, "Face ID 登入後設定新密碼，之後可用帳號密碼登入，不必只靠 Face ID。", "Face ID 登录后设置新密码，之后可用账号密码登录，不必只靠 Face ID。", "Set a new password after Face ID sign-in, then sign in with account and password instead of Face ID only.")}</p>
          </div>
          <Link
            to="/owner-password"
            className="flex min-h-11 w-full shrink-0 items-center justify-center rounded-full bg-wood px-6 py-2.5 font-medium text-cream hover:opacity-95 sm:w-auto"
          >
            {tr(locale, "設定站主密碼", "设置站主密码", "Set owner password")}
          </Link>
        </div>
        <div className="flex gap-2" role="tablist" aria-label={tr(locale, "設定分項", "设置分项", "Settings")}>
          <button
            type="button"
            role="tab"
            aria-selected={settingsSub === "themes"}
            onClick={() => setSettingsSub("themes")}
            className={`min-h-10 flex-1 rounded-full border px-4 text-sm font-medium ${
              settingsSub === "themes" ? "border-wood bg-wood text-cream" : "border-line bg-cream/90 text-ink-soft"
            }`}
          >
            {tr(locale, "全站主題", "全站主题", "Site theme")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={settingsSub === "devices"}
            onClick={() => setSettingsSub("devices")}
            className={`min-h-10 flex-1 rounded-full border px-4 text-sm font-medium ${
              settingsSub === "devices" ? "border-wood bg-wood text-cream" : "border-line bg-cream/90 text-ink-soft"
            }`}
          >
            {tr(locale, "受信任裝置", "受信任设备", "Trusted devices")}
          </button>
        </div>

        {visitedViews.has("settings") ? (
          settingsSub === "themes" ? (
            <Suspense fallback={<p role="status" className="p-5 text-sm text-ink-mute">{tr(locale, "載入主題…", "加载主题…", "Loading themes…")}</p>}>
              <OwnerThemeSkinsManager locale={locale} />
            </Suspense>
          ) : (
            <Suspense fallback={<p role="status" className="p-5 text-sm text-ink-mute">{tr(locale, "載入裝置…", "加载设备…", "Loading devices…")}</p>}>
              <OwnerDevicesManager locale={locale} />
            </Suspense>
          )
        ) : null}
      </div>

      <Link to="/" className="inline-flex h-11 items-center rounded-full border border-line bg-cream px-5 text-sm text-ink">
        {t("backHome")}
      </Link>
    </main>
  );
}
