import { HomeLineIcon } from "./home-line-icon";
import { useDisplayLanguage } from "@/lib/display-language";
import { customerChrome } from "@/lib/customer-chrome";
import { Link } from '@tanstack/react-router';
import { FROST_SKIN_ID, seasonalPackForSkin, SEASONAL_AUTO_ID, SOLAR_TERMS_24, seasonalState, frostEdition } from '@/lib/seasonal-skins';
import { HomeLanguageMount } from "@/components/language-switcher";
import { useContext, useEffect, useState, type CSSProperties } from 'react';
import { useSkin, SITE_DEFAULT_SKIN, type SkinDef } from '@/lib/theme-skins';
import { useI18n } from '@/lib/i18n';
import { BrandIcon } from '@/components/brand-icon';
import { homeImageDimensions } from '@/lib/home-image-sizes';
import { HomeAlmanacSpotlight } from '@/components/home-almanac-spotlight';
import { CuratedVideoShelf } from '@/components/curated-video-shelf';
import { startBundleCheckout } from '@/lib/report-access';
import { readSerialProgress, SERIES_AUTHOR_BADGE, type SerialReadingProgress } from '@/lib/novel-vol1';
import { dailyWatchOneLiner, LOCAL_DAILY_WATCH_EVENT, readLocalDailyWatch, type LocalDailyWatchProfile } from '@/lib/local-daily-watch';
import { PurchaseConsent, usePurchaseConsent, consentNeededText } from './purchase-consent';
import { AnalysisForm } from '@/components/analysis-form';
import '@/home-mobile-v2.css';
import '@/wuling-home.css';

type Section = 'form' | 'today' | 'quiz' | 'notes';
/** Skins whose painting is clean enough to show at full strength behind the home title. */
const FULL_PAINTING_HOMES = new Set([
  'solar-frost-descent', 'solar-start-winter', 'solar-minor-snow', 'solar-major-snow', 'solar-winter-solstice', 'solar-minor-cold', 'sydney-jacaranda', 'southern-summer', 'southern-autumn', 'southern-winter', 'pastel-koi', 'dragon-lotus', 'lotus-boat', 'night-flute', 'day-flute', 'cloud-jade',
  'dawn-dragon', 'moon-lotus-boat', 'bamboo-falls', 'petal-immortal', 'pink-lotus-stream', 'butterfly-lotus',
]);
export function homeComposition(skin: SkinDef | null): 'scroll' | 'comic' | 'koi' {
  // All published skins share one Song editorial shell; preserve the unskinned classic fallback.
  // Artwork, colour and title still come from each individual SkinDef.
  return skin ? 'scroll' : 'koi';
}

