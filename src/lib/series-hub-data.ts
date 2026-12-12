import type { Locale } from "@/lib/i18n";

export type HubLocale = "zh-Hant" | "zh-Hans" | "en";

export function normalizeHubLocale(locale: Locale): HubLocale {
  if (locale === "zh-Hans") return "zh-Hans";
  if (locale === "en") return "en";
  return "zh-Hant";
}

export type WorldPillar = {
  id: string;
  tag: string;
  title: string;
  body: string;
  detail: string;
};

export type CharacterEntry = {
  id: string;
  role: string;
  name: string;
  title: string;
  appearanceAndAbility: string;
  note: string;
  hasPortraitSlot?: boolean;
  spoiler?: boolean;
};

export type GalleryItem = {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
  caption: string;
  spoiler?: boolean;
};

export type FollowChannel = {
  id: string;
  label: string;
  handle: string;
  href?: string;
};

export type ShenzhaoCardOverlay = {
  bgSrc: string;
  bgAlt: string;
  portraitSrc: string;
  portraitAlt: string;
  leftTopRole: string;
  leftTopName: string;
  leftMidTitle: string;
  leftMidCultivation: string;
  leftBotAppearance: string;
  midSummary: string;
  medallions: readonly [string, string, string];
  bottomCols: readonly [string, string, string, string];
};

export type SeriesVideoEntry = {
  id: "main" | "short";
  youtubeId: string;
  youtubeIdEn: string;
  cover: string;
  coverEn?: string;
  width: number;
  height: number;
};

export type SeriesHubCopy = {
  eyebrow: string;
  authorSeal: string;
  title: string;
  titleSub?: string;
  subtitle: string;
  updateSchedule: string;
  synopsisLead: string;
  synopsisBody: string;
  sellingPointsTitle: string;
  sellingPoints: readonly string[];
  startReading: string;
  vol1TocCta: string;
  worldTitle: string;
  worldLead: string;
  worldPillars: readonly WorldPillar[];
  charactersTitle: string;
  charactersLead: string;
  characters: readonly CharacterEntry[];
  shenzhaoCard: ShenzhaoCardOverlay;
  expandLabel: string;
  spoilerCharactersSummary: string;
  spoilerCharactersWarning: string;
  tocTitle: string;
  tocLead: string;
  freeTag: string;
  vol1Tag: string;
  unlockedTag: string;
  unlockFooterNote: string;
  unlockFooterLink: string;
  videosTitle: string;
  videosLead: string;
  videoMainTitle: string;
  videoShortTitle: string;
  loadVideoLabel: string;
  galleryTitle: string;
  galleryLead: string;
  galleryItems: readonly GalleryItem[];
  spoilerSummary: string;
  spoilerWarning: string;
  zoomHint: string;
  closeLightbox: string;
  followTitle: string;
  followLead: string;
  followChannels: readonly FollowChannel[];
  copyRightTitle: string;
};

export const SERIES_VIDEOS: Record<"main" | "short", SeriesVideoEntry> = {
  main: {
    id: "main",
    youtubeId: "xPfHJAxC0sU",
    youtubeIdEn: "M74NicajuUU",
    cover: "/serial-gallery/video-main-cover.webp",
    width: 1280,
    height: 720,
  },
  short: {
    id: "short",
    youtubeId: "5jEMBxxCFYA",
    youtubeIdEn: "AQpjhvH6mKc",
    cover: "/serial-gallery/video-short-cover.webp",
    coverEn: "/serial-gallery/video-short-cover-en.webp",
    width: 720,
    height: 1280,
  },
};

export function resolveSeriesVideoEmbedUrl(
  video: Pick<SeriesVideoEntry, "youtubeId" | "youtubeIdEn">,
  locale: Locale,
): string {
  const isEn = normalizeHubLocale(locale) === "en";
  const enId = video.youtubeIdEn.trim();
  const chosenId = isEn && enId ? enId : video.youtubeId.trim();
  return `https://www.youtube-nocookie.com/embed/${chosenId}`;
}

export function resolveSeriesVideoCoverUrl(
  video: Pick<SeriesVideoEntry, "cover" | "coverEn">,
  locale: Locale,
): string {
  const isEn = normalizeHubLocale(locale) === "en";
  const enCover = video.coverEn?.trim();
  return isEn && enCover ? enCover : video.cover;
}

