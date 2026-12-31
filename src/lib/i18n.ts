import { create } from "zustand";

export type Locale = "zh-Hant" | "zh-Hans" | "en";

type Entry = readonly [string, string];

const TABLE = {
  brand: ["昭梧", "昭梧"],
  tagline: ["昭於未見，梧於有歸", "昭于未见，梧于有归"],
  manifesto: ["昭於未見，梧於有歸。", "昭于未见，梧于有归。"],
  introAria: ["昭梧正在載入", "昭梧正在载入"],
  introLoadingAuth: ["正在載入帳號與報告資料", "正在载入账号与报告资料"],
  introLoadingPage: ["正在完成頁面準備", "正在完成页面准备"],
  introSkip: ["跳過動畫", "跳过动画"],
  heroKicker: ["命理 · 時機 · 選擇", "命理 · 时机 · 选择"],
  heroSlogan: ["昭於未見，梧於有歸。", "昭于未见，梧于有归。"],
  heroLead: [
    "知命，不是認命；是看清之後，知道往哪裡走。",
    "知命，不是认命；是看清之后，知道往哪里走。",
  ],
  heroBody: [
    "昭梧以命理為鏡，觀其時、察其勢、明其路。看見尚未顯形的端倪，也為每一次選擇留一處可棲之地。",
    "昭梧以命理为镜，观其时、察其势、明其路。看见尚未显形的端倪，也为每一次选择留一处可栖之地。",
  ],
  heroEnglish: [
    "See what lies unseen. Find where you belong.",
    "See what lies unseen. Find where you belong.",
  ],
  heroSign: ["見勢 · 知時 · 有歸", "见势 · 知时 · 有归"],
  m1: [
    "命理不是宿命，而是理解自己的方法；",
    "命理不是宿命，而是理解自己的方法；",
  ],
  m2: [
    "運勢不是答案，而是看見時機的能力；",
    "运势不是答案，而是看见时机的能力；",
  ],
  m3: [
    "真正改變人生的，始終是每一次清醒而有意識的選擇。",
    "真正改变人生的，始终是每一次清醒而有意识的选择。",
  ],
  product: ["人生節奏與選擇分析", "人生节奏与选择分析"],
  start: ["開始我的分析", "开始我的分析"],
  navHome: ["首頁", "首页"],
  navMine: ["我的昭梧", "我的昭梧"],
  navLogin: ["登入", "登录"],
  navAdmin: ["後台", "后台"],
  logout: ["退出登入", "退出登录"],
  language: ["語言", "语言"],
  today: ["昭梧今日總覽", "昭梧今日总览"],
  todayStem: ["今日干支", "今日干支"],
  todayTheme: ["今日主題", "今日主题"],
  yi: ["今日宜", "今日宜"],
  ji: ["今日忌", "今日忌"],
  jieqi: ["節氣", "节气"],
  chong: ["沖", "冲"],
  sha: ["煞", "煞"],
  lunar: ["農曆", "农历"],
  formTitle: ["四柱八字", "四柱八字"],
  formLead: [
    "填出生證明上的日期、時間和城市，其餘交給系統。",
    "填出生证明上的日期、时间和城市，其余交给系统。",
  ],
  question: ["你現在最想知道什麼？", "你现在最想知道什么？"],
  qPh: [
    "例如：這份工作要不要繼續？我現在最該先處理什麼？",
    "例如：这份工作要不要继续？我现在最该先处理什么？",
  ],
  year: ["年", "年"],
  month: ["月", "月"],
  day: ["日", "日"],
  time: ["出生時間", "出生时间"],
  timeUnknown: ["時間不確定，時柱與命宮留白", "时间不确定，时柱与命宫留白"],
  gender: ["性別（排大運）", "性别（排大运）"],
  male: ["男", "男"],
  female: ["女", "女"],
  unset: ["先不提供", "先不提供"],
  relation: ["感情需求類型", "感情需求类型"],
  relAny: ["不限", "不限"],
  relHet: ["異性緣", "异性缘"],
  relSame: ["同性／多元", "同性／多元"],
  relHint: [
    "只用於感情問題的方向判斷，不影響其他分析。",
    "只用于感情问题的方向判断，不影响其他分析。",
  ],
  city: ["出生城市／國家", "出生城市／国家"],
  cityPh: ["請輸入出生城市與國家", "请输入出生城市与国家"],
  popularCities: ["常用城市", "常用城市"],
  liveCity: ["目前居住城市（選填）", "目前居住城市（选填）"],
  optional: ["選填", "选填"],
  liveHint: [
    "只修正南北半球、季節與生活節奏，不改變出生八字。",
    "只修正南北半球、季节与生活节奏，不改变出生八字。",
  ],
  hourPh: ["時 0–23", "时 0–23"],
  minutePh: ["分 0–59", "分 0–59"],
  solar: ["套用真太陽時校正", "套用真太阳时校正"],
  zi: ["子時換日", "子时换日"],
  ziLate: ["晚子換日（23 時起算次日）", "晚子换日（23 时起算次日）"],
  ziMid: ["子時不換日（以午夜為界）", "子时不换日（以午夜为界）"],
  analyze: ["開始分析", "开始分析"],
  analyzing: ["正在建立命盤…", "正在建立命盘…"],
  locating: ["正在換算出生地時間…", "正在换算出生地时间…"],
  remembered: [
    "已帶入你上次保存的出生資料，可以直接修改。",
    "已带入你上次保存的出生资料，可以直接修改。",
  ],
  errCity: [
    "請從搜尋結果選擇出生城市與國家。",
    "请从搜索结果选择出生城市与国家。",
  ],
  errDate: [
    "這個日期不存在，請重新確認月份與日。",
    "这个日期不存在，请重新确认月份与日。",
  ],
  errQuestion: ["請先寫下你真正想問的問題。", "请先写下你真正想问的问题。"],
  errAnalyze: [
    "分析暫時未能完成，請檢查資料後再試。",
    "分析暂时未能完成，请检查资料后再试。",
  ],
  faq: ["常見問題", "常见问题"],
  faq1q: ["分析依據是什麼？", "分析依据是什么？"],
  faq1a: [
    "昭梧以傳統子平八字為唯一主判。前世／六道題走達摩一掌經確定性排盤，零額外 AI。紫微、西占等未接入獨立排盤前，只標示資料未接入，不拿八字反推。",
    "昭梧以传统子平八字为唯一主判。前世／六道题走达摩一掌经确定性排盘，零额外 AI。紫微、西占等未接入独立排盘前，只标示资料未接入，不拿八字反推。",
  ],
  faq2q: ["分析結果一定準確嗎？", "分析结果一定准确吗？"],
  faq2a: [
    "不保證任何事件一定發生。八字用來整理結構、時機與較高機率的課題；現實中的資源、選擇與行動仍會改變結果。",
    "不保证任何事件一定发生。八字用来整理结构、时机与较高机率的课题；现实中的资源、选择与行动仍会改变结果。",
  ],
  faq3q: ["我的資料會保存嗎？", "我的资料会保存吗？"],
  faq3a: [
    "登入後可把報告存到「我的昭梧」。未登入的分析只留在這次瀏覽。你也可以隨時刪除已保存的報告。",
    "登录后可把报告存到「我的昭梧」。未登录的分析只留在这次浏览。你也可以随时删除已保存的报告。",
  ],
  resultQ: ["你的分析結果", "你的分析结果"],
  resultA: ["問題直答", "问题直答"],
  chart: ["你的八字", "你的八字"],
  dayMaster: ["日主", "日主"],
  monthLing: ["月令", "月令"],
  nayin: ["納音", "纳音"],
  shishen: ["十神", "十神"],
  hide: ["藏干", "藏干"],
  dishi: ["十二長生", "十二长生"],
  xunkong: ["旬空", "旬空"],
  wuxing: ["旺衰底盤", "旺衰底盘"],
  favorEl: ["流通粗候選", "流通粗候选"],
  drainEl: ["暫不必放大", "暂不必放大"],
  useful: ["可參考的流通方向", "可参考的流通方向"],
  drain: ["暫不必放大", "暂不必放大"],
  strength: ["旺衰底盤", "旺衰底盘"],
  dayun: ["大運節奏", "大运节奏"],
  rhythm: ["你的整體人生節奏", "你的整体人生节奏"],
  life: ["生活使用說明", "生活使用说明"],
  work: ["工作", "工作"],
  love: ["感情", "感情"],
  money: ["財務", "财务"],
  body: ["身心", "身心"],
  home: ["家宅", "家宅"],
  action: ["一個最高優先行動", "一个最高优先行动"],
  guide: ["顏色、方位與時段", "颜色、方位与时段"],
  favor: ["較有利", "较有利"],
  rest: ["目前不必刻意放大", "目前不必刻意放大"],
  pet: ["寵物取象", "宠物取象"],
  provenance: ["排盤來源", "排盘来源"],
  full: ["白話完整報告", "白话完整报告"],
  genFull: ["查看完整九頁報告", "查看完整九页报告"],
  generating: ["正在整理完整九頁報告…", "正在整理完整九页报告…"],
  save: ["保存到我的昭梧", "保存到我的昭梧"],
  saved: ["已保存", "已保存"],
  needLogin: ["登入後即可保存與續看。", "登录后即可保存与续看。"],
  reset: ["重新開始", "重新开始"],
  disclaimer: [
    "以上屬傳統文化與象徵性解讀，用來理解人生慣性、選擇與課題，不替代醫療、法律或財務判斷。",
    "以上属传统文化与象征性解读，用来理解人生惯性、选择与课题，不替代医疗、法律或财务判断。",
  ],
  mineLead: [
    "同一帳號保存你的出生檔案、歷次問題與完整報告。",
    "同一账号保存你的出生档案、历次问题与完整报告。",
  ],
  emptyMine: [
    "帳號內還沒有報告。完成一次分析後，可保存到這裡。",
    "账号内还没有报告。完成一次分析后，可保存到这里。",
  ],
  open: ["查看", "查看"],
  del: ["刪除", "删除"],
  loginTitle: ["登入昭梧", "登录昭梧"],
  loginLead: [
    "登入後，完整報告會自動保存到「我的昭梧」。",
    "登录后，完整报告会自动保存到「我的昭梧」。",
  ],
  loginPageLead: [
    "登入後會保存出生資料與最近報告，可隨時在不同裝置查看。",
    "登录后会保存出生资料与最近报告，可随时在不同设备查看。",
  ],
  loginTab: ["登入", "登录"],
  signupTab: ["註冊", "注册"],
  signupTitle: ["建立昭梧帳號", "建立昭梧账号"],
  displayName: ["稱呼", "称呼"],
  displayNamePh: ["你的稱呼", "你的称呼"],
  password: ["密碼", "密码"],
  passwordPh: ["至少 8 位", "至少 8 位"],
  processing: ["處理中…", "处理中…"],
  createAccount: ["建立帳號", "建立账号"],
  loginUnavailable: ["登入服務尚未配置完成。", "登录服务尚未配置完成。"],
  loginValidation: [
    "請輸入有效 Email，密碼至少 8 位。",
    "请输入有效 Email，密码至少 8 位。",
  ],
  accountCreated: [
    "帳號已建立。請到 Email 完成確認後，再回來登入。",
    "账号已建立。请到 Email 完成确认后，再回来登录。",
  ],
  invalidCredentials: ["Email 或密碼不正確。", "Email 或密码不正确。"],
  loginFailed: ["登入失敗。", "登录失败。"],
  loggedInTitle: ["已登入昭梧", "已登录昭梧"],
  enterMine: ["進入我的昭梧", "进入我的昭梧"],
  owner: ["站主", "站主"],
  withGoogle: ["使用 Google 繼續", "使用 Google 继续"],
  withApple: ["使用 Apple 繼續", "使用 Apple 继续"],
  withX: ["使用 X 繼續", "使用 X 继续"],
  orEmail: ["或使用 Email", "或使用 Email"],
  backHome: ["返回首頁", "返回首页"],
  steps: ["三步完成，不需要先懂命理", "三步完成，不需要先懂命理"],
  s1: ["寫下你真正想問的問題", "写下你真正想问的问题"],
  s2: ["填出生日期、時間與城市", "填出生日期、时间与城市"],
  s3: ["先看直答，再閱讀完整報告", "先看直答，再阅读完整报告"],
  accountAdmin: ["帳號／後台", "账号／后台"],
  methodKicker: ["方法透明 · 邊界清楚", "方法透明 · 边界清楚"],
  methodTitle: [
    "不是多講玄學，而是先把能算與不能算說清楚",
    "不是多讲玄学，而是先把能算与不能算说清楚",
  ],
  methodLead: [
    "昭梧把已接入的方法、尚未接入的資料與判斷邊界公開呈現，避免用漂亮話術冒充結論。",
    "昭梧把已接入的方法、尚未接入的资料与判断边界公开呈现，避免用漂亮话术冒充结论。",
  ],
  proofPrimaryTitle: ["子平主判", "子平主判"],
  proofPrimaryBody: [
    "以子平八字作唯一核心主判，先回答問題，再展示命盤與依據。",
    "以子平八字作唯一核心主判，先回答问题，再展示命盘与依据。",
  ],
  proofPastTitle: ["前世獨立排盤", "前世独立排盘"],
  proofPastBody: [
    "六道／前世題只走達摩一掌經確定性排盤，不用額外 AI 發散。",
    "六道／前世题只走达摩一掌经确定性排盘，不用额外 AI 发散。",
  ],
  galleryKicker: ["單頁展廳", "单页展厅"],
  galleryTitle: ["獨立工具，一頁只看一件事", "独立工具，一页只看一件事"],
  galleryBody: [
    "這裡集中可獨立開啟的排盤與測驗。每張單頁只保留用途、輸入與結果，不混入完整報告流程。",
    "这里集中可独立打开的排盘与测验。每张单页只保留用途、输入与结果，不混入完整报告流程。",
  ],
  palmToolKicker: ["免費工具 · 零 AI", "免费工具 · 零 AI"],
  palmToolTitle: ["達摩一掌經｜四宮與六道", "达摩一掌经｜四宫与六道"],
  palmToolBody: [
    "只填出生日期、時辰與傳統順逆，直接看年、月、日、時四宮。結果在裝置上計算，不登入、不保存。",
    "只填出生日期、时辰与传统顺逆，直接看年、月、日、时四宫。结果在设备上计算，不登录、不保存。",
  ],
  palmToolScope: [
    "用途｜查看前四世四宮、十二星、六道習氣與本命主軸",
    "用途｜查看前四世四宫、十二星、六道习气与本命主轴",
  ],
  palmToolButton: ["免費排盤", "免费排盘"],
  proofBoundaryTitle: ["未接入不亂編", "未接入不乱编"],
  proofBoundaryBody: [
    "紫微、西占、六爻等沒有獨立排盤前，只標示資料未接入。",
    "紫微、西占、六爻等没有独立排盘前，只标示资料未接入。",
  ],
  myTitle: ["我的昭梧", "我的昭梧"],
  mySignedOutLead: [
    "登入後查看你的出生檔案與最近三份報告。",
    "登录后查看你的出生档案与最近三份报告。",
  ],
  followTitle: ["繼續問這張盤", "继续问这张盘"],
  followGuestLead: [
    "登入後可沿用同一張命盤追問，不需要重新填出生資料。",
    "登录后可沿用同一张命盘追问，不需要重新填出生资料。",
  ],
  followLead: [
    "四柱、月令、真太陽時與大運沿用目前這張盤，只重新判斷你的新問題。",
    "四柱、月令、真太阳时与大运沿用目前这张盘，只重新判断你的新问题。",
  ],
  followLogin: ["登入後續問", "登录后续问"],
  followButton: ["繼續問", "继续问"],
  followBusy: ["分析中…", "分析中…"],
  followPh: [
    "例如：那我現在應該先換工作，還是先把手上的事做完？",
    "例如：那我现在应该先换工作，还是先把手上的事做完？",
  ],
  followError: ["續問失敗。", "续问失败。"],
  guest: ["來訪", "来访"],
} as const satisfies Record<string, Entry>;

