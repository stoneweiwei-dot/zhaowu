import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { ReportListRecord } from "@/lib/bridge/supabase-rest";
import type { Locale } from "@/lib/i18n";

export type OverviewTarget = "reports" | "music" | "settings";

type HealthSnapshot = {
  releaseSha: string | null;
  builtAt: string | null;
  doctorOk: boolean | null;
  engineVersion: string | null;
  instructionVersion: string | null;
  localStatus: string | null;
  activeMusic: string | null;
  trackCount: number | null;
  activeSkin: string | null;
  skinUpdatedAt: string | null;
  checkedAt: string | null;
  errors: string[];
};

const EMPTY_HEALTH: HealthSnapshot = {
  releaseSha: null,
  builtAt: null,
  doctorOk: null,
  engineVersion: null,
  instructionVersion: null,
  localStatus: null,
  activeMusic: null,
  trackCount: null,
  activeSkin: null,
  skinUpdatedAt: null,
  checkedAt: null,
  errors: [],
};

function tr(locale: Locale, hant: string, hans: string, en: string) {
  if (locale === "en") return en;
  return locale === "zh-Hans" ? hans : hant;
}

function formatSydneyTime(value: string | null, locale: Locale) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(locale === "en" ? "en-AU" : locale === "zh-Hans" ? "zh-CN" : "zh-TW", {
    timeZone: "Australia/Sydney",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

async function fetchJsonSafe(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function ConsoleOverview({
  locale = "zh-Hant",
  reports,
  hasMoreReports,
  reportsLoading,
  refreshToken = 0,
  onNavigate,
}: {
  locale?: Locale;
  reports: ReportListRecord[];
  hasMoreReports: boolean;
  reportsLoading: boolean;
  refreshToken?: number;
  onNavigate: (target: OverviewTarget) => void;
}) {
  const [health, setHealth] = useState<HealthSnapshot>(EMPTY_HEALTH);
  const [healthLoading, setHealthLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    const [release, doctor, music, skin] = await Promise.all([
      fetchJsonSafe("/release.json"),
      fetchJsonSafe("/api/zhaowu-doctor"),
      fetchJsonSafe("/api/owner-music"),
      fetchJsonSafe("/api/owner-data?view=site-skin"),
    ]);

    const errors: string[] = [];
    if (!release) errors.push("/release.json");
    if (!doctor) errors.push("/api/zhaowu-doctor");
    if (!music) errors.push("/api/owner-music");
    if (!skin) errors.push("/api/owner-data?view=site-skin");

    const local = doctor?.local && typeof doctor.local === "object"
      ? (doctor.local as Record<string, unknown>)
      : null;
    const activeTrack = music?.active && typeof music.active === "object"
      ? (music.active as Record<string, unknown>)
      : null;
    const tracks = Array.isArray(music?.tracks) ? music.tracks : null;

    setHealth({
      releaseSha: typeof release?.release === "string" ? release.release : (typeof doctor?.release === "string" ? doctor.release : null),
      builtAt: typeof release?.builtAt === "string" ? release.builtAt : null,
      doctorOk: typeof doctor?.ok === "boolean" ? doctor.ok : null,
      engineVersion: typeof local?.engineVersion === "string" ? local.engineVersion : null,
      instructionVersion: typeof local?.instructionVersion === "string" ? local.instructionVersion : null,
      localStatus: typeof local?.status === "string" ? local.status : null,
      activeMusic: typeof activeTrack?.name === "string" ? activeTrack.name : null,
      trackCount: tracks ? tracks.length : null,
      activeSkin: typeof skin?.skin === "string" ? skin.skin : null,
      skinUpdatedAt: typeof skin?.updatedAt === "string" ? skin.updatedAt : null,
      checkedAt: new Date().toISOString(),
      errors,
    });
    setHealthLoading(false);
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth, refreshToken]);

  const shortSha = health.releaseSha ? health.releaseSha.slice(0, 7) : "—";
  const statusOk = health.doctorOk === true;
  const statusLabel = healthLoading
    ? tr(locale, "檢測中…", "检测中…", "Checking…")
    : statusOk
      ? tr(locale, "正常運作", "正常运作", "Healthy")
      : tr(locale, "需留意", "需留意", "Check needed");

  return (
    <div className="space-y-4" data-console-overview data-admin-minimal="true">
      <section className="seal-border rounded-xl bg-cream/95 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.22em] text-cinnabar">SITE HEALTH</p>
            <h2 className="mt-1 font-display text-xl text-ink">{tr(locale, "站況與健康", "站况与健康", "Site status")}</h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              healthLoading
                ? "border-line bg-paper/70 text-ink-mute"
                : statusOk
                  ? "border-emerald-700/30 bg-emerald-700/10 text-emerald-800"
                  : "border-cinnabar/40 bg-cinnabar/10 text-cinnabar"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${healthLoading ? "bg-ink-mute" : statusOk ? "bg-emerald-700" : "bg-cinnabar"}`} />
            {statusLabel}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
          <div className="rounded-lg border border-line bg-paper/65 p-3">
            <dt className="text-[11px] text-ink-mute">{tr(locale, "線上版本", "线上版本", "Release")}</dt>
            <dd className="mt-1 font-mono text-base font-semibold text-ink" title={health.releaseSha ?? undefined}>{shortSha}</dd>
            <p className="mt-0.5 text-[11px] text-ink-mute">{formatSydneyTime(health.builtAt, locale)}</p>
          </div>
          <div className="rounded-lg border border-line bg-paper/65 p-3">
            <dt className="text-[11px] text-ink-mute">{tr(locale, "核心指令", "核心指令", "Core instruction")}</dt>
            <dd className="mt-1 font-display text-base font-semibold text-ink">{health.instructionVersion ?? "—"}</dd>
            <p className="mt-0.5 text-[11px] text-ink-mute">{tr(locale, "計算引擎", "计算引擎", "Calculation engine")} {health.engineVersion ?? "—"} · {health.localStatus ?? "—"}</p>
          </div>
        </dl>

        {health.errors.length > 0 ? (
          <p role="alert" className="mt-3 rounded-lg border border-cinnabar/30 bg-cinnabar/5 px-3 py-2 text-xs text-cinnabar">
            {tr(locale, "部分健康端點暫無回應：", "部分健康端点暂无响应：", "Unreachable endpoints: ")}{health.errors.join(", ")}
          </p>
        ) : null}

        <div className="mt-3 flex items-center justify-between text-xs text-ink-mute">
          <span>{tr(locale, "檢查時間（悉尼）：", "检查时间（悉尼）：", "Checked (Sydney): ")}{formatSydneyTime(health.checkedAt, locale)}</span>
          <button
            type="button"
            disabled={healthLoading}
            onClick={() => void loadHealth()}
            className="min-h-9 rounded-full border border-line bg-paper/70 px-3 text-xs text-ink-soft disabled:opacity-50"
          >
            {healthLoading ? tr(locale, "檢測中…", "检测中…", "Checking…") : tr(locale, "重新檢測", "重新检测", "Re-check")}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate("music")}
          className="seal-border flex min-h-24 flex-col items-start justify-between rounded-xl bg-cream/95 p-4 text-left transition hover:border-wood focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood"
        >
          <span className="text-[11px] tracking-[0.18em] text-cinnabar">{tr(locale, "背景音樂", "背景音乐", "MUSIC")}</span>
          <span className="mt-1.5 w-full truncate text-left font-display text-lg font-semibold text-ink">
            {health.activeMusic ?? tr(locale, "未啟用或讀取中", "未启用或读取中", "None / loading")}
          </span>
          <span className="mt-1 text-xs text-ink-mute">
            {health.trackCount !== null
              ? tr(locale, `曲庫共 ${health.trackCount} 首 · 點擊管理`, `曲库共 ${health.trackCount} 首 · 点击管理`, `${health.trackCount} tracks · manage`)
              : tr(locale, "點擊管理背景音樂", "点击管理背景音乐", "Manage music")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="seal-border flex min-h-24 flex-col items-start justify-between rounded-xl bg-cream/95 p-4 text-left transition hover:border-wood focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood"
        >
          <span className="text-[11px] tracking-[0.18em] text-cinnabar">{tr(locale, "全站主題", "全站主题", "THEME")}</span>
          <span className="mt-1.5 w-full truncate text-left font-display text-lg font-semibold text-ink">
            {health.activeSkin ?? tr(locale, "預設主題", "默认主题", "Default")}
          </span>
          <span className="mt-1 text-xs text-ink-mute">
            {health.skinUpdatedAt
              ? tr(locale, `更新於 ${formatSydneyTime(health.skinUpdatedAt, locale)} · 點擊切換`, `更新于 ${formatSydneyTime(health.skinUpdatedAt, locale)} · 点击切换`, `Updated ${formatSydneyTime(health.skinUpdatedAt, locale)} · change`)
              : tr(locale, "點擊切換主題與安全裝置", "点击切换主题与安全设备", "Theme & devices")}
          </span>
        </button>
      </section>

      <section className="seal-border rounded-xl bg-cream/95 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.22em] text-cinnabar">REPORTS · PROMO</p>
            <h2 className="mt-1 font-display text-xl text-ink">{tr(locale, "客戶報告與優惠", "客户报告与优惠", "Reports & promo")}</h2>
          </div>
          {!reportsLoading ? (
            <span className="font-display text-2xl font-semibold text-ink">
              {reports.length}{hasMoreReports ? "+" : ""}
              <span className="ml-1 text-xs font-normal text-ink-mute">{tr(locale, "筆", "笔", "")}</span>
            </span>
          ) : null}
        </div>

        {reportsLoading ? (
          <div className="mt-3 h-14 animate-pulse rounded-lg bg-paper-deep" />
        ) : (
          <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
            {reports.slice(0, 3).map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2 border-b border-line/60 pb-1.5 last:border-b-0 last:pb-0">
                <span className="truncate text-ink">{row.alias || String(row.context?.question ?? tr(locale, "昭梧報告", "昭梧报告", "Zhaowu report"))}</span>
                <span className="shrink-0 text-xs text-ink-mute">{formatSydneyTime(row.created_at, locale)}</span>
              </li>
            ))}
            {!reports.length ? (
              <li className="text-ink-mute">{tr(locale, "目前沒有已載入的報告。", "目前没有已加载的报告。", "No reports loaded yet.")}</li>
            ) : null}
          </ul>
        )}

        <button
          type="button"
          onClick={() => onNavigate("reports")}
          className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line bg-paper/70 px-4 text-sm text-ink"
        >
          {tr(locale, "開啟報告與優惠碼", "打开报告与优惠码", "Open reports & promo")}
        </button>
      </section>

      <p className="rounded-xl border border-line bg-cream/90 px-4 py-2.5 text-xs text-ink-soft">
        {tr(locale, "偶爾需要換首頁圖或影片？前往 ", "偶尔需要换首页图或视频？前往 ", "Need raw images or videos? Open ")}
        <Link to="/gallery" className="underline text-ink-soft">{tr(locale, "獨立素材庫", "独立素材库", "Media library")}</Link>
      </p>
    </div>
  );
}