const ZH_HANT_COPY: SeriesHubCopy = {
  eyebrow: "昭梧 · 連載總頁",
  authorSeal: "昭梧・S 原創",
  title: "九天破妄記",
  subtitle: "敢問九霄誰是真・掃開浮霧見星辰",
  updateSchedule: "每晚 8 點更新",
  synopsisLead: "神話的終結，從來不是世上沒了神，而是眾生的香火，再也填不滿神明的胃口。",
  synopsisBody:
    "黃泉空了，輪迴斷了。九重天頒布「天條改制」，不再收受凡間香火，改由鎮魔司直接抽乾山川地脈與活人先天靈炁，匯成光河獻予仙班。青溪鎮三千人一夜化作灰雪，十七歲的沈昭卻憑著早年救下的一隻白鶴殘氣卡死抽炁陣眼，自此持上清禁術《隱景八化》、煉禁忌古修「六翅金蟬」，結盟走陰黑市與五毒大孤山——既然神明視凡人為柴薪，那這九重天，也該燒一燒了。",
  sellingPointsTitle: "看點一覽",
  sellingPoints: [
    "無系統純劇情長篇：東方玄幻 × 中式民俗志怪 × 底層反抗天條體制",
    "群像線索伏筆嚴密：青溪鎮覆滅、白鶴羽因果、走陰黑市與十萬大山逐層展開",
    "前三章免費試讀，卷一正版閱讀頁無廣告干擾、支援本機續讀進度",
  ],
  startReading: "開始閱讀第一章",
  vol1TocCta: "前往卷一閱讀頁",
  worldTitle: "世界觀設定",
  worldLead: "依《設定－最終封版總綱》與前三章脈絡精簡呈現；細部推演與後續結構可點「展開」或見下方劇透區。",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "九天・天條改制",
      title: "香火枯竭後的靈炁收割",
      body: "東皇太一頒布「天條改制」，棄香火供奉，改由鎮魔司直接抽取山川地脈與活人先天靈炁。",
      detail: "瑤池金母壽宴見三界香火見底後，地司與鎮魔司將活人視作可再生靈炁礦脈，引發青溪鎮一夜成灰的禍端。",
    },
    {
      id: "huangquan",
      tag: "黃泉・輪迴卡頓",
      title: "黃泉空無一魂與轉世異常",
      body: "陰司編冊冗漏、十殿閻羅帳目失衡，輪迴滯塞使亡魂無法正常投胎。",
      detail: "太真夫人（楊玉環）被貶下凡時魂魄亦卡在陰陽交界，成為揭開天庭運轉失序的第一道裂痕。",
    },
    {
      id: "darknet",
      tag: "左道・古修禁術",
      title: "走陰黑市、六翅金蟬與大孤山",
      body: "靈氣枯竭下，凡人與左道唯有借走陰黑市、上清《隱景八化》或古修禁術偷渡求生。",
      detail: "極端兇險的「六翅金蟬」古修以肉身為爐重塑經脈；嶺南大孤山則成為受貶左道與流民的五毒庇護所。",
    },
    {
      id: "orthodoxy",
      tag: "核心命題",
      title: "正統不是血統，是編制",
      body: "天庭與佛國以編制戶口劃定「正統」與「異端」，將失勢舊神與凡俗邊緣者逐出秩序之外。",
      detail: "不被天庭造冊承認的孤魂與左道逐一聯手，從走陰夾縫反咬神明既定秩序，最終牽動大裂隙反噬。",
    },
  ],
  charactersTitle: "主要人物圖鑑",
  charactersLead: "卷一前三章公開人物一覽；各角色延伸背景可點擊「展開」，後續卷數劇透角色收於下方收合區。",
  characters: [
    {
      id: "shenzhao",
      role: "主角",
      name: "沈昭（Shen Zhao）",
      title: "青溪鎮遺孤・禁忌古修",
      hasPortraitSlot: true,
      appearanceAndAbility:
        "十七歲，青溪鎮覆滅後的唯一倖存者；修持上清禁術《隱景八化》與禁忌古修「六翅金蟬」。",
      note: "短髮、青衫漢服、寫實骨相，右臂刺青繪狐狸、灰雲、漩渦、翅膀與浪；因早年救下太真所化白鶴，體內沾染一縷太真元氣並懷殘血六甲兵符。",
    },
    {
      id: "shopkeeper",
      role: "第三章登場",
      name: "大掌櫃",
      title: "走陰黑市主事",
      appearanceAndAbility:
        "走陰黑市主事，遺下《隱景八化》殘卷與染血白鶴羽，並持黑鐵匣封印的六翅金蟬。",
      note: "看中沈昭未登天庭戶口本的亡命之身，於第 3 章以「死當換命」與其定下交易與試探。",
    },
    {
      id: "chenliu",
      role: "核心同伴",
      name: "陳六（Chen Liu）",
      title: "過山瑤・六甲神兵首領",
      appearanceAndAbility:
        "過山瑤「五百伙子」之首；雙腿碎後以靈木青銅打造義肢，背負殘破戰旗補綴黃泉裂隙。",
      note: "於危難中將染血「六甲兵符」託付沈昭，兵符之內尚存袍澤殘魂可隨呼應顯靈助陣。",
    },
    {
      id: "jinhua",
      role: "左道盟友",
      name: "金花聖母",
      title: "大孤山五毒庇護所主事",
      appearanceAndAbility:
        "原嶺南送子神，遭貶為左道後逆用相柳毒理以毒攻毒，率五毒醫療隊於大孤山救治流民。",
      note: "與大孤山群妖及受迫孤兒結盟建起庇護據點，成為主角團抗衡瘟疫與追兵的後方依托。",
    },
    {
      id: "zhangbanxian",
      role: "核心同伴",
      name: "張半仙（Zhang Banxian）",
      title: "走陰人張鬼靈親傳弟子",
      appearanceAndAbility:
        "寬大道袍內揣滿保命符籙，嘴硬惜命卻極擅走陰引路、情報蒐集與破陣算路。",
      note: "總在吐槽沈昭以命相搏的瘋狂行徑，卻每每於險境之中為一行人算出唯一生門。",
    },
    {
      id: "taizhen",
      role: "核心因果線索",
      name: "太真夫人（楊玉環）與白鶴羽",
      title: "被貶仙格・系統裂痕之源",
      appearanceAndAbility:
        "於瑤池遭剝神格貶入陰陽夾縫，臨貶分出一縷至純元氣化作白鶴，遺落雪白帶血的「白鶴羽」護命。",
      note: "「白鶴羽」在卷一前兩章為靈禽所留因果信物，屢次於抽炁死局中卡死天庭法陣，非獨立人名。",
    },
    {
      id: "yaofeng",
      role: "後續同伴（劇透）",
      name: "妖風（Yao Feng）",
      title: "赤紅焦明幼崽",
      spoiler: true,
      appearanceAndAbility:
        "族群遭天庭獵殺的焦明幼崽，渾身赤紅、脾氣暴烈，擅引洪流沖刷受毒污染的水源。",
      note: "自卷十八獲救入隊同行，兼任水火破局戰力，與沈昭拌嘴不斷卻從不棄伴。",
    },
    {
      id: "jituo",
      role: "貫穿線反派（劇透）",
      name: "祇陀太子",
      title: "佛國異端特遣隊最高指揮官",
      spoiler: true,
      appearanceAndAbility:
        "面容端莊如金身佛像而殺意徹骨，麾下統領飛鈸禪師、鐵頭禪師等追獵部隊執行抹口。",
      note: "不貪財不好色，真心信奉以清洗三界換取「極樂」秩序的極端清道夫，為中後段核心宿敵。",
    },
  ],
  shenzhaoCard: {
    bgSrc: "/serial-gallery/shenzhao-card-bg.webp",
    bgAlt: "沈昭人物圖鑑卡片底圖",
    portraitSrc: "/serial-gallery/shenzhao-portrait.webp",
    portraitAlt: "沈昭主肖像：短髮、青衫漢服、右臂狐紋刺青",
    leftTopRole: "主角",
    leftTopName: "沈昭",
    leftMidTitle: "青溪遺孤",
    leftMidCultivation: "禁忌古修",
    leftBotAppearance: "青衫漢服・右臂狐紋",
    midSummary: "十七歲青溪鎮唯一倖存者，修持上清《隱景八化》與禁忌古修「六翅金蟬」。",
    medallions: ["隱景八化", "六翅金蟬", "六甲兵符"],
    bottomCols: ["青溪灰雪", "右臂狐紋", "白鶴殘氣", "血字兵符"],
  },
  expandLabel: "展開",
  spoilerCharactersSummary: "劇透人物區（預設收合）：點擊展開後續卷數同伴與貫穿反派",
  spoilerCharactersWarning: "內含卷十八入隊同伴「妖風」與中後段貫穿反派「祇陀太子」揭示；未讀至中後段者可暫不展開。",
  tocTitle: "卷一章節目錄",
  tocLead: "第 1–3 章開放免費試讀，第 4–6 章收錄於卷一全本（每晚 8 點更新）。",
  freeTag: "免費試讀",
  vol1Tag: "卷一全本",
  unlockedTag: "已開通",
  unlockFooterNote: "試讀第 1–3 章滿意再決定：卷一全本 A$9.90，一次開通，不自動續費。",
  unlockFooterLink: "查看卷一開通說明",
  videosTitle: "影音前導",
  videosLead: "先展示宋畫封頁，點擊後再載入 YouTube 隱私加強播放器（本站不託管原始影片檔）。",
  videoMainTitle: "《九天破妄記》長篇前導影片",
  videoShortTitle: "《九天破妄記》豎屏短片精選",
  loadVideoLabel: "點擊載入播放",
  galleryTitle: "宣紙設定圖集",
  galleryLead: "以下為前三章及總頁可公開展示之宣紙畫幅，點擊圖片可放大檢視完整細節。",
  galleryItems: [
    {
      id: "i1-banner",
      src: "/serial-gallery/i1-banner.webp",
      width: 1600,
      height: 918,
      title: "書題主視覺：敢問九霄誰是真・掃開浮霧見星辰",
      caption: "天門碎石、鎖鏈與九霄星象貫通全篇母題。",
    },
    {
      id: "i2-worldoutline",
      src: "/serial-gallery/i2-worldoutline.webp",
      width: 1600,
      height: 756,
      title: "《昭梧・黃泉紀》世界觀與劇情綱要導圖",
      caption: "核心命題與架構、前置補遺與修煉體系、主線劇情分卷、終章與附錄矩陣總覽。",
    },
    {
      id: "i3-mindmap",
      src: "/serial-gallery/i3-mindmap.webp",
      width: 1600,
      height: 1623,
      title: "《昭梧・黃泉紀》八大部類脈絡全書總圖",
      caption: "呈現全五十四卷由底層邏輯、天庭幽冥、妖修自治至歷史凶神的八大篇章結構。",
    },
    {
      id: "lingzhi-herbal",
      src: "/serial-gallery/lingzhi-herbal.webp",
      width: 900,
      height: 1200,
      title: "「玄脈流光蔽」靈植本草圖",
      caption: "青溪與大孤山秘藥譜中所載玄脈靈植，老藤盤旋如雲脈，花葉白青、果懸似燈。",
    },
    {
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "劇透設定圖：十大偽仙洞天／五岳真形圖／十二地支網格",
      caption: "揭示天庭藉《五岳真形圖》地宮發電抽血與十二元辰網格監控之核心真相（對應卷 30 及卷 38–40）。",
      spoiler: true,
    },
  ],
  spoilerSummary: "劇透設定圖區（預設收合）：點擊展開卷 30／38–40 核心架構圖",
  spoilerWarning: "內含後續中後段卷數（十大偽仙洞天與十二地支抽炁網格）設定揭示，建議已讀或不怕劇透之讀者再行展開；點擊縮圖可放大。",
  zoomHint: "點擊放大",
  closeLightbox: "關閉大圖",
  followTitle: "追更與社群入口",
  followLead: "每晚 8 點更新；可透過下列官方公開社群追蹤最新連載動態。",
  followChannels: [
    { id: "threads", label: "Threads", handle: "@zhaowu_offical", href: "https://www.threads.net/@zhaowu_offical" },
    { id: "instagram", label: "Instagram", handle: "@zhaowu_offical", href: "https://www.instagram.com/zhaowu_offical/" },
    { id: "bilibili", label: "Bilibili（B 站）", handle: "UID 3546819348924452", href: "https://space.bilibili.com/3546819348924452" },
    { id: "royalroad", label: "Royal Road", handle: "ZhaowuS (official)", href: "https://www.royalroad.com/profile/1155232" },
  ],
  copyRightTitle: "原創與版權聲明",
};

