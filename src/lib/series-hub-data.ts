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
};

export type CharacterEntry = {
  id: string;
  role: string;
  name: string;
  title: string;
  appearanceAndAbility: string;
  note: string;
  portraitReserve?: string;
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

export type SeriesHubCopy = {
  eyebrow: string;
  authorSeal: string;
  title: string;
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

export const SERIES_VIDEOS = {
  mainEmbed: "https://www.youtube-nocookie.com/embed/xPfHJAxC0sU",
  shortEmbed: "https://www.youtube-nocookie.com/embed/5jEMBxxCFYA",
} as const;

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
  worldLead: "據《設定－最終封版總綱》與前三章已揭示脈絡整理；後續卷次深層結構另收於下方預設收合之劇透區。",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "九天・天條改制",
      title: "香火枯竭後的靈炁收割",
      body: "瑤池金母壽宴見三界香火見底，東皇太一頒布「天條改制」，棄香火供奉，改由鎮魔司與地司直接抽取山川地脈與活人先天靈炁維繫天庭運轉。",
    },
    {
      id: "huangquan",
      tag: "黃泉・輪迴卡頓",
      title: "黃泉空無一魂與轉世異常",
      body: "陰司編冊冗漏、十殿閻羅帳目失衡，輪迴滯塞使亡魂無法正常投胎；太真夫人（楊玉環）被貶下凡時魂魄卡在陰陽交界，成為天庭體系第一道裂痕。",
    },
    {
      id: "darknet",
      tag: "左道・古修禁術",
      title: "走陰黑市、六翅金蟬與大孤山",
      body: "靈氣枯竭下，凡人與左道唯有借東陵聖母走陰黑市、上清《隱景八化》或極端危險的禁忌古修「六翅金蟬」偷渡求生；大孤山則成為受貶左道與流民的五毒庇護所。",
    },
    {
      id: "orthodoxy",
      tag: "核心命題",
      title: "正統不是血統，是編制",
      body: "天庭與佛國以編制戶口劃定「正統」與「異端」，將失勢舊神、未入冊幼童與邊緣妖修逐出秩序之外，最終引發大裂隙災異反噬。",
    },
  ],
  charactersTitle: "主要人物圖鑑",
  charactersLead: "依《設定－最終封版總綱》與卷一已上線篇章收錄，未在總綱與正文出現之人物不予收錄。",
  characters: [
    {
      id: "shenzhao",
      role: "主角",
      name: "沈昭（Shen Zhao）",
      title: "青溪鎮遺孤・禁忌古修",
      appearanceAndAbility:
        "十七歲，青溪鎮遭天庭抽炁覆滅後的唯一倖存者。性格冷靜隱忍、信奉以牙還牙。修持《隱景八化》與六翅金蟬古修，身有反噬紋路，並藏殘血六甲兵符。",
      note: "外觀定稿：短髮、青衫漢服、寫實骨相，右臂有彩色刺青（狐狸、灰雲、漩渦、翅膀、浪）。因早年救下太真所化白鶴，體內沾染一縷太真元氣。",
      portraitReserve: "人物肖像保留位（待含右臂刺青之宋畫工筆乾淨重畫版補入，原含浮水印參照圖不上線）",
    },
    {
      id: "shopkeeper",
      role: "第三章登場",
      name: "大掌櫃",
      title: "走陰黑市主事",
      appearanceAndAbility:
        "走陰黑市掌櫃，於破道觀遺下《隱景八化》殘卷與借予沈昭染血白鶴羽，並持黑鐵匣封印的六翅金蟬。",
      note: "看中沈昭這條未上天庭戶口本的亡命之身，於第 3 章與其展開交易與試探。",
    },
    {
      id: "chenliu",
      role: "核心同伴一",
      name: "陳六（Chen Liu）",
      title: "過山瑤・六甲神兵首領",
      appearanceAndAbility:
        "過山瑤「五百伙子」之首。遭天庭雷部劈碎下肢後以靈木青銅打造義肢，背負殘破戰旗，以肉身補綴黃泉裂隙。",
      note: "於危難中將染血「六甲兵符」託付沈昭，殘魂亦可隨兵符顯靈助陣。",
    },
    {
      id: "jinhua",
      role: "左道盟友",
      name: "金花聖母",
      title: "大孤山五毒庇護所主事",
      appearanceAndAbility:
        "原嶺南送子神，遭天庭貶為左道。逆用相柳毒理以毒攻毒，率五毒醫療隊在大孤山救治流民與殘缺孩童。",
      note: "與血結魔君、骷髏鬼王共建反抗根據地，成為主角團抗衡瘟疫與官軍的重要後盾。",
    },
    {
      id: "zhangbanxian",
      role: "核心同伴三",
      name: "張半仙（Zhang Banxian）",
      title: "走陰人張鬼靈親傳弟子",
      appearanceAndAbility:
        "永遠穿著寬大道袍、隨身揣滿各類保命符籙，極度惜命卻擅長情報蒐集、引路走陰與陣法破解。",
      note: "總在吐槽沈昭的瘋狂計畫，卻屢次於關鍵時刻算出唯一生路。",
    },
    {
      id: "yaofeng",
      role: "核心同伴二",
      name: "妖風（Yao Feng）",
      title: "赤紅焦明幼崽",
      appearanceAndAbility:
        "族群遭天庭獵殺的焦明幼崽，渾身赤紅、脾氣暴躁，動輒啄人腦門，擅引洪流沖刷遭天庭污染的毒水源。",
      note: "自卷十八獲救後同行，兼任水火破局戰力與團隊活寶。",
    },
    {
      id: "jituo",
      role: "貫穿線反派",
      name: "祇陀太子",
      title: "佛國異端特遣隊最高指揮官",
      appearanceAndAbility:
        "生就金身佛像般面容卻殺意凜冽，麾下統領飛鈸禪師、鐵頭禪師等特工部隊，執行抹口與追殺。",
      note: "不貪財不好色，真心信奉以清洗三界換取「極樂」的極端完美主義者。",
    },
    {
      id: "taizhen",
      role: "核心因果線索",
      name: "太真夫人（楊玉環）與白鶴羽",
      title: "被貶仙格・系統裂痕之源",
      appearanceAndAbility:
        "於瑤池頂撞金母後被剝離神格貶下凡間；臨貶時剝離一縷至純元氣化作白鶴，遺落雪白帶血的「白鶴羽」予沈昭護命。",
      note: "（註：「白鶴羽」於卷一前兩章為靈禽羽翼線索物，非獨立人名。）",
    },
  ],
  tocTitle: "卷一章節目錄",
  tocLead: "第 1–3 章開放免費試讀，第 4–6 章收錄於卷一全本（每晚 8 點更新）。",
  freeTag: "免費試讀",
  vol1Tag: "卷一全本",
  unlockedTag: "已開通",
  unlockFooterNote: "試讀第 1–3 章滿意再決定：卷一全本 A$9.90，一次開通，不自動續費。",
  unlockFooterLink: "查看卷一開通說明",
  videosTitle: "影音前導",
  videosLead: "長篇主題前導片與豎屏短片，點擊播放後再行載入（採用隱私加強模式，本站不託管原始影片檔）。",
  videoMainTitle: "《九天破妄記》長篇前導影片",
  videoShortTitle: "《九天破妄記》豎屏短片精選",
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
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "劇透設定圖：十大偽仙洞天／五岳真形圖／十二地支網格",
      caption: "揭示天庭藉《五岳真形圖》地宮發電抽血與十二元辰網格監控之核心真相（對應卷 30 及卷 38–40）。",
      spoiler: true,
    },
  ],
  spoilerSummary: "劇透區（預設收合）：點擊展開卷 30／38–40 核心世界觀架構圖",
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
  worldLead: "据《设定－最终封版总纲》与前三章已揭示脉络整理；后续卷次深层结构另收于下方默认收合之剧透区。",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "九天・天条改制",
      title: "香火枯竭后的灵炁收割",
      body: "瑶池金母寿宴见三界香火见底，东皇太一颁布“天条改制”，弃香火供奉，改由镇魔司与地司直接抽取山川地脉与活人先天灵炁维系天庭运转。",
    },
    {
      id: "huangquan",
      tag: "黄泉・轮回卡顿",
      title: "黄泉空无一魂与转世异常",
      body: "阴司编册冗漏、十殿阎罗账目失衡，轮回滞塞使亡魂无法正常投胎；太真夫人（杨玉环）被贬下凡时魂魄卡在阴阳交界，成为天庭体系第一道裂痕。",
    },
    {
      id: "darknet",
      tag: "左道・古修禁术",
      title: "走阴黑市、六翅金蝉与大孤山",
      body: "灵气枯竭下，凡人与左道唯有借东陵圣母走阴黑市、上清《隐景八化》或极端危险的禁忌古修“六翅金蝉”偷渡求生；大孤山则成为受贬左道与流民的五毒庇护所。",
    },
    {
      id: "orthodoxy",
      tag: "核心命题",
      title: "正统不是血统，是编制",
      body: "天庭与佛国以编制户口划定“正统”与“异端”，将失势旧神、未入册幼童与边缘妖修逐出秩序之外，最终引发大裂隙灾异反噬。",
    },
  ],
  charactersTitle: "主要人物图鉴",
  charactersLead: "依《设定－最终封版总纲》与卷一已上线篇章收录，未在总纲与正文出现之人物不予收录。",
  characters: [
    {
      id: "shenzhao",
      role: "主角",
      name: "沈昭（Shen Zhao）",
      title: "青溪镇遗孤・禁忌古修",
      appearanceAndAbility:
        "十七岁，青溪镇遭天庭抽炁覆灭后的唯一幸存者。性格冷静隐忍、信奉以牙还牙。修持《隐景八化》与六翅金蝉古修，身有反噬纹路，并藏残血六甲兵符。",
      note: "外观定稿：短发、青衫汉服、写实骨相，右臂有彩色刺青（狐狸、灰云、漩涡、翅膀、浪）。因早年救下太真所化白鹤，体内沾染一缕太真元气。",
      portraitReserve: "人物肖像保留位（待含右臂刺青之宋画工笔干净重画版补入，原含水印参照图不上线）",
    },
    {
      id: "shopkeeper",
      role: "第三章登场",
      name: "大掌柜",
      title: "走阴黑市主事",
      appearanceAndAbility:
        "走阴黑市掌柜，于破道观遗下《隐景八化》残卷与借予沈昭染血白鹤羽，并持黑铁匣封印的六翅金蝉。",
      note: "看中沈昭这条未上天庭户口本的亡命之身，于第 3 章与其展开交易与试探。",
    },
    {
      id: "chenliu",
      role: "核心同伴一",
      name: "陈六（Chen Liu）",
      title: "过山瑶・六甲神兵首领",
      appearanceAndAbility:
        "过山瑶“五百伙子”之首。遭天庭雷部劈碎下肢后以灵木青铜打造义肢，背负残破战旗，以肉身补缀黄泉裂隙。",
      note: "于危难中将染血“六甲兵符”托付沈昭，残魂亦可随兵符显灵助阵。",
    },
    {
      id: "jinhua",
      role: "左道盟友",
      name: "金花圣母",
      title: "大孤山五毒庇护所主事",
      appearanceAndAbility:
        "原岭南送子神，遭天庭贬为左道。逆用相柳毒理以毒攻毒，率五毒医疗队在大孤山救治流民与残缺孩童。",
      note: "与血结魔君、骷髅鬼王共建反抗根据地，成为主角团抗衡瘟疫与官军的重要后盾。",
    },
    {
      id: "zhangbanxian",
      role: "核心同伴三",
      name: "张半仙（Zhang Banxian）",
      title: "走阴人张鬼灵亲传弟子",
      appearanceAndAbility:
        "永远穿着宽大道袍、随身揣满各类保命符箓，极度惜命却擅长情报搜集、引路走阴与阵法破解。",
      note: "总在吐槽沈昭的疯狂计划，却屡次于关键时刻算出唯一生路。",
    },
    {
      id: "yaofeng",
      role: "核心同伴二",
      name: "妖风（Yao Feng）",
      title: "赤红焦明幼崽",
      appearanceAndAbility:
        "族群遭天庭猎杀的焦明幼崽，浑身赤红、脾气暴躁，动辄啄人脑门，擅引洪流冲刷遭天庭污染的毒水源。",
      note: "自卷十八获救后同行，兼任水火破局战力与团队活宝。",
    },
    {
      id: "jituo",
      role: "贯穿线反派",
      name: "祇陀太子",
      title: "佛国异端特遣队最高指挥官",
      appearanceAndAbility:
        "生就金身佛像般面容却杀意凛冽，麾下统领飞钹禅师、铁头禅师等特工部队，执行灭口与追杀。",
      note: "不贪财不好色，真心信奉以清洗三界换取“极乐”的极端完美主义者。",
    },
    {
      id: "taizhen",
      role: "核心因果线索",
      name: "太真夫人（杨玉环）与白鹤羽",
      title: "被贬仙格・系统裂痕之源",
      appearanceAndAbility:
        "于瑶池顶撞金母后被剥离神格贬下凡间；临贬时剥离一缕至纯元气化作白鹤，遗落雪白带血的“白鹤羽”予沈昭护命。",
      note: "（注：“白鹤羽”于卷一前两章为灵禽羽翼线索物，非独立人名。）",
    },
  ],
  tocTitle: "卷一章节目录",
  tocLead: "第 1–3 章开放免费试读，第 4–6 章收录于卷一全本（每晚 8 点更新）。",
  freeTag: "免费试读",
  vol1Tag: "卷一全本",
  unlockedTag: "已开通",
  unlockFooterNote: "试读第 1–3 章满意再决定：卷一全本 A$9.90，一次开通，不自动续费。",
  unlockFooterLink: "查看卷一开通说明",
  videosTitle: "影音前导",
  videosLead: "长篇主题前导片与竖屏短片，点击播放后再行加载（采用隐私加强模式，本站不托管原始视频文件）。",
  videoMainTitle: "《九天破妄记》长篇前导视频",
  videoShortTitle: "《九天破妄记》竖屏短片精选",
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
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "剧透设定图：十大伪仙洞天／五岳真形图／十二地支网格",
      caption: "揭示天庭借《五岳真形图》地宫发电抽血与十二元辰网格监控之核心真相（对应卷 30 及卷 38–40）。",
      spoiler: true,
    },
  ],
  spoilerSummary: "剧透区（默认收合）：点击展开卷 30／38–40 核心世界观架构图",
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
  title: "Nine Heavens: Breaking the Illusion",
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
  worldLead: "Compiled strictly from the canonical setting outline and Volumes 1–6 setup; later-arc diagrams live inside the collapsed spoiler vault below.",
  worldPillars: [
    {
      id: "tian-tiao",
      tag: "Nine Heavens · Law Revision",
      title: "Innate Qi Harvesting",
      body: "Discovering incense has dried up across three realms, Donghuang Taiyi enforces the Law Revision: Celestial agents directly extract earthly ley-lines and mortal innate qi.",
    },
    {
      id: "huangquan",
      tag: "Yellow Springs · Stalled Cycle",
      title: "Empty Netherworld & Reincarnation Bug",
      body: "Ten Courts ledgers collapse and souls back up without passage; Lady Taizhen (Yang Yuhuan) gets trapped between yin and yang during banishment — exposing Heaven's systemic rot.",
    },
    {
      id: "darknet",
      tag: "Underground · Forbidden Arts",
      title: "Yin-Walking Black Market & Five Poisons",
      body: "With ambient qi exhausted, outcasts rely on Dongling Shengmu's underground market, Yin Jing Ba Hua, risky Six-Winged Golden Cicada refinement, and Jinhua's Dagushan sanctuary.",
    },
    {
      id: "orthodoxy",
      tag: "Core Thesis",
      title: "Orthodoxy Is Registry, Not Bloodline",
      body: "Heaven and the Western Buddha Realm sort deities and mortals by bureaucratic registry rather than virtue, driving the Great Rift calamity.",
    },
  ],
  charactersTitle: "Character Codex",
  charactersLead: "Verified strictly against the canonical master outline and published Chapters 1–3; unverified names are omitted.",
  characters: [
    {
      id: "shenzhao",
      role: "Protagonist",
      name: "Shen Zhao",
      title: "Qingxi Survivor · Forbidden Cultivator",
      appearanceAndAbility:
        "Seventeen-year-old survivor of Qingxi Town. Calm, relentless, wielding Shangqing concealment (Yin Jing Ba Hua), Six-Winged Golden Cicada backlash marks, and Chen Liu's tally.",
      note: "Canonical look: short tousled hair, layered celadon hanfu, realistic bone structure, colorful fox/cloud/wave tattoo strictly on his right arm. Carries pure Taizhen essence from saving a white crane.",
      portraitReserve: "Portrait slot reserved (awaiting clean tattooed Song-gongbi redraw; no watermarked reference sheets published)",
    },
    {
      id: "shopkeeper",
      role: "Ch. 3 Debut",
      name: "The Grand Shopkeeper",
      title: "Underworld Black Market Master",
      appearanceAndAbility:
        "Leaves the Yin Jing Ba Hua scroll remnant and stained White Crane Feather at the ruined shrine; guards the iron box holding the Six-Winged Golden Cicada.",
      note: "Targets Shen Zhao precisely because his life falls outside Heaven's mortal registry.",
    },
    {
      id: "chenliu",
      role: "Companion I",
      name: "Chen Liu",
      title: "Liujia Spirit-Soldier Commander",
      appearanceAndAbility:
        "After Celestial Thunder Ministry shatters his lower body, he forges spiritual wood and bronze prosthetics to plug Yellow Springs rifts with broken war banners.",
      note: "Entrusts his bloodied Liujia Soldier Tally to Shen Zhao as both shield and vow.",
    },
    {
      id: "jinhua",
      role: "Ally",
      name: "Holy Mother Jinhua",
      title: "Dagushan Five-Poison Sanctuary",
      appearanceAndAbility:
        "Demoted Lingnan deity who reverses Xiangliu venom to fight plague with poison, sheltering abandoned mortals and maimed children.",
      note: "Leads Dagushan's medical rebels against corrupt celestial quarantine decrees.",
    },
    {
      id: "zhangbanxian",
      role: "Companion III",
      name: "Zhang Banxian",
      title: "Yin-Walker Disciple",
      appearanceAndAbility:
        "Disciple of Zhang Guiling; wears oversized Daoist robes packed with escape talismans, fiercely cautious yet unmatched at underworld navigation and wards.",
      note: "Questions Shen Zhao's boldest gambits while consistently finding the lone escape path.",
    },
    {
      id: "yaofeng",
      role: "Companion II",
      name: "Yao Feng",
      title: "Crimson Jiaoming Fledgling",
      appearanceAndAbility:
        "Fiery-tempered crimson auspicious fledgling rescued from celestial hunters; commands floods that wash away poisoned waterways.",
      note: "Bickers constantly with Shen Zhao while serving as purifier and mount.",
    },
    {
      id: "jituo",
      role: "Main Antagonist",
      name: "Prince Jituo",
      title: "Buddha-Realm Heresy Taskforce Commander",
      appearanceAndAbility:
        "Bears a serene golden-statue visage masking ruthless lethality, commanding Flying-Cymbal monks and mechanized enforcers.",
      note: "Neither greedy nor vain — a chilling true believer in purging all three realms.",
    },
    {
      id: "taizhen",
      role: "Core Clue",
      name: "Lady Taizhen (Yang Yuhuan) & the White Crane Feather",
      title: "Banished Essence · Origin of the Rift",
      appearanceAndAbility:
        "Upon banishment from Jade Pool, her separated pure breath took form as a white crane whose blood-tipped feather twice saves Shen Zhao in Chapters 1–2.",
      note: "(Note: the White Crane Feather is a relic clue in Chapters 1–2, not an individual character.)",
    },
  ],
  tocTitle: "Volume 1 Chapters",
  tocLead: "Chapters 1–3 are free to read; Chapters 4–6 belong to Volume 1 Complete (updated nightly at 20:00).",
  freeTag: "Free read",
  vol1Tag: "Volume 1",
  unlockedTag: "Unlocked",
  unlockFooterNote: "Read Chapters 1–3 free first. Volume 1 Complete is a one-time A$9.90 unlock with no auto-renewal.",
  unlockFooterLink: "Volume 1 unlock details",
  videosTitle: "Trailers & Shorts",
  videosLead: "Privacy-enhanced YouTube embeds loaded lazily on demand (no video files hosted in repository).",
  videoMainTitle: "Jiu Tian Po Wang Ji — Feature Trailer",
  videoShortTitle: "Jiu Tian Po Wang Ji — Vertical Short",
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
      id: "i4-tengrotto",
      src: "/serial-gallery/i4-tengrotto.webp",
      width: 1600,
      height: 915,
      title: "Spoiler Diagram: Ten False Caves & Twelve Branch Grid",
      caption: "Mid-late arc reveal (Vols. 30 & 38–40): Five Mountains ley-line pump feeding Heaven.",
      spoiler: true,
    },
  ],
  spoilerSummary: "Spoiler Vault (collapsed by default): Reveal Vol. 30 / 38–40 world machinery diagram",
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