export type CopyKey = keyof typeof TABLE;

const EN: Record<CopyKey, string> = {
  brand: "昭梧",
  tagline: "See the unseen. Find where you belong.",
  manifesto: "See the unseen. Find where you belong.",
  introAria: "Zhaowu is loading",
  introLoadingAuth: "Loading account and report data",
  introLoadingPage: "Preparing the page",
  introSkip: "Skip animation",
  heroKicker: "Destiny · Timing · Choice",
  heroSlogan: "See what lies unseen. Find where you belong.",
  heroLead:
    "Knowing your pattern is not surrender. It is seeing clearly enough to know where to go.",
  heroBody:
    "Zhaowu uses traditional metaphysics as a mirror: to read timing, recognise momentum, and make clearer choices before the path fully takes shape.",
  heroEnglish: "See what lies unseen. Find where you belong.",
  heroSign: "Read the trend · Know the timing · Find your place",
  m1: "Metaphysics is not fatalism; it is a way to understand your patterns.",
  m2: "Timing is not an answer; it is the ability to recognise a window.",
  m3: "What changes a life is still the sequence of conscious choices you make.",
  product: "Life Rhythm & Decision Analysis",
  start: "Start my analysis",
  navHome: "Home",
  navMine: "My Zhaowu",
  navLogin: "Sign in",
  navAdmin: "Admin",
  logout: "Sign out",
  language: "Language",
  today: "Today's Overview",
  todayStem: "Day stem & branch",
  todayTheme: "Today's theme",
  yi: "Favourable",
  ji: "Avoid",
  jieqi: "Solar term",
  chong: "Clash",
  sha: "Direction",
  lunar: "Lunar date",
  formTitle: "Four Pillars of Destiny",
  formLead:
    "Enter the date, time and city shown on your birth record. The system handles the rest.",
  question: "What do you most want to know right now?",
  qPh: "Example: Should I stay in this job? What should I deal with first?",
  year: "Year",
  month: "Month",
  day: "Day",
  time: "Birth time",
  timeUnknown: "Time uncertain — leave the hour pillar and life palace blank",
  gender: "Gender (for luck-cycle calculation)",
  male: "Male",
  female: "Female",
  unset: "Prefer not to say",
  relation: "Relationship preference",
  relAny: "Any",
  relHet: "Opposite-sex",
  relSame: "Same-sex / diverse",
  relHint:
    "Used only to frame relationship questions. It does not alter the chart.",
  city: "Birth city / country",
  cityPh: "Enter birth city and country",
  popularCities: "Popular cities",
  liveCity: "Current city (optional)",
  optional: "Optional",
  liveHint:
    "Used only for hemisphere, season and lifestyle context. It does not change the natal chart.",
  hourPh: "Hour 0–23",
  minutePh: "Minute 0–59",
  solar: "Apply true solar time correction",
  zi: "Zi-hour date policy",
  ziLate: "Late-Zi changes the day from 23:00",
  ziMid: "Change the day at midnight",
  analyze: "Analyse",
  analyzing: "Building your chart…",
  locating: "Resolving birth-location time…",
  remembered: "Your saved birth details are here. You can edit them.",
  errCity: "Choose your birth city from the search results.",
  errDate: "That date doesn't exist. Please recheck the month and day.",
  errQuestion: "Write the question you actually want answered first.",
  errAnalyze:
    "The analysis could not be completed. Check the details and try again.",
  faq: "FAQ",
  faq1q: "What is the analysis based on?",
  faq1a:
    "Zhaowu uses traditional Zi Ping BaZi as the sole primary judgement. Past-life / six-realm questions use the deterministic Dharma Palm calculation without extra AI expansion.",
  faq2q: "Is the result guaranteed to be accurate?",
  faq2a:
    "No event is guaranteed. The chart is used to organise structure, timing and higher-probability patterns; real-world resources, choices and actions still change outcomes.",
  faq3q: "Is my data saved?",
  faq3a:
    "When signed in, you can save reports to My Zhaowu. Logged-out analysis remains only in the current session.",
  resultQ: "Your analysis",
  resultA: "Direct answer",
  chart: "Your BaZi chart",
  dayMaster: "Day Master",
  monthLing: "Month Command",
  nayin: "Na Yin",
  shishen: "Ten Gods",
  hide: "Hidden stems",
  dishi: "12 Life Stages",
  xunkong: "Void",
  wuxing: "Strength baseline",
  favorEl: "Provisional flow candidates",
  drainEl: "Do not amplify yet",
  useful: "Flow directions worth considering",
  drain: "Do not amplify yet",
  strength: "Strength baseline",
  dayun: "Luck-cycle rhythm",
  rhythm: "Your overall life rhythm",
  life: "Practical reading",
  work: "Career",
  love: "Relationships",
  money: "Money",
  body: "Body & mind",
  home: "Home",
  action: "Highest-priority action",
  guide: "Colour, direction & timing",
  favor: "More supportive",
  rest: "Do not over-emphasise now",
  pet: "Pet symbolism",
  provenance: "Calculation source",
  full: "Full plain-language report",
  genFull: "View the full nine-page report",
  generating: "Building the nine-page report…",
  save: "Save to My Zhaowu",
  saved: "Saved",
  needLogin: "Sign in to save and continue.",
  reset: "Start over",
  disclaimer:
    "This is a traditional-cultural and symbolic interpretation for understanding patterns and choices. It is not a substitute for medical, legal or financial decisions.",
  mineLead:
    "Keep your birth profile, questions and full reports under one account.",
  emptyMine: "No reports yet. Complete an analysis and save it here.",
  open: "Open",
  del: "Delete",
  loginTitle: "Sign in to Zhaowu",
  loginLead: "Sign in to save full reports to My Zhaowu.",
  loginPageLead:
    "Sign in to save birth details and recent reports, accessible anytime across your devices.",
  loginTab: "Sign in",
  signupTab: "Create account",
  signupTitle: "Create a Zhaowu account",
  displayName: "Name",
  displayNamePh: "How should we address you?",
  password: "Password",
  passwordPh: "At least 8 characters",
  processing: "Processing…",
  createAccount: "Create account",
  loginUnavailable: "Sign-in has not been configured yet.",
  loginValidation:
    "Enter a valid email and a password of at least 8 characters.",
  accountCreated:
    "Account created. Confirm your email, then return here to sign in.",
  invalidCredentials: "The email or password is incorrect.",
  loginFailed: "Sign-in failed.",
  loggedInTitle: "Signed in to Zhaowu",
  enterMine: "Open My Zhaowu",
  owner: "Owner",
  withGoogle: "Continue with Google",
  withApple: "Continue with Apple",
  withX: "Continue with X",
  orEmail: "Or use email",
  backHome: "Back home",
  steps: "Three steps — no prior metaphysics knowledge required",
  s1: "Write the question you actually want answered",
  s2: "Enter birth date, time and city",
  s3: "Read the direct answer first, then the full report",
  accountAdmin: "Account / Admin",
  methodKicker: "Transparent method · Clear boundaries",
  methodTitle: "A clear answer starts with what can—and cannot—be calculated",
  methodLead:
    "Zhaowu shows which methods are active, which data is not connected, and where the judgement stops. Design never substitutes for evidence.",
  proofPrimaryTitle: "Zi Ping primary judgement",
  proofPrimaryBody:
    "Zi Ping BaZi is the sole core judgement. The question is answered first, followed by the chart and its basis.",
  proofPastTitle: "Independent past-life method",
  proofPastBody:
    "Six-realm and past-life questions use the deterministic Dharma Palm calculation without extra AI expansion.",
  galleryKicker: "Single-page gallery",
  galleryTitle: "One standalone tool, one clear purpose",
  galleryBody:
    "Standalone calculations and quizzes live here. Each page contains only its purpose, inputs and result, separate from the full-report flow.",
  palmToolKicker: "Free tool · zero AI",
  palmToolTitle: "Dharma Palm · Four Palaces",
  palmToolBody:
    "Enter a birth date, hour and traditional sequence to view the year, month, day and hour palaces. Calculated on-device with no sign-in or storage.",
  palmToolScope:
    "Purpose · View four prior-life palaces, twelve stars, six symbolic realms and the current-life axis",
  palmToolButton: "Open free calculation",
  proofBoundaryTitle: "No invented systems",
  proofBoundaryBody:
    "Zi Wei, Western astrology, Liu Yao and other systems stay marked as not connected until their own calculations exist.",
  myTitle: "My Zhaowu",
  mySignedOutLead:
    "Sign in to view your birth profile and three most recent reports.",
  followTitle: "Ask another question using this chart",
  followGuestLead:
    "Sign in to reuse the same chart without entering your birth details again.",
  followLead:
    "The pillars, month command, true solar time and luck cycle stay unchanged. Only the new question is interpreted.",
  followLogin: "Sign in to continue",
  followButton: "Ask follow-up",
  followBusy: "Analysing…",
  followPh:
    "Example: Should I change jobs first, or finish the current project?",
  followError: "The follow-up could not be completed.",
  guest: "Guest",
};