/** Real links and controls over separate art layers; never a screenshot with hotspots. */
export function PaintedHome({ onOpen, onAnswerReady }: { onOpen: (section: Section) => void; onAnswerReady?: (id: string) => void }) {
  const languageMount = useContext(HomeLanguageMount);
  const { id, skin } = useSkin();
  const { locale } = useI18n();
  useDisplayLanguage((state) => state.language);
  const t = customerChrome;
  const layout = homeComposition(skin);
  const seasonalAuto = id === SEASONAL_AUTO_ID ? seasonalState() : null;
  const frostOnly = !seasonalAuto && skin?.id === FROST_SKIN_ID ? frostEdition() : null;
  const southernScene = !!skin && (skin.id === 'sydney-jacaranda' || skin.id.startsWith('southern-'));
  const selectedPack = seasonalAuto && southernScene ? null : seasonalPackForSkin(seasonalAuto?.term.skinId ?? skin?.id ?? '');
  const manualState = !seasonalAuto && selectedPack ? seasonalState() : null;
  const selectedPhase = selectedPack ? selectedPack[seasonalAuto?.houIndex ?? (manualState && manualState.term.skinId === skin?.id ? manualState.houIndex : 0)] : null;
  const selectedTerm = !seasonalAuto && selectedPack ? SOLAR_TERMS_24.find(term => term.skinId === skin?.id) : null;
  const houNumber = seasonalAuto ? SOLAR_TERMS_24.indexOf(seasonalAuto.term) * 3 + seasonalAuto.houIndex + 1 : null;
  const showOriginal = !skin || id === SITE_DEFAULT_SKIN || !!seasonalAuto;
  const dark = skin?.mode === 'dark';
  // Every skin shows ITS OWN painting; the koi painting is only the no-skin / pastel-koi default.
  const art = skin?.hero || (dark ? '/theme-skins/reference-dragon.webp' : '/theme-skins/reference-koi.webp');
  // Keep published, owner-selected paintings; replace the disliked flute/default hero with an existing Song-style mist painting.
  const editorialArt = !skin || (!seasonalAuto && /flute/i.test(skin.id)) ? '/theme-skins/bamboo-falls-art.webp' : art.endsWith('/option-still-valley.webp') ? art.replace('/option-still-valley.webp', '/option-still-valley-home.webp') : art;
  const koiScene = editorialArt === '/theme-skins/reference-koi.webp';
  const [koiSceneReady, setKoiSceneReady] = useState(false);
  const [serialProgress, setSerialProgress] = useState<SerialReadingProgress | null>(null);
  const [dailyWatch, setDailyWatch] = useState<LocalDailyWatchProfile | null>(null);
  useEffect(() => {
    setSerialProgress(readSerialProgress());
    setDailyWatch(readLocalDailyWatch());
    const syncWatch = () => setDailyWatch(readLocalDailyWatch());
    window.addEventListener(LOCAL_DAILY_WATCH_EVENT, syncWatch);
    window.addEventListener('storage', syncWatch);
    return () => {
      window.removeEventListener(LOCAL_DAILY_WATCH_EVENT, syncWatch);
      window.removeEventListener('storage', syncWatch);
    };
  }, []);
  useEffect(() => {
    if (!koiScene) return;
    let active = true;
    const image = new Image();
    image.src = editorialArt;
    void image.decode().then(() => {
      if (active) setKoiSceneReady(true);
    }, () => {});
    return () => { active = false; };
  }, [editorialArt, koiScene]);
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>('#root > .zhaowu-home-sheet-shell:not(.zhaowu-login-shell)');
    const update = () => {
      const y = Math.max(shell?.scrollTop || 0, window.scrollY, document.documentElement.scrollTop, document.body.scrollTop);
      document.documentElement.style.setProperty('--zw-veil', String(Math.min(.46, y / (window.innerHeight * 1.2) * .46)));
    };
    update(); window.addEventListener('scroll', update, { passive: true });
    shell?.addEventListener('scroll', update, { passive: true });
    document.addEventListener('scroll', update, { passive: true, capture: true });
    window.addEventListener('resize', update);
    document.documentElement.style.setProperty('--zw-scene', `url("${editorialArt}")`);
    document.documentElement.style.setProperty('--zw-focus', skin?.focus || '50% 35%');
    return () => { window.removeEventListener('scroll', update); shell?.removeEventListener('scroll', update); document.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); document.documentElement.style.removeProperty('--zw-veil'); document.documentElement.style.removeProperty('--zw-scene'); document.documentElement.style.removeProperty('--zw-focus'); };
  }, [editorialArt, skin?.focus]);
  const style = {
    '--zw-scene': `url("${editorialArt}")`, '--zw-focus': skin?.focus || '50% 35%',
    '--ph-art': `url("${art}")`, '--ph-paper': skin?.swatch[0] || '#f7efdf',
    '--ph-ink': dark ? '#f8eace' : '#203f36', '--ph-muted': dark ? '#dfdacb' : '#595447',
    '--ph-accent': dark ? '#e1bd7d' : skin?.swatch[1] || '#557f79',
    '--ph-highlight': skin?.swatch[2] || '#c7a468',
    '--ph-on-accent': dark ? '#142b32' : '#fff9e9',
  } as CSSProperties;
  return <section className="zw-painted-home zw-v2-home" data-home-v2 data-koi-scene={koiScene ? (koiSceneReady ? 'ready' : 'loading') : undefined} data-composition={layout} data-reference-art={!skin || FULL_PAINTING_HOMES.has(skin.id) || !!seasonalPackForSkin(skin.id)} data-tone={dark ? 'dark' : 'light'} style={style}>
    <div className="zw-stage" aria-hidden="true" /><div className="zw-veil" aria-hidden="true" />
    <div className="wl-scroll">
      <header className="wl-mast">
        <Link className="wl-brand" to="/" aria-label="昭 梧 ZHAOWU"><img className="wl-brand-mark" src="/brand-ui/header-logo-g1-144.webp" srcSet="/brand-ui/header-logo-g1-144.webp 1x, /brand-ui/header-logo-g1-288.webp 2x" width={36} height={36} alt="" aria-hidden="true" decoding="async" />昭 梧</Link>
        <details className="wl-menu">
          <summary aria-label={t('網站選單','网站菜单','Site menu')}><HomeLineIcon name="menu" /></summary>
          <nav aria-label={t('主要導覽','主要导航','Main navigation')}>
            <Link to="/">{t('首頁','首页','Home')}</Link>
            <a href="#birth-form">{t('免費排盤','免费排盘','Free birth chart')}</a>
            <a href="#today">{t('今日指引','今日指引','Daily guide')}</a>
            <a href="#quiz">{t('趣味測驗','趣味测验','Quizzes')}</a>
            <a href="#notes">{t('文章與知識','文章与知识','Articles and knowledge')}</a>
            <Link to="/serial">{t('連載','连载','Serial')}</Link>
            <Link to="/history">{t('我的報告','我的报告','My reports')}</Link>
            <button type="button" onClick={event => {
              event.currentTarget.closest('details')?.removeAttribute('open');
              window.dispatchEvent(new Event('zhaowu:open-guide'));
            }}>{t('怎麼用','怎么用','How to use Zhaowu')}</button>
          </nav>
        </details>
        <div ref={languageMount} className="wl-language" />
      </header>
      <section className="wl-hero" aria-labelledby="zw-v2-title">
        {showOriginal && <img className="wl-original" src="/wuling-art/yunlong-tingtian.svg" width="941" height="1672" alt="" aria-hidden="true" fetchPriority="high" loading="eager" />}
        <div className="wl-hero__card">
          <p className="wl-caption">{t('霧 嶺 聽 泉','雾 岭 听 泉','Mist on the ridge')}</p>
          <h1 id="zw-v2-title">
            {t('昭梧','昭梧','Zhaowu')}
            {locale === 'en' ? (
              <small className="zw-season-mark zw-season-mark--en" aria-hidden="true">Mist</small>
            ) : (
              <small className="zw-season-mark" aria-hidden="true">{t('聽泉','听泉','Mist')}</small>
            )}
          </h1>
          <p className="wl-motto">{t('觀天之道・悟人之心','观天之道・悟人之心','Read the sky, understand the heart.')}</p>
          <p>{t('從一份生辰，讀自己的命書。','从一份生辰，读自己的命书。','Begin your reading with your birth chart.')}<br/>{t('循今日節氣，尋日常的指引。','循今日节气，寻日常的指引。','Find daily guidance in the turning seasons.')}</p>
          <div className="mt-2 flex flex-col items-center justify-center gap-2 sm:flex-row sm:flex-wrap sm:gap-x-5 sm:gap-y-1" data-home-entry-actions>
            <button type="button" className="wl-explore" onClick={() => onOpen('form')}>{t('開始免費排盤','开始免费排盘','Start free chart')} <HomeLineIcon name="next" /></button>
          </div>
        </div>
      </section>
      <div id="home-guide">
      <nav id="wl-portals" aria-label={t('首頁入口','首页入口','Explore Zhaowu')}>
        {([
          {
            key: 'sample-report',
            artwork: [
              ['/theme-skins/verdant-pavilion-art.webp', t('青綠山水亭閣插畫', '青绿山水亭阁插画', 'Green-and-azure mountain pavilion painting')],
              ['/wuling-art/mengdie-lianxin-560.svg', t('夢蝶蓮心水墨線稿', '梦蝶莲心水墨线稿', 'Ink drawing of butterflies and lotus')],
            ],
            links: [
              ['/sample-report', t('深度解讀','深度解读','In-depth reading'), t('翻閱命書示例，先看完整閱讀結構','翻阅命书示例，先看完整阅读结构','Open a sample report and preview its full structure')],
            ],
          },
          {
            key: 'serial-vol1',
            serialCard: true,
            kicker: [
              locale === 'en' ? 'Zhaowu · S Original' : locale === 'zh-Hans' ? '昭梧・S 原创' : SERIES_AUTHOR_BADGE,
              t('前三章免費試讀','前三章免费试读','Chapters 1–3 free'),
            ],
            artwork: [['/home-tiles/serial-jiutian.webp', t('《九天破妄記》崖頂引雷插畫', '《九天破妄记》崖顶引雷插画', 'Cliffside lightning scene from Jiu Tian Po Wang Ji')]],
            links: [
              ['/serial/vol1/ch01', t('九天破妄記','九天破妄记','Jiu Tian Po Wang Ji'), t('天條改制，人間為薪。凡人沈昭，以一身逆九天。','天条改制，人间为薪。凡人沈昭，以一身逆九天。','Heaven alters its decree; mortal Shen Zhao defies the nine skies.'), t('開始閱讀第一章','开始阅读第一章','Read Chapter 1'), true],
              ['/serial', t('章節目錄','章节目录','Table of contents'), ''],
            ],
          },
          {
            key: 'sky-events',
            artwork: [['/theme-skins/moon-lotus-boat-art.webp', t('明月照夜舟山水插畫', '明月照夜舟山水插画', 'Song-style ink painting of moonlit peaks and a lotus boat')]],
            links: [[
              '/sky-events',
              t('今日星象','今日星象','Today’s sky'),
              dailyWatch
                ? dailyWatchOneLiner(dailyWatch, locale)
                : t('本週天象・占星解讀','本周天象・占星解读','This week’s sky and astrology notes'),
            ]],
          },
          {
            key: 'wutong-study',
            artwork: [['/theme-skins/verdant-mist-art.webp', t('蒼翠雲霧山嵐插畫', '苍翠云雾山岚插画', 'Misty green mountain ridge painting')]],
            links: [['/wutong-study', t('命理知識','命理知识','Chinese Astrology'), t('命盤、五行、測驗與文章','命盘、五行、测验与文章','Charts, elements, quizzes and readings')]],
          },
          {
            key: 'pricing',
            artwork: [['/home-tiles/sample-report.webp', t('命書價目宋風案几插畫', '命书价目宋风案几插画', 'Song-style study desk illustration for report pricing')]],
            links: [['/pricing', t('命書價目','命书价目','Report prices'), t('先免費排盤試讀，再按需要了解完整解讀方案','先免费排盘试读，再按需要了解完整解读方案','Start with a free chart; view reading options anytime')]],
          },
        ] as Array<{
          key: string;
          serialCard?: boolean;
          kicker?: [string, string];
          artwork: [string, string][];
          links: [string, string, string, string?, boolean?][];
        }>).map(({ key, artwork, links, kicker, serialCard }) => {
          const primary = links[0];
          const secondary = links[1];
          return (
            <div className="wl-tile" key={key} data-home-serial-card={serialCard ? '' : undefined}>
              {artwork.map(([image, altText]) => <img key={image} className="wl-tile-art" src={image} {...homeImageDimensions(image)} loading="lazy" alt={altText} />)}
              {serialCard && primary && secondary ? (
                <div className="wl-tile-panel">
                  <div className="wl-tile-copy">
                    {kicker ? (
                      <p className="wl-tile-kicker"><b className="wl-tile-seal">{kicker[0]}</b><em>{kicker[1]}</em></p>
                    ) : null}
                    <strong>{primary[1]}</strong>
                    <span>{primary[2]}</span>
                  </div>
                  <div className="wl-tile-actions">
                    <a href={primary[0]} className="wl-tile-cta" data-home-serial-start>{primary[3]}</a>
                    <a href={secondary[0]} className="wl-tile-link">{secondary[1]}</a>
                  </div>
                </div>
              ) : (
                links.map(([href, title, detail]) => (
                  <a href={href} key={href}>
                    <div>
                      <strong>{title}</strong>
                      <span>{detail}</span>
                    </div>
                    <i aria-hidden="true"><HomeLineIcon name="arrow" /></i>
                  </a>
                ))
              )}
            </div>
          );
        })}
      </nav>
      <p className="wl-colophon">{t('山水有相・心自有答','山水有相・心自有答','In quiet landscapes, the heart finds its answer.')}</p>
      </div>
      <section className="zw-home-birth-desk-container" data-home-birth-entry aria-label={t('昭梧生辰案台', '昭梧生辰案台', 'ZHAOWU Birth Desk')}>
          <div className="zw-hero-secondary-panel zhaowu-home-stage zhaowu-home-stage--primary relative">
            <AnalysisForm onAnswerReady={onAnswerReady} />
          </div>
        </section>
      <HomeAlmanacSpotlight />
      {(seasonalAuto || frostOnly || selectedPhase) && <p className="zw-v2-season">{seasonalAuto ? `${locale === 'en' ? seasonalAuto.term.en : locale === 'zh-Hans' ? seasonalAuto.term.hans : seasonalAuto.term.zh} · ${seasonalAuto.hou[locale]}` : selectedPhase && selectedTerm ? `${locale === 'en' ? selectedTerm.en : locale === 'zh-Hans' ? selectedTerm.hans : selectedTerm.zh} · ${selectedPhase.name[locale]}` : `${t('霜降', '霜降', 'Frost’s Descent')} · ${frostOnly!.name[locale]}`}</p>}
      {selectedPhase && <p className="zw-winter-quote">{selectedPhase.quote[locale]} <span>{locale === "zh-Hant" ? "STONE 原創" : locale === "zh-Hans" ? "STONE 原创" : "STONE ORIGINAL"}</span></p>}
    </div>
    {(seasonalAuto || frostOnly) && <p className="zw-season-context" data-seasonal-note data-solar-hou={seasonalAuto ? seasonalAuto.houIndex + 1 : undefined}>{t('節氣為中國傳統名稱；畫作依粗略半球位置調整，位置不明沿用原畫，並非當地天氣預報。', '节气为中国传统名称；画作依粗略半球位置调整，位置不明沿用原画，并非当地天气预报。', 'Traditional Chinese seasonal names; existing artwork follows approximate hemisphere when available, not local weather.')}{seasonalAuto && (locale === 'en' ? ` Pentad ${houNumber} / 72 · Sydney calendar schedule.` : ` 第 ${houNumber} / 72 候 · 悉尼節氣日程。`)}</p>}
    <CuratedVideoShelf placement="home" />
    <nav className="ph-bottom-nav" aria-label={t('頁面導覽','页面导航','Page navigation')}><Link to="/" aria-current="page"><BrandIcon name="home"/><span>{t('首頁','首页','Home')}</span></Link><button onClick={() => onOpen('form')}><BrandIcon name="reports"/><span>{t('命盤','命盘','Chart')}</span></button><button onClick={() => onOpen('today')}><BrandIcon name="calendar"/><span>{t('指引','指引','Today')}</span></button><Link to="/history"><BrandIcon name="account"/><span>{t('我的','我的','Account')}</span></Link></nav>
  </section>;
}

