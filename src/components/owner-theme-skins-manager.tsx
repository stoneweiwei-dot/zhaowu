import { ReadingImageLightbox } from "@/components/reading-image-lightbox";
import { SEASONAL_AUTO_ID, seasonalState } from "@/lib/seasonal-skins";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import {
  MANUAL_THEME_FAMILIES,
  SEASONAL_SKINS,
  SYDNEY_SEASON_SKINS,
  skinById,
  sydneyClock,
  useSkin,
  refreshSharedSkin,
  type SkinDef,
} from "@/lib/theme-skins";

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

type ThemePreview = { src: string; alt: string };

function localName(locale: Locale, skin: SkinDef) {
  return locale === "en" ? skin.en : locale === "zh-Hans" ? skin.hans : skin.zh;
}

type ThemeRowProps = {
  locale: Locale;
  themeId: string;
  name: string;
  skin?: SkinDef;
  active: boolean;
  busy: boolean;
  saving: boolean;
  failed: boolean;
  allowed: boolean;
  onChoose: () => void;
  onAllow: (checked: boolean) => void;
  onPreview: (preview: ThemePreview) => void;
};

function ThemeRow({ locale, themeId, name, skin, active, busy, saving, failed, allowed, onChoose, onAllow, onPreview }: ThemeRowProps) {
  const action = saving ? tr(locale, "套用中…", "套用中…", "Applying…")
    : failed ? tr(locale, "失敗，重試", "失败，重试", "Failed, retry")
    : active ? tr(locale, "使用中", "使用中", "In use")
    : tr(locale, "套用", "套用", "Apply");
  const previewLabel = tr(locale, "查看原畫", "查看原画", "View original artwork");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b border-line py-2 sm:gap-4" data-owner-theme-card={themeId}>
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {skin && (
          <button type="button" onClick={() => onPreview({ src: skin.hero, alt: name })} className="min-h-11 w-10 shrink-0 sm:w-16" aria-label={`${name} · ${previewLabel}`}>
            <img src={skin.hero} alt="" loading="lazy" className="h-11 w-full object-cover" style={{ objectPosition: skin.focus }} />
          </button>
        )}
        <span className="min-w-0 font-medium" id={`theme-name-${themeId}`} data-theme-name>{name}</span>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={allowed} disabled={busy} onChange={event => onAllow(event.target.checked)}
          aria-label={`${name} · ${tr(locale, "訪客可選", "访客可选", "Allow visitors")}`} />
        {tr(locale, "訪客可選", "访客可选", "Allow visitors")}
      </label>
      <button type="button" disabled={active || busy} aria-busy={saving} aria-pressed={active} onClick={onChoose}
        className="min-h-11 rounded-full border border-line px-2 text-sm disabled:opacity-70 sm:px-4"
        aria-describedby={`theme-name-${themeId}`}>
        {action}
      </button>
    </div>
  );
}