type I18nState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: CopyKey) => string;
};

// Browser preferences are checked in order; an explicit saved choice wins in the readers.
export function detectBrowserLanguage(): Locale | "ja" | "ko" | "hi" | "th" | "id" | "vi" | "fil" {
  if (typeof navigator === "undefined") return "en";
  const candidates = [...(navigator.languages ?? []), navigator.language];
  // 繁中優先 (2027-01-01): when English leads but a Traditional-Chinese
  // signal (zh-Hant / TW / HK / MO, not zh-Hans-*) follows in the browser
  // language list, land on zh-Hant; a saved manual choice still wins in
  // the readers and English stays switchable. A non-English primary
  // language (fil/ja/ko/…) or an explicit zh-Hans still wins as before.
  const isHantSignal = (candidate?: string) => {
    const tag = candidate?.toLowerCase();
    return !!tag && tag.startsWith("zh") && !tag.includes("hans") &&
      (tag.includes("hant") || /-(tw|hk|mo)(-|$)/.test(tag));
  };
  for (const [index, candidate] of candidates.entries()) {
    const tag = candidate?.toLowerCase();
    if (!tag) continue;
    const primary = tag.split("-")[0];
    if (primary === "fil" || primary === "tl") return "fil";
    if (primary === "en") return candidates.slice(index + 1).some(isHantSignal) ? "zh-Hant" : "en";
    if (primary === "ja" || primary === "ko" || primary === "hi" || primary === "th" || primary === "id" || primary === "vi") return primary;
    if (primary !== "zh") continue;
    if (tag.includes("hans")) return "zh-Hans";
    if (tag.includes("hant") || /-(tw|hk|mo)(-|$)/.test(tag)) return "zh-Hant";
    return "zh-Hans";
  }
  return "en";
}

// The calculation/report locale remains limited to Chinese and English.
export function detectDefaultLocale(): Locale {
  const language = detectBrowserLanguage();
  return language === "zh-Hant" || language === "zh-Hans" ? language : "en";
}

function readLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const v = window.localStorage.getItem("zhaowu.locale");
    if (v === "zh-Hans" || v === "en" || v === "zh-Hant") return v;
    return detectDefaultLocale();
  } catch {
    return detectDefaultLocale();
  }
}

export const useI18n = create<I18nState>((set, get) => ({
  locale: readLocale(),
  setLocale: (locale) => {
    try {
      window.localStorage.setItem("zhaowu.locale", locale);
    } catch {
      /* ignore */
    }
    if (typeof document !== "undefined")
      document.documentElement.lang = locale === "en" ? "en" : locale;
    set({ locale });
  },
  t: (key) => {
    const locale = get().locale;
    if (locale === "en") return EN[key];
    return TABLE[key][locale === "zh-Hans" ? 1 : 0];
  },
}));

export function hydrateLocale() {
  const locale = readLocale();
  useI18n.setState({ locale });
  if (typeof document !== "undefined")
    document.documentElement.lang = locale === "en" ? "en" : locale;
}