/** Keep the existing checkout and consent intact, after the free reading. */
export function HomeResultBundleOffer() {
  const { locale } = useI18n();
  const t = customerChrome;
  const consent = usePurchaseConsent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function buyBundle() {
    if (busy || !consent.require()) return;
    setBusy(true);
    setError('');
    try {
      await startBundleCheckout();
    } catch (cause) {
      setBusy(false);
      setError(cause instanceof Error && cause.message === 'CONSENT_REQUIRED'
        ? consentNeededText(locale)
        : t('無法開啟付款頁。請確認瀏覽器允許網站儲存資料後再試。', '无法打开付款页。请确认浏览器允许网站存储数据后再试。', 'Checkout could not open. Allow site storage and try again.'));
    }
  }
  return (
    <section data-result-bundle-offer className="mx-auto w-full max-w-md rounded-xl border border-line/60 bg-cream/95 p-5" aria-labelledby="home-result-bundle-title">
      <h2 id="home-result-bundle-title" className="mb-3 font-display text-lg text-ink">{t('六系統藏書套裝', '六系统藏书套装', 'Six-system bundle')}</h2>
      <PurchaseConsent locale={locale} checked={consent.checked} needed={consent.needed} onChange={consent.toggle} />
      <button type="button" className="mt-3 min-h-11 w-full rounded-full bg-cinnabar px-4 py-2 font-medium text-cream disabled:opacity-60" disabled={busy} onClick={buyBundle}>
        {t('購買藏書套裝', '购买藏书套装', 'Buy the six-system bundle')} · A$39.90
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-cinnabar">{error}</p>}
    </section>
  );
}