const ZH_HANS_COPY: SeriesHubCopy = {
  eyebrow: "昭梧 · 连载总页",
  authorSeal: "昭梧・S 原创",
  title: "九天破妄记",
  subtitle: "敢问九霄谁是真・扫开浮雾见星辰",
  updateSchedule: "每晚 8 点更新",
  synopsisLead: "神话的终结，从来不是世上没了神，而是众生的香火，再也填不满神明的胃口。",
  synopsisBody:
    "黄泉空了，轮回断了。九重天颁布“天条改制”，不再收受凡间香火，改由镇魔司直接抽干山川地脉与活人先天灵炁，汇成光河献予仙班。青溪镇三千人一夜化作灰雪，十七岁的沈昭却凭着早年救下的一只白鹤残气卡死抽炁阵眼，自此持上清禁术《隐景八化》、炼禁忌古修“六翅金蝉”，结盟走阴黑市与五毒大孤山——既然神明视凡人为柴薪，那这九重天，也该烧一烧了。",
  sellingPointsTitle: "看点一览",
  sellingPoints: [
    "无系统纯剧情长篇：东方玄幻 × 中式民俗志怪 × 底层反抗天条体制",
    "群像线索伏笔严密：青溪镇覆灭、白鹤羽因果、走阴黑市与十万大山逐层展开",
    "前三章免费试读，卷一正版阅读页无广告干扰、支持本机续读进度",
  ],
  startReading: "开始阅读第一章",
  vol1TocCta: "前往卷一阅读页",
  worldTitle: "世界观设定",
  worldLead: "依《设定－最终封版总纲》与前三章脉络精简呈现；细部推演与后续结构可点“展开”或见下方剧透区。",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "九天・天条改制",
      title: "香火枯竭后的灵炁收割",
      body: "东皇太一颁布“天条改制”，弃香火供奉，改由镇魔司直接抽取山川地脉与活人先天灵炁。",
      detail: "瑶池金母寿宴见三界香火见底后，地司与镇魔司将活人视作可再生灵炁矿脉，引发青溪镇一夜成灰的祸端。",
    },
    {
      id: "huangquan",
      tag: "黄泉・轮回卡顿",
      title: "黄泉空无一魂与转世异常",
      body: "阴司编册冗漏、十殿阎罗账目失衡，轮回滞塞使亡魂无法正常投胎。",
      detail: "太真夫人（杨玉环）被贬下凡时魂魄亦卡在阴阳交界，成为揭开天庭运转失序的第一道裂痕。",
    },
    {
      id: "darknet",
      tag: "左道・古修禁术",
      title: "走阴黑市、六翅金蝉与大孤山",
      body: "灵气枯竭下，凡人与左道唯有借走阴黑市、上清《隐景八化》或古修禁术偷渡求生。",
      detail: "极端凶险的“六翅金蝉”古修以肉身为炉重塑经脉；岭南大孤山则成为受贬左道与流民的五毒庇护所。",
    },
    {
      id: "orthodoxy",
      tag: "核心命题",
      title: "正统不是血统，是编制",
      body: "天庭与佛国以编制户口划定“正统”与“异端”，将失势旧神与凡俗边缘者逐出秩序之外。",
      detail: "不被天庭造册承认的孤魂与左道逐一联手，从走阴夹缝反咬神明既定秩序，最终牵动大裂隙反噬。",
    },
  ],
  charactersTitle: "主要人物图鉴",
  charactersLead: "卷一前三章公开人物一览；各角色延伸背景可点击“展开”，后续卷数剧透角色收于下方收合区。",
  characters: [
    {
      id: "shenzhao",
      role: "主角",
      name: "沈昭（Shen Zhao）",
      title: "青溪镇遗孤・禁忌古修",
      hasPortraitSlot: true,
      appearanceAndAbility:
        "十七岁，青溪镇覆灭后的唯一幸存者；修持上清禁术《隐景八化》与禁忌古修“六翅金蝉”。",
      note: "短发、青衫汉服、写实骨相，右臂刺青绘狐狸、灰云、漩涡、翅膀与浪；因早年救下太真所化白鹤，体内沾染一缕太真元气并怀残血六甲兵符。",
    },
    {
      id: "shopkeeper",
      role: "第三章登场",
      name: "大掌柜",
      title: "走阴黑市主事",
      appearanceAndAbility:
        "走阴黑市主事，遗下《隐景八化》残卷与染血白鹤羽，并持黑铁匣封印的六翅金蝉。",
      note: "看中沈昭未登天庭户口本的亡命之身，于第 3 章以“死当换命”与其定下交易与试探。",
    },
    {
      id: "chenliu",
      role: "核心同伴",
      name: "陈六（Chen Liu）",
      title: "过山瑶・六甲神兵首领",
      appearanceAndAbility:
        "过山瑶“五百伙子”之首；双腿碎后以灵木青铜打造义肢，背负残破战旗补缀黄泉裂隙。",
      note: "于危难中将染血“六甲兵符”托付沈昭，兵符之内存留袍泽残魂可随呼应显灵助阵。",
    },
    {
      id: "jinhua",
      role: "左道盟友",
      name: "金花圣母",
      title: "大孤山五毒庇护所主事",
      appearanceAndAbility:
        "原岭南送子神，遭贬为左道后逆用相柳毒理以毒攻毒，率五毒医疗队于大孤山救治流民。",
      note: "与大孤山群妖及受迫孤儿结盟建起庇护据点，成为主角团抗衡瘟疫与追兵的后方依托。",
    },
    {
      id: "zhangbanxian",
      role: "核心同伴",
      name: "张半仙（Zhang Banxian）",
      title: "走阴人张鬼灵亲传弟子",
      appearanceAndAbility:
        "宽大道袍内揣满保命符箓，嘴硬惜命却极擅走阴引路、情报搜集与破阵算路。",
      note: "总在吐槽沈昭以命相搏的疯狂行径，却每每于险境之中为一行人算出唯一生门。",
    },
    {
      id: "taizhen",
      role: "核心因果线索",
      name: "太真夫人（杨玉环）与白鹤羽",
      title: "被贬仙格・系统裂痕之源",
      appearanceAndAbility:
        "于瑶池遭剥神格贬入阴阳夹缝，临贬分出一缕至纯元气化作白鹤，遗落雪白带血的“白鹤羽”护命。",
      note: "“白鹤羽”在卷一前两章为灵禽所留因果信物，屡次于抽炁死局中卡死天庭法阵，非独立人名。",
    },
    {
      id: "yaofeng",
      role: "后续同伴（剧透）",
      name: "妖风（Yao Feng）",
      title: "赤红焦明幼崽",
      spoiler: true,
      appearanceAndAbility:
        "族群遭天庭猎杀的焦明幼崽，浑身赤红、脾气暴烈，擅引洪流冲刷受毒污染的水源。",
      note: "自卷十八获救入队同行，兼任水火破局战力，与沈昭拌嘴不断却从不弃伴。",
    },
    {
      id: "jituo",
      role: "贯穿线反派（剧透）",
      name: "祇陀太子",
      title: "佛国异端特遣队最高指挥官",
      spoiler: true,
      appearanceAndAbility:
        "面容端庄如金身佛像而杀意彻骨，麾下统领飞钹禅师、铁头禅师等追猎部队执行灭口。",
      note: "不贪财不好色，真心信奉以清洗三界换取“极乐”秩序的极端清道夫，为中后段核心宿敌。",
    },
  ],
  shenzhaoCard: {
    bgSrc: "/serial-gallery/shenzhao-card-bg.webp",
    bgAlt: "沈昭人物图鉴卡片底图",
    portraitSrc: "/serial-gallery/shenzhao-portrait.webp",
    portraitAlt: "沈昭主肖像：短发、青衫汉服、右臂狐纹刺青",
    leftTopRole: "主角",
    leftTopName: "沈昭",
    leftMidTitle: "青溪遗孤",
    leftMidCultivation: "禁忌古修",
    leftBotAppearance: "青衫汉服・右臂狐纹",
    midSummary: "十七岁青溪镇唯一幸存者，修持上清《隐景八化》与禁忌古修“六翅金蝉”。",
    medallions: ["隐景八化", "六翅金蝉", "六甲兵符"],
    bottomCols: ["青溪灰雪", "右臂狐纹", "白鹤残气", "血字兵符"],
  },
  expandLabel: "展开",
  spoilerCharactersSummary: "剧透人物区（默认收合）：点击展开后续卷数同伴与贯穿反派",
  spoilerCharactersWarning: "内含卷十八入队同伴“妖风”与中后段贯穿反派“祇陀太子”揭示；未读至中后段者可暂不展开。",
  tocTitle: "卷一章节目录",
  tocLead: "第 1–3 章开放免费试读，第 4–6 章收录于卷一全本（每晚 8 点更新）。",
  freeTag: "免费试读",
  vol1Tag: "卷一全本",
  unlockedTag: "已开通",
  unlockFooterNote: "试读第 1–3 章满意再决定：卷一全本 A$9.90，一次开通，不自动续费。",
  unlockFooterLink: "查看卷一开通说明",
  videosTitle: "影音前导",
  videosLead: "先展示宋画封页，点击后再加载 YouTube 隐私加强播放器（本站不托管原始视频文件）。",
  videoMainTitle: "《九天破妄记》长篇前导视频",
  videoShortTitle: "《九天破妄记》竖屏短片精选",
  loadVideoLabel: "点击加载播放",
  galleryTitle: "宣纸设定图集",
  galleryLead: "以下为前三章及总页可公开展示之宣纸画幅，点击图片可放大查看完整细节。",
  galleryItems: [
    {
      id: "i1-banner",
      src: "/serial-gallery/i1-banner.webp",
      width: 1600,
      height: 918,
      title: "书题主视觉：敢问九霄谁是真・扫开浮雾见星辰",
      caption: "天门碎石、锁链与九霄星象贯通全篇母题。",
    },
    {
      id: "i2-worldoutline",
      src: "/serial-gallery/i2-worldoutline.webp",
      width: 1600,
      height: 756,
      title: "《昭梧・黄泉纪》世界观与剧情纲要导图",
      caption: "核心命题与架构、前置补遗与修炼体系、主线剧情分卷、终章与附录矩阵总览。",
    },
    {
      id: "i3-mindmap",
      src: "/serial-gallery/i3-mindmap.webp",
      width: 1600,
      height: 1623,
      title: "《昭梧・黄泉纪》八大部类脉络全书总图",
      caption: "呈现全五十四卷由底层逻辑、天庭幽冥、妖修自治至历史凶神的八大篇章结构。",
    },
    {
      id: "lingzhi-herbal",
      src: "/serial-gallery/lingzhi-herbal.webp",
      width: 900,
      height: 1200,
      title: "《玄脉流光蔽》灵植本草图",
      caption: "青溪与大孤山秘药谱中所载玄脉灵植，老藤盘旋如云脉，花叶白青、果悬似灯。",
    },
    {
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "剧透设定图：十大伪仙洞天／五岳真形图／十二地支网格",
      caption: "揭示天庭借《五岳真形图》地宫发电抽血与十二元辰网格监控之核心真相（对应卷 30 及卷 38–40）。",
      spoiler: true,
    },
  ],
  spoilerSummary: "剧透设定图区（默认收合）：点击展开卷 30／38–40 核心架构图",
  spoilerWarning: "内含后续中后段卷数（十大伪仙洞天与十二地支抽炁网格）设定揭示，建议已读或不怕剧透之读者再行展开；点击缩图可放大。",
  zoomHint: "点击放大",
  closeLightbox: "关闭大图",
  followTitle: "追更与社群入口",
  followLead: "每晚 8 点更新；可通过下列官方公开社群追踪最新连载动态。",
  followChannels: [
    { id: "threads", label: "Threads", handle: "@zhaowu_offical", href: "https://www.threads.net/@zhaowu_offical" },
    { id: "instagram", label: "Instagram", handle: "@zhaowu_offical", href: "https://www.instagram.com/zhaowu_offical/" },
    { id: "bilibili", label: "Bilibili（B 站）", handle: "UID 3546819348924452", href: "https://space.bilibili.com/3546819348924452" },
    { id: "royalroad", label: "Royal Road", handle: "ZhaowuS (official)", href: "https://www.royalroad.com/profile/1155232" },
  ],
  copyRightTitle: "原创与版权声明",
};