export function OwnerThemeSkinsManager({ locale }: { locale: Locale }) {
  const { publishedDefault: id, visitorSkins, policyReady, policyLoadFailed, apply } = useSkin();
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; allowed?: string[] } | null>(null);
  const [reloading, setReloading] = useState(false);
  const [draftAllowed, setDraftAllowed] = useState<string[] | null>(null);
  const allowQueueRef = useRef<Promise<void>>(Promise.resolve());
  const latestAllowedRef = useRef<string[]>(visitorSkins);
  const saving = pending !== null;
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [preview, setPreview] = useState<ThemePreview | null>(null);
  const current = skinById(id);
  const currentSolar = seasonalState();
  const clock = sydneyClock();
  const effectiveAllowed = draftAllowed ?? visitorSkins;

  useEffect(() => {
    if (draftAllowed === null) latestAllowedRef.current = visitorSkins;
  }, [visitorSkins, draftAllowed]);

  useEffect(() => {
    if (!policyReady) void refreshSharedSkin();
  }, [policyReady]);

  const choose = async (next: string, rawAllowed?: string[]) => {
    if (!policyReady) return;
    if (rawAllowed === undefined && saving) return;
    const allowed = rawAllowed ? Array.from(new Set(rawAllowed)) : undefined;
    setPending(next);
    setFailed(null);
    setError("");
    setSuccess("");
    try {
      await apply(next, allowed);
      setSuccess(tr(locale, "已同步給所有訪客。", "已同步给所有访客。", "Published for all visitors."));
    } catch (cause) {
      setFailed({ id: next, allowed });
      const timedOut = cause instanceof Error && cause.name === "TimeoutError";
      const authExpired = cause instanceof Error && cause.name === "OwnerAuthError";
      setError(timedOut
        ? tr(locale, "套用逾時，未能確認儲存。", "套用超时，未能确认保存。", "The request timed out before confirmation.")
        : authExpired
        ? tr(locale, "站主登入已失效，請重新登入後再試。", "站主登录已失效，请重新登录后再试。", "Owner session expired. Please sign in again and retry.")
        : cause instanceof Error && cause.message
        ? cause.message
        : tr(locale, "無法確認儲存，請重試。", "无法确认保存，请重试。", "Could not confirm publication. Please retry."));
      throw cause;
    } finally {
      setPending(null);
    }
  };

  const toggleVisitorSkin = (themeId: string, checked: boolean) => {
    if (!policyReady) return;
    const base = latestAllowedRef.current;
    const nextAllowed = checked
      ? Array.from(new Set([...base, themeId]))
      : base.filter(value => value !== themeId);
    latestAllowedRef.current = nextAllowed;
    setDraftAllowed(nextAllowed);
    allowQueueRef.current = allowQueueRef.current.then(async () => {
      try {
        await choose(id, latestAllowedRef.current);
      } catch {
        latestAllowedRef.current = visitorSkins;
      } finally {
        setDraftAllowed(null);
      }
    });
  };

  const autoName = tr(locale, "七十二候・自動", "七十二候・自动", "Automatic pentads");
  const plainName = tr(locale, "素紙", "素纸", "Plain paper");
  const skinLabel = (skinId: string) => {
    if (skinId === SEASONAL_AUTO_ID) return autoName;
    if (skinId === "none") return plainName;
    const found = skinById(skinId);
    return found ? localName(locale, found) : skinId;
  };
  const row = (themeId: string, name: string, skin?: SkinDef) => (
    <ThemeRow key={themeId} locale={locale} themeId={themeId} name={name} skin={skin}
      active={id === themeId} busy={!policyReady} saving={pending === themeId}
      failed={failed?.id === themeId && !failed.allowed} allowed={effectiveAllowed.includes(themeId)}
      onChoose={() => void choose(themeId).catch(() => undefined)} onPreview={setPreview}
      onAllow={checked => toggleVisitorSkin(themeId, checked)} />
  );

  return (
    <section className="px-2 py-4 sm:px-5" data-owner-theme-skins>
      <h2 className="font-display text-2xl">{tr(locale, "主題管理", "主题管理", "Theme manager")}</h2>
      <p className="mt-2 text-sm text-ink-soft">
        {tr(locale, "目前全站", "目前全站", "Live across the site")} · {id === SEASONAL_AUTO_ID ? autoName : current ? localName(locale, current) : plainName}
      </p>

      {policyReady ? (
        <div className="mt-3 rounded-lg border border-line px-3 py-2.5 text-sm" data-owner-visitor-summary>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">
              {tr(locale, `已開放訪客切換（${effectiveAllowed.length}）`, `已开放访客切换（${effectiveAllowed.length}）`, `Visitor-selectable themes (${effectiveAllowed.length})`)}
            </span>
            {effectiveAllowed.length > 0 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void choose(id, []).catch(() => undefined)}
                className="min-h-9 rounded-full border border-line px-3 text-xs"
              >
                {tr(locale, "全部關閉", "全部关闭", "Clear all")}
              </button>
            ) : null}
          </div>
          {effectiveAllowed.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {effectiveAllowed.map(skinId => (
                <button
                  key={skinId}
                  type="button"
                  onClick={() => toggleVisitorSkin(skinId, false)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs"
                  aria-label={`${tr(locale, "移除訪客可選：", "移除访客可选：", "Remove visitor option: ")}${skinLabel(skinId)}`}
                >
                  <span>{skinLabel(skinId)}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-mute">
              {tr(locale, "尚未勾選任何主題；請在下方勾選「訪客可選」，訪客即可在首頁選單與頁尾切換。", "尚未勾选任何主题；请在下方勾选「访客可选」，访客即可在首页菜单与页脚切换。", "No visitor options checked yet. Check “Allow visitors” below to let visitors switch themes.")}
            </p>
          )}
        </div>
      ) : null}

      {!policyReady && <div className="mt-3 text-sm" role={policyLoadFailed ? "alert" : "status"}>
        {policyLoadFailed ? tr(locale, "無法讀取已儲存的主題設定。", "无法读取已保存的主题设置。", "Could not load saved theme settings.") : tr(locale, "正在讀取主題設定…", "正在读取主题设置…", "Loading theme settings…")}
        {policyLoadFailed && <button className="theme-card-action ml-2" data-state="error" disabled={reloading}
          onClick={async () => { setReloading(true); try { await refreshSharedSkin(); } finally { setReloading(false); } }}>
          {tr(locale, "重試", "重试", "Retry")}
        </button>}
      </div>}
      {error && failed && <div role="alert" className="mt-3 text-sm text-cinnabar">{error}
        <button type="button" disabled={saving || !policyReady} className="theme-card-action ml-2" data-state="error" onClick={() => void choose(failed.id, failed.allowed)}>{tr(locale, "重試", "重试", "Retry")}</button>
      </div>}
      {success ? <p role="status" className="mt-3 text-sm text-wood">{success}</p> : null}

      <section className="mt-5" data-seasonal-theme-collection data-phenology-auto>
        {row(SEASONAL_AUTO_ID, autoName)}
        <p className="mt-2 text-sm leading-7" data-phenology-rule>
          {tr(locale,
            "二十四節氣、七十二候依悉尼當地日期，在 00:01 自動換候。澳洲東部夏令時間（GMT+11）與標準時間（GMT+10）由 Australia/Sydney 自行判斷，站主不用從七十二候裡點選。",
            "二十四节气、七十二候依悉尼当地日期，在 00:01 自动换候。澳洲东部夏令时间（GMT+11）与标准时间（GMT+10）由 Australia/Sydney 自行判断，站主不用从七十二候里点选。",
            "The 24 solar terms and 72 pentads change at 00:01 on the Sydney civil date. Australian Eastern daylight saving (GMT+11) and standard time (GMT+10) come from Australia/Sydney. There is nothing to pick among the 72 pentads.")}
        </p>
        <div data-seasonal-current className="mt-3 border-l border-line pl-3">
          <p className="text-xs text-ink-mute">{tr(locale, "現在這一候", "现在这一候", "Pentad in force")}</p>
          <p className="mt-1 font-display text-lg">{locale === "en" ? currentSolar.term.en : locale === "zh-Hans" ? currentSolar.term.hans : currentSolar.term.zh}<span className="ml-3 text-sm font-normal">{currentSolar.hou[locale]}</span></p>
          <p className="mt-1 text-xs text-ink-mute">{tr(locale, "節氣日", "节气日", "Term date")} {currentSolar.termDate} · {tr(locale, "候序", "候序", "Pentad")} {currentSolar.houIndex + 1}/3</p>
          <p className="mt-1 text-xs text-ink-mute" data-sydney-clock>{tr(locale, "悉尼", "悉尼", "Sydney")} {clock.date} {clock.time} · {clock.dst ? tr(locale, "夏令時間", "夏令时间", "daylight saving") : tr(locale, "標準時間", "标准时间", "standard time")} {clock.offset}</p>
        </div>
        <p className="mt-3 text-sm leading-7" data-theme-static="solar">{tr(locale, "初候為節氣日起第 0–4 日，二候第 5–9 日，三候直到下一節氣。換的是日期與畫，不是動畫。這是中國傳統物候，不是悉尼天氣預報。南半球訪客看到的畫面改走下方四季。", "初候为节气日起第 0–4 日，二候第 5–9 日，三候直到下一节气。换的是日期与画，不是动画。这是中国传统物候，不是悉尼天气预报。南半球访客看到的画面改走下方四季。", "Pentads run days 0–4, 5–9, then through to the next term. The date and painting change; the picture does not animate. This is traditional Chinese phenology, not a Sydney weather forecast. Southern visitors see the four seasons below.")}</p>
      </section>

      <details className="mt-5 border-y border-line" data-custom-theme-picker open>
        <summary className="min-h-11 cursor-pointer py-3 font-display text-xl">{tr(locale, "自訂主題", "自定义主题", "Custom theme")}</summary>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          {tr(locale, "套用會更改全站預設。勾選「訪客可選」後會立即同步，訪客可在首頁選單與頁尾自行切換。", "套用会更改全站默认。勾选「访客可选」后会立即同步，访客可在首页菜单与页脚自行切换。", "Apply changes the site default. Checking “Allow visitors” saves immediately and adds the theme to the visitor picker.")}
        </p>
        {row("none", plainName)}
        <section className="mt-4" data-sydney-seasons>
          <h3 className="font-display text-lg">{tr(locale, "悉尼四季", "悉尼四季", "Sydney seasons")}</h3>
          <p className="text-sm text-ink-soft" data-theme-static="southern">{tr(locale, "南半球四季畫面保持靜態。", "南半球四季画面保持静态。", "Southern hemisphere artwork stays still.")}</p>
          {SYDNEY_SEASON_SKINS.map(skin => row(skin.id, localName(locale, skin), skin))}
        </section>
        <details className="mt-4 border-b border-line">
          <summary className="min-h-11 cursor-pointer py-2 font-display text-lg">{tr(locale, "二十四節氣", "二十四节气", "24 solar terms")}</summary>
          {SEASONAL_SKINS.map(skin => row(skin.id, localName(locale, skin), skin))}
        </details>
        <div data-theme-families data-curated-theme-grid>
          {MANUAL_THEME_FAMILIES.map(family => (
            <details key={family.id} className="border-b border-line last:border-b-0" data-theme-family={family.id} data-theme-family-rest={family.id}>
              <summary className="min-h-11 cursor-pointer py-2 font-display text-lg">{tr(locale, family.zh, family.hans, family.en)}</summary>
              {family.skins.map(skinId => {
                const skin = skinById(skinId)!;
                return row(skin.id, localName(locale, skin), skin);
              })}
            </details>
          ))}
        </div>
      </details>

      {preview ? (
        <ReadingImageLightbox gallery={{ src: preview.src, alt: preview.alt, onClose: () => setPreview(null) }} />
      ) : null}
    </section>
  );
}