const EN_COPY: SeriesHubCopy = {
  eyebrow: "ZHAOWU · SERIAL ARCHIVE",
  authorSeal: "Zhaowu · S Original",
  title: "The Ninefold Empyrean: A Chronicle of Maya's End",
  titleSub: "《九天破妄記》",
  subtitle: "Who stands true above the Nine Heavens — parting the mist to glimpse the stars",
  updateSchedule: "Updated nightly at 20:00",
  synopsisLead: "Myths do not end because gods disappear — they end when mortal incense can no longer feed divine appetite.",
  synopsisBody:
    "The Yellow Springs lie empty and the wheel of rebirth has stalled. Heaven decrees the Revision of Celestial Law: abandoning incense offerings, the Demon-Suppression Bureau drains dragon veins and living mortals' innate qi straight into celestial wine. Three thousand townsfolk turn to grey ash overnight in Qingxi, leaving seventeen-year-old Shen Zhao alive only because a white crane he once saved jams the array core. Armed with the forbidden Shangqing art Yin Jing Ba Hua and the painful Six-Winged Golden Cicada path, he allies with the Underworld Black Market and Five-Poison allies to ask Nine Heavens for reckoning.",
  sellingPointsTitle: "Series Highlights",
  sellingPoints: [
    "No-system epic myth reconstruction: Chinese dark mythology, bureaucratic heavens & grassroots defiance",
    "Tightly woven clues from Chapter 1: Qingxi's fall, the bloodied White Crane Feather, and underground smuggling networks",
    "Chapters 1–3 free to read with zero ad clutter and local reading progress memory",
  ],
  startReading: "Read Chapter 1",
  vol1TocCta: "Open Volume 1 Reader",
  worldTitle: "Worldbuilding Codex",
  worldLead: "Concise overview from the canonical setting outline; expand any card below or open the spoiler vault for deeper lore.",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "Nine Heavens · Law Revision",
      title: "Innate Qi Harvesting",
      body: "Donghuang Taiyi enforces the Celestial Law Revision, replacing incense with direct extraction of earthly ley-lines and mortal innate qi.",
      detail: "After Jade Pool reveals incense reserves across the three realms have dried up, Earthly and Suppression bureaus treat living townsfolk as harvestable ore — turning Qingxi into ash overnight.",
    },
    {
      id: "huangquan",
      tag: "Yellow Springs · Stalled Cycle",
      title: "Empty Netherworld & Reincarnation Bug",
      body: "Ten Courts ledgers fall out of balance and the cycle of rebirth stalls, leaving souls unable to reincarnate.",
      detail: "Banished Lady Taizhen (Yang Yuhuan) likewise catches between yin and yang, exposing the first fracture inside Heaven's machinery.",
    },
    {
      id: "darknet",
      tag: "Underground · Forbidden Arts",
      title: "Yin-Walking Black Market & Five Poisons",
      body: "As ambient qi runs dry, outcasts rely on the Yin-Walking Black Market, Shangqing Yin Jing Ba Hua, or lethal forbidden arts to survive.",
      detail: "The Six-Winged Golden Cicada uses the body as a furnace to reforge shattered meridians, while Mount Dagu becomes the Five-Poison sanctuary for demoted deities and refugees.",
    },
    {
      id: "orthodoxy",
      tag: "Core Thesis",
      title: "Orthodoxy Is Registry, Not Bloodline",
      body: "Heaven and the Western Buddha Realm divide orthodoxy from heresy strictly by bureaucratic registry rather than virtue.",
      detail: "Unregistered wanderers, outcast immortals, and Five-Poison spirits gradually band together from the underworld margins to challenge the celestial decree.",
    },
  ],
  charactersTitle: "Character Codex",
  charactersLead: "Public Volume 1 figures shown first; expand any card for details, or open the spoiler drawer for later-arc figures.",
  characters: [
    {
      id: "shenzhao",
      role: "Protagonist",
      name: "Shen Zhao",
      title: "Qingxi Survivor · Forbidden Cultivator",
      hasPortraitSlot: true,
      appearanceAndAbility:
        "Seventeen-year-old sole survivor of Qingxi Town; practices forbidden Shangqing Yin Jing Ba Hua and the Six-Winged Golden Cicada.",
      note: "Short tousled hair, celadon hanfu, fox-cloud-wave tattoo along his right arm; carries a strand of pure Taizhen crane qi and Chen Liu's bloodied Liujia Soldier Tally.",
    },
    {
      id: "shopkeeper",
      role: "Ch. 3 Debut",
      name: "The Grand Shopkeeper",
      title: "Underworld Black Market Master",
      appearanceAndAbility:
        "Master of the Ghostwalker Black Market who leaves behind the Yin Jing Ba Hua remnant and bloodied White Crane Feather.",
      note: "Targets Shen Zhao precisely because his name lies outside Heaven's mortal registry, opening a high-stakes pawn bargain in Chapter 3.",
    },
    {
      id: "chenliu",
      role: "Companion",
      name: "Chen Liu",
      title: "Liujia Spirit-Soldier Commander",
      appearanceAndAbility:
        "After Celestial Thunder shatters his legs, he forges spiritual wood and bronze prosthetics to brace Yellow Springs rifts with battered banners.",
      note: "Entrusts his bloodied Liujia Soldier Tally to Shen Zhao, allowing fallen brothers' spirits to answer in battle.",
    },
    {
      id: "jinhua",
      role: "Ally",
      name: "Holy Mother Jinhua",
      title: "Dagushan Five-Poison Sanctuary",
      appearanceAndAbility:
        "Demoted Lingnan deity who reverses Xiangliu venom to fight plague with poison, leading Mount Dagu's medical sanctuary.",
      note: "Shelters maimed children and refugees alongside Dagushan spirits against celestial purges.",
    },
    {
      id: "zhangbanxian",
      role: "Companion",
      name: "Zhang Banxian",
      title: "Yin-Walker Disciple",
      appearanceAndAbility:
        "Wears oversized Daoist robes packed with escape talismans; fiercely cautious yet peerless at underworld paths and array breaking.",
      note: "Protests Shen Zhao's reckless gambits at every step while reliably calculating their lone path out.",
    },
    {
      id: "taizhen",
      role: "Core Clue",
      name: "Lady Taizhen (Yang Yuhuan) & the White Crane Feather",
      title: "Banished Essence · Origin of the Rift",
      appearanceAndAbility:
        "Upon banishment from Jade Pool, her pure breath took crane form; its blood-tipped White Crane Feather shields Shen Zhao through Chapters 1–2.",
      note: "The White Crane Feather serves as an opening relic clue jamming celestial extraction arrays rather than a separate character.",
    },
    {
      id: "yaofeng",
      role: "Later Companion (Spoiler)",
      name: "Yao Feng",
      title: "Crimson Jiaoming Fledgling",
      spoiler: true,
      appearanceAndAbility:
        "Fiery-tempered crimson auspicious fledgling rescued from celestial hunters; summons clean floods against poisoned waterways.",
      note: "Joins the party in Volume 18, trading barbs with Shen Zhao while serving as purifier and breaker of sieges.",
    },
    {
      id: "jituo",
      role: "Main Antagonist (Spoiler)",
      name: "Prince Jituo",
      title: "Buddha-Realm Heresy Taskforce Commander",
      spoiler: true,
      appearanceAndAbility:
        "Bears a serene golden-statue visage masking ruthless lethality, commanding Flying-Cymbal monks to silence all witnesses.",
      note: "Neither greedy nor vain — a chilling true believer purging all three realms for rigid 'bliss' in mid-to-late arcs.",
    },
  ],
  shenzhaoCard: {
    bgSrc: "/serial-gallery/shenzhao-card-bg.webp",
    bgAlt: "Shen Zhao illustrated character codex card frame",
    portraitSrc: "/serial-gallery/shenzhao-portrait.webp",
    portraitAlt: "Shen Zhao portrait: celadon hanfu and right-arm fox tattoo",
    leftTopRole: "Lead",
    leftTopName: "Shen Zhao",
    leftMidTitle: "Qingxi Orphan",
    leftMidCultivation: "Forbidden Art",
    leftBotAppearance: "Celadon robes · Fox sleeve",
    midSummary: "Seventeen-year-old Qingxi survivor practicing Yin Jing Ba Hua and Six-Winged Golden Cicada.",
    medallions: ["Yin Jing Ba Hua", "Golden Cicada", "Liujia Tally"],
    bottomCols: ["Qingxi Ash", "Right Fox Arm", "Crane Essence", "Blood Tally"],
  },
  expandLabel: "More",
  spoilerCharactersSummary: "Spoiler Characters (collapsed by default): Reveal later companions & antagonist",
  spoilerCharactersWarning: "Reveals Vol. 18 companion Yao Feng and mid-late arc antagonist Prince Jituo; keep collapsed if avoiding spoilers.",
  tocTitle: "Volume 1 Chapters",
  tocLead: "Chapters 1–3 are free to read; Chapters 4–6 belong to Volume 1 Complete (updated nightly at 20:00).",
  freeTag: "Free read",
  vol1Tag: "Volume 1",
  unlockedTag: "Unlocked",
  unlockFooterNote: "Read Chapters 1–3 free first. Volume 1 Complete is a one-time A$9.90 unlock with no auto-renewal.",
  unlockFooterLink: "Volume 1 unlock details",
  videosTitle: "Trailers & Shorts",
  videosLead: "Song-painted covers shown upfront; privacy-enhanced YouTube players load only after you click play.",
  videoMainTitle: "The Ninefold Empyrean: A Chronicle of Maya's End — Feature Trailer",
  videoShortTitle: "The Ninefold Empyrean: A Chronicle of Maya's End — Vertical Short",
  loadVideoLabel: "Click to play video",
  galleryTitle: "Rice-Paper Visual Archive",
  galleryLead: "Early non-spoiler spreads and outlines curated for Volume 1 readers; click any artwork to inspect full size.",
  galleryItems: [
    {
      id: "i1-banner",
      src: "/serial-gallery/i1-banner.webp",
      width: 1600,
      height: 918,
      title: "Key Banner: Questioning Nine Heavens",
      caption: "Shattered heavenly gates, chains and astral charts framing the central conflict.",
    },
    {
      id: "i2-worldoutline",
      src: "/serial-gallery/i2-worldoutline.webp",
      width: 1600,
      height: 756,
      title: "Worldview & Structural Outline",
      caption: "Overview across core thesis, cultivation system, volume arcs and appendices.",
    },
    {
      id: "i3-mindmap",
      src: "/serial-gallery/i3-mindmap.webp",
      width: 1600,
      height: 1623,
      title: "Eight-Branch Saga Taxonomy",
      caption: "From Celestial Bureaucracy and Yellow Springs Justice to Ancient Cultivation and Outer Realms.",
    },
    {
      id: "lingzhi-herbal",
      src: "/serial-gallery/lingzhi-herbal.webp",
      width: 900,
      height: 1200,
      title: "Botanical Plate: Xuanmai Flowing-Light Canopy (「玄脈流光蔽」)",
      caption: "Spiral spirit-vine preserved in the Qingxi and Mount Dagu materia medica.",
    },
    {
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "Spoiler Diagram: Ten False Caves & Twelve Branch Grid",
      caption: "Mid-late arc reveal (Vols. 30 & 38–40): Five Mountains ley-line pump feeding Heaven.",
      spoiler: true,
    },
  ],
  spoilerSummary: "Spoiler Diagrams (collapsed by default): Reveal Vol. 30 / 38–40 world machinery diagram",
  spoilerWarning: "Contains mid-series worldbuilding spoilers (Ten False Immortal Caves & Twelve Branch Extraction Grid). Expand only if caught up or spoiler-safe.",
  zoomHint: "Click to enlarge",
  closeLightbox: "Close lightbox",
  followTitle: "Follow Updates",
  followLead: "Updated nightly at 20:00. Follow official release notices across active channels below.",
  followChannels: [
    { id: "threads", label: "Threads", handle: "@zhaowu_offical", href: "https://www.threads.net/@zhaowu_offical" },
    { id: "instagram", label: "Instagram", handle: "@zhaowu_offical", href: "https://www.instagram.com/zhaowu_offical/" },
    { id: "bilibili", label: "Bilibili", handle: "UID 3546819348924452", href: "https://space.bilibili.com/3546819348924452" },
    { id: "royalroad", label: "Royal Road", handle: "ZhaowuS (official)", href: "https://www.royalroad.com/profile/1155232" },
  ],
  copyRightTitle: "Original Work & Copyright",
};

export function seriesHubCopy(locale: Locale): SeriesHubCopy {
  const norm = normalizeHubLocale(locale);
  if (norm === "zh-Hans") return ZH_HANS_COPY;
  if (norm === "en") return EN_COPY;
  return ZH_HANT_COPY;
}
