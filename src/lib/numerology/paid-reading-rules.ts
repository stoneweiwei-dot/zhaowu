/**
 * Rule tables for the modern Pythagorean Numerology paid reading.
 *
 * Strictly modern numerology (NOT classical ancient divination).
 * Pure birth-date calculations only — zero name-based numbers, zero
 * cross-system terminology, zero English tags inside Chinese prose,
 * and zero deterministic/fear-inducing claims.
 */

export type SingleDigit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type BirthdayNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 11 | 22;
export type PinnacleNum = BirthdayNum;
export type ChallengeNum = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type LifePathNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 11 | 22 | 33;

export const DIGIT_ARCHETYPE_ZH: Record<LifePathNum, string> = {
  1: "開創型",
  2: "協調型",
  3: "表達型",
  4: "建構型",
  5: "探索型",
  6: "守護型",
  7: "探究型",
  8: "掌舵型",
  9: "整合型",
  11: "啟蒙型",
  22: "築夢型",
  33: "導師型",
};

export const DIGIT_ARCHETYPE_EN: Record<LifePathNum, string> = {
  1: "Pioneer",
  2: "Diplomat",
  3: "Communicator",
  4: "Builder",
  5: "Explorer",
  6: "Guardian",
  7: "Seeker",
  8: "Executive",
  9: "Integrator",
  11: "Inspirer",
  22: "Master Builder",
  33: "Guide",
};

/** Short cue used to explain how a 2-digit raw birth day colors its reduced number. */
export const DIGIT_FLAVOR_ZH: Record<0 | SingleDigit, string> = {
  0: "放大原意、留出彈性",
  1: "先手推進與獨立判斷",
  2: "觀察互動與細膩配合",
  3: "言語感應與創意發散",
  4: "拆解秩序與穩定落點",
  5: "彈性應變與親身試探",
  6: "責任照顧與品質講究",
  7: "追問原理與靜心核對",
  8: "資源調度與結果意識",
  9: "全局視野與收尾同理",
};

export const DIGIT_FLAVOR_EN: Record<0 | SingleDigit, string> = {
  0: "amplification and openness",
  1: "first-move initiative",
  2: "attentive coordination",
  3: "expressive lightness",
  4: "orderly grounding",
  5: "adaptive trial",
  6: "responsible care",
  7: "quiet verification",
  8: "resource steering",
  9: "whole-picture empathy",
};

export type BirthdayRule = {
  title: string;
  entryStyle: string;
  talent: string;
  rhythm: string;
  blindSpot: string;
  habit: string;
  titleEn: string;
  entryStyleEn: string;
  habitEn: string;
};

/**
 * Distinct from the free Life Path profile: describes daily starting instinct,
 * first-impression style, and practical rhythm of the birth day itself.
 */
export const BIRTHDAY_RULES: Record<BirthdayNum, BirthdayRule> = {
  1: {
    title: "先手開局",
    entryStyle: "面對陌生場合或新任務，你習慣先把輪廓畫出來、自己試第一步，不愛空等旁人給標準答案。",
    talent: "起手速度俐落，能在眾人還在猶豫時提出第一個可試行的方案，讓事情從空白動起來。",
    rhythm: "你的日常偏好短決策、高自主，適合先定小目標再快速校正，久拖會議反而會消磨銳氣。",
    blindSpot: "容易在剛開場時就搶走過多責任，忽略先問清楚旁邊人的想法。",
    habit: "啟動前先留三分鐘聽完一種相反看法，再決定自己的第一步。",
    titleEn: "First-Move Starter",
    entryStyleEn: "You prefer sketching an outline and testing step one yourself rather than waiting for ready-made answers.",
    habitEn: "Take three minutes to hear one differing view before launching your first move.",
  },
  2: {
    title: "察氣接應",
    entryStyle: "剛進入一段合作或對話時，你會先感覺空氣裡的鬆緊與彼此語氣，再決定開口的輕重。",
    talent: "很擅長把僵硬的開頭接順，聽出別人沒有直接講明的顧慮，替團隊省下不少硬碰硬的摩擦。",
    rhythm: "日常偏好有來有往的互動節奏，單打獨鬥也能完成，但有對話校準時判斷會更細。",
    blindSpot: "太快遷就對方的步調，導致自己的需求在開場就往後退。",
    habit: "接手新分工前，先講一句你這週能負荷的時間與範圍。",
    titleEn: "Attentive Connector",
    entryStyleEn: "You read the tone and tension in a room before choosing how forcefully to speak.",
    habitEn: "Name your available time and scope before agreeing to a new shared task.",
  },
  3: {
    title: "破冰點題",
    entryStyle: "你給人的第一印象往往帶點活氣，習慣用比喻、舉例或幽默把複雜主題拆成好入口的話。",
    talent: "反應快、聯想豐富，很能替沉悶的討論打開切口，讓原本卡住的想法重新流動起來。",
    rhythm: "日常需要留點創作與交流的出口，若整天只剩冷硬的例行抄寫，專注力很快就會掉下去。",
    blindSpot: "開場點子太密，有時話講完了，後續整理與落檔卻被丟在半路。",
    habit: "每次提出新想法後，順手寫下一個本週就能交出的最小成品。",
    titleEn: "Sparking Opener",
    entryStyleEn: "You break the ice through examples, metaphor, and quick phrasing that make complex ideas approachable.",
    habitEn: "Pair every fresh idea with one small deliverable you can finish this week.",
  },
  4: {
    title: "搭架定基",
    entryStyle: "遇到新題目，你不會先急著表態，而是習慣把時間、步驟和缺漏清單排出來，站穩了再走。",
    talent: "起手紮實可靠，別人看來零散的待辦事項，到了你手上很容易變成可追蹤的順序。",
    rhythm: "日常喜歡固定作息與清楚標準，事情按表推進時內心最安定，臨時插單較容易耗神。",
    blindSpot: "前置整理拉得太長，有時錯過最適合邊做邊修的輕巧時機。",
    habit: "清單列到夠用就先動手，留一格空白給執行後的調整。",
    titleEn: "Grounded Framer",
    entryStyleEn: "You sort out steps, timing, and missing pieces before committing to a new task.",
    habitEn: "Start once the outline is workable, reserving one slot for mid-course edits.",
  },
  5: {
    title: "靈活試探",
    entryStyle: "面對變化與新環境，你上手得比多數人快，習慣先親身試一段再決定要不要深入投入。",
    talent: "對資訊和風向敏銳，善於在既有做法卡住時換條路切入，臨場應變很少慌亂。",
    rhythm: "日常討厭一成不變的僵硬流程，適度保有安排彈性與新鮮輸入，做事反而更專心。",
    blindSpot: "剛上手的新鮮期過後，容易被旁邊更好玩的新題目拉走視線。",
    habit: "換方法之前，先檢查這週原本答應完成的核心段落收尾了沒。",
    titleEn: "Agile Tester",
    entryStyleEn: "You adapt quickly in unfamiliar settings, preferring a quick hands-on trial before going deep.",
    habitEn: "Check whether the week's core task is wrapped before switching to a newer option.",
  },
  6: {
    title: "補位照料",
    entryStyle: "進入一件事時，你總會先看細節體不體面、身邊有沒有人漏接，自然想把環境顧得妥貼。",
    talent: "對品質與人情的分寸感很強，能讓冷冰冰的流程多出一點溫度與可信賴感。",
    rhythm: "日常節奏穩重，重視把眼前的事做得端正，環境整潔與關係順暢會直接影響你的效率。",
    blindSpot: "順手補位補習慣了，原本不屬於你的收尾也常默默堆回自己桌上。",
    habit: "出手幫忙前先分清楚：這是提醒一句就好，還是要親自接下。",
    titleEn: "Steady Steward",
    entryStyleEn: "You check whether details feel decent and whether anyone was overlooked before settling in.",
    habitEn: "Pause before stepping in: ask whether a brief note suffices instead of taking over.",
  },
  7: {
    title: "靜觀核實",
    entryStyle: "你的對外起手往往帶點保留，喜歡先看資料、觀察邏輯漏洞，等心裡理順了才肯給答案。",
    talent: "切入問題的角度冷靜精準，別人隨口帶過的前提，你常能一眼看出哪裡站不太住。",
    rhythm: "日常需要一段不被打斷的獨處整理時間，在吵雜與急催裡很難交出最好的判斷。",
    blindSpot: "在心裡反覆驗證太久，旁人可能誤以為你沒有意願參與或遲遲不表態。",
    habit: "需要時間思考時，先口頭交代一句預計回覆的時間點。",
    titleEn: "Quiet Verifier",
    entryStyleEn: "You open with measured reserve, checking facts and reasoning before offering a conclusion.",
    habitEn: "When you need thinking room, tell others simply when you will follow up.",
  },
  8: {
    title: "直指重點",
    entryStyle: "一坐下來談事情，你最在意的是目標是什麼、資源在哪裡、怎麼做才看得見具體回報。",
    talent: "整理優先序的本事俐落，能很快砍掉多餘的繞路，把力氣壓在最關鍵的環節。",
    rhythm: "日常喜歡講究效率與對等回饋，明確的權責劃分會讓你做事格外有勁。",
    blindSpot: "語氣或要求有時太直接，對方還沒跟上節奏就先覺得壓力偏大。",
    habit: "提出目標之前，先肯定一句目前已做穩的部分，讓推進更順。",
    titleEn: "Direct Prioritizer",
    entryStyleEn: "You focus early on the target, available resources, and what will yield a concrete outcome.",
    habitEn: "Acknowledge one solid piece already in place before laying out the next demand.",
  },
  9: {
    title: "寬幅關照",
    entryStyle: "接觸新的人與事時，你容易先看見整體背景與人情脈絡，不太習慣只盯著眼前一點算計。",
    talent: "包容度與聯結感自然，能聽懂不同立場各自的難處，替零散問題找出較溫和的出口。",
    rhythm: "日常喜歡事情有前因後果與值得投入的意義，純粹機械式的催逼較容易讓你心累。",
    blindSpot: "因為想顧及所有人的感受，在該果斷說停或取捨時反而顯得拖延。",
    habit: "替自己定一個清楚的收尾條件，做到就安心告一段落。",
    titleEn: "Wide-Angle Listener",
    entryStyleEn: "You scan the wider context and human stakes before zeroing in on narrow details.",
    habitEn: "Set a clear closing criterion so completed work can genuinely stop.",
  },
  11: {
    title: "高敏對頻",
    entryStyle: "你的直覺起手比一般人更快一步，還沒聽完完整簡報，往往已經感覺到事情的微妙氣場。",
    talent: "捕捉弦外之音與創意靈感的速度突出，一句精準的提點常能幫旁邊的人看清盲點。",
    rhythm: "日常感受負荷較細，需要把「別人的氣氛」和「自己的判斷」分開存放，節奏才穩得住。",
    blindSpot: "把一時的敏銳感覺直接當成既定事實，容易在還沒核對前就先緊繃內耗。",
    habit: "直覺浮現時先記在紙上，搭配一件可核對的事實再決定怎麼做。",
    titleEn: "Attuned Intuitive",
    entryStyleEn: "Your intuition catches subtle shifts early, often sensing the turn before everything is explained.",
    habitEn: "Jot down strong hunches and pair them with one verifiable fact before acting.",
  },
  22: {
    title: "大局落盤",
    entryStyle: "你看待新題目時，腦中常同時跑著遠景藍圖和眼前步驟，不太滿足於只有漂亮口號。",
    talent: "能把規模偏大的構想拆成現實可協作的小工程，起手就帶有長線布局的分寸感。",
    rhythm: "日常偏好既有意義又能累積成果的工作方式，同時扛下太多理想與細節時消耗感較明顯。",
    blindSpot: "一開始就把門檻架得太高，結果連第一個輕量版本也遲遲捨不得放出來。",
    habit: "先做一版規模縮小但可運作的樣式，再視回饋一層層擴建。",
    titleEn: "Practical Architect",
    entryStyleEn: "You naturally hold both a long-range blueprint and the immediate steps required to make it real.",
    habitEn: "Ship a smaller workable version first, then expand layer by layer on feedback.",
  },
};

export const LP_LONG_LINE_ZH: Record<LifePathNum, string> = {
  1: "重點在於自主立舵、開闢新路",
  2: "重點在於深度協作、細膩斡旋",
  3: "重點在於持續表達、讓想法落地",
  4: "重點在於打厚基礎、築起秩序",
  5: "重點在於體驗世界、在變化裡守住主線",
  6: "重點在於品質照護、兼顧責任與界線",
  7: "重點在於深究真相、最後回歸決斷",
  8: "重點在於統籌資源、兌現現實成果",
  9: "重點在於串連全局、適時完成放手",
  11: "重點在於承接高敏靈感並落地分享",
  22: "重點在於拆解宏大願景、分期建成",
  33: "重點在於帶著邊界去教導與陪伴",
};

export const PAIR_MODE_ZH: Record<"same_master" | "same_core" | "both_odd" | "both_even" | "odd_even", {
  label: string;
  analysis: string;
  advice: string;
  labelEn: string;
}> = {
  same_master: {
    label: "同數共振強化",
    analysis: "長期主線與日常起手落在同一個雙位大師數上，優點與壓力都會成倍顯現，不容易只用平淡步調應付。",
    advice: "刻意替自己安排固定的降速時段與身體休息，讓高感度能持久不燒乾。",
    labelEn: "Master-number resonance",
  },
  same_core: {
    label: "同數共振強化",
    analysis: "長期方向與日常起手歸入同一個核心數，對外形象和內在追求高度一致，別人很容易一眼讀懂你的強項。",
    advice: "刻意找一位特質互補的夥伴互相核對，替這份鮮明強項補上盲區視野。",
    labelEn: "Same-number reinforcement",
  },
  both_odd: {
    label: "同屬主動外放・互補協調",
    analysis: "兩數都偏向主動推進、先試先說的節奏，彼此不太互相拖後腿，但焦點若各跑各的，容易顯得戰線過多。",
    advice: "把起手創意和長期主線綁進同一份排程，避免開了新坑卻沒接回原本的累積。",
    labelEn: "Active-spectrum coordination",
  },
  both_even: {
    label: "同屬內收承接・互補協調",
    analysis: "兩數都偏向細看、規劃、承接與負責，合作感紮實穩定，但決定前的評估期有時會被兩邊同時拉長。",
    advice: "替每項考量設一個清楚的截止點，時間一到就先試小步，邊走邊調。",
    labelEn: "Steady-spectrum coordination",
  },
  odd_even: {
    label: "內外快慢張力・雙軌協調",
    analysis: "長期主線與日常起手分屬主動外放與內收承接兩側，這代表你在「先做」與「先想／先穩」之間常有內在拉扯，卻也因此比單一色調更立體。",
    advice: "無須強求內外一樣快，改採「起手用生日數切入、長線用生命路徑收口」的分工會順暢許多。",
    labelEn: "Complementary pace tension",
  },
};

/** Pair-specific interplay clause keyed by `${lpSingle}-${bdSingle}` to ensure genuinely distinct combo readings. */
export const PAIR_ACCENT_ZH: Record<string, string> = {
  "1-1": "凡事從零開始的衝勁極鮮明，獨立性強，合作時記得明確切分主責區塊。",
  "1-2": "外顯語氣溫和懂協調，內裡其實早有定見；先把自己的立場講明白反而更省溝通。",
  "1-3": "先鋒感搭上好表達，很適合提案與開路；收尾階段補上一張檢查表更穩。",
  "1-4": "長遠想搶先突破，起手卻務實重步驟，只要不讓規劃拖慢試錯，這組很能把新局蓋穩。",
  "1-5": "決斷與應變都很敏捷，換擋毫不拖泥帶水；留住一個核心題目才不會散掉火力。",
  "1-6": "外表貼心周到，內裡卻很重視自主裁量；少扛非份內雜事才能保持開創力。",
  "1-7": "起手習慣冷靜驗證，確定可行後便果斷往前衝，適合做需要獨立判斷的先驅型工作。",
  "1-8": "方向感和結果意識互相咬合，講究實效與掌控；留意別把合作夥伴的步調壓太緊。",
  "1-9": "心懷全局善意，卻仍有自己的開創主軸；適時替計畫設下終點才不會邊開邊累。",
  "2-1": "核心看重和諧協作，但起手其實很有主見，適合在協調裡悄悄穩住大方向。",
  "2-2": "感應力與體貼度加倍放大，最懂讀出微妙氣氛；學會先表達自己想要的條件。",
  "2-3": "善用語言替關係潤滑降溫，親和力出眾；避免只顧著炒熱氣氛而漏掉關鍵共識。",
  "2-4": "日常條理清楚、長期講求配合，是團隊裡最讓人放心的後盾，別忘了適度爭取功勞。",
  "2-5": "內在重視連結穩定，外表卻靈活好相處；分清楚哪些關係要深耕、哪些只需輕輕互動。",
  "2-6": "合作與照料緊密貼合，處處替對方設想；刻意保留屬於自己的休息時段尤為重要。",
  "2-7": "對外安靜觀察、內裡敏感細膩，判斷人情極少浮躁；少一點猜測、多一句核對更自在。",
  "2-8": "外表俐落談效率，內在其實渴望平等尊重的夥伴關係；談條件時把人情味留住一格。",
  "2-9": "共感與全局理解都很強，容易替眾人著想；先顧好自己的底線，協調才走得長。",
  "3-1": "敢說敢試又有主見，個人風格藏不太住；把表達聚焦到少數代表作上最有影響力。",
  "3-2": "創意經過細膩傾聽打磨後更動人，很會講進人心坎裡；小心別為了討好而稀釋原意。",
  "3-3": "靈感密度高、感染力外顯，表達慾幾乎停不下來；靠固定排程累積成果最省力。",
  "3-4": "腦中點子活躍，手上卻有秩序感，很適合把創意做成長期連載或可複製的架構。",
  "3-5": "表現欲配高適應力，跨界與臨場表現亮眼；替每段嘗試留個收穫記錄才算真正長厚。",
  "3-6": "表達總帶著照顧與美感考量，容易成為氣氛與品質兼顧的分享者；別扛下過多期待。",
  "3-7": "外表看似保留話少，一開口卻常直中本質，特別適合深度內容或專業轉譯。",
  "3-8": "創意一出手就盯著效果與市場價值，表達很能落地；留點空白給不計回報的純粹創作。",
  "3-9": "感性畫面和人文視角自然相融，作品容易引起共鳴；記得把想說的收成清楚段落。",
  "4-1": "追求長線秩序，起手又敢先破題，能當團隊裡把新構想變成制度的人。",
  "4-2": "穩重踏實加上細膩傾聽，極擅長把各方的意見整合成可執行的流程。",
  "4-3": "紮實的底子搭上靈巧表達，能把枯燥規則講成容易上手的指引，很有教學天分。",
  "4-4": "秩序與耐力雙倍疊加，越是長週期的硬骨頭越穩得住；記得偶爾替規則開扇小窗。",
  "4-5": "心裡要安全結構，日常卻能靈活應變，適合在穩定框架裡做漸進式優化。",
  "4-6": "把條理和品質照顧合而為一，做事極有責任感；留意過度追求完美會拖長工期。",
  "4-7": "邏輯核實配系統建構，很能築起經得起檢驗的專業基礎，記得適度向外分享進度。",
  "4-8": "計畫和效率並肩前進，目標拆解與資源調度都俐落，要防自己把行程排得過滿。",
  "4-9": "務實執行裡帶著人情厚度，建制度時也會考慮長遠影響，但取捨仍要乾脆些。",
  "5-1": "自由探索加上敢衝起手，轉型與開新局的速度極快；留一條主線才不會分散力量。",
  "5-2": "骨子裡愛自由試探，日常互動卻貼心好說話；提早說明自己的變動需求比較不會誤會。",
  "5-3": "點子與行動都輕快跳躍，走到哪裡都能帶出活力；定期回頭把零散作品收攏成系列。",
  "5-4": "這組很特別：內在追求靈活與變化，日常起手卻先求條理與安全；用步驟承接冒險最順手。",
  "5-5": "雙倍探索與應變動能，討厭僵化限制；刻意替變化定下一個年度主軸最能累積成果。",
  "5-6": "一邊渴望嘗試新局，一邊顧念責任與環境舒適；在變動前先把交接顧妥就兩全其美。",
  "5-7": "外在變化裡帶著冷靜核對，不會盲目跟風，先看清邏輯才移動，探索品質反而更高。",
  "5-8": "這組帶著明顯的推進力：長線渴望體驗與彈性，起手卻直盯目標、資源與實效，能把每次轉向都換成具體收穫。",
  "5-9": "視野開闊且包容變化，擅長跨領域整合新經驗；在開啟新篇章前先把舊章乾淨收尾。",
  "6-1": "責任感配先手決斷，遇事會挺身出來撐起品質；記得授權給能共事的人分擔。",
  "6-2": "溫潤體貼加上高度察覺，最擅長修復關係與環境；先確認自己的界線沒有被磨平。",
  "6-3": "照料細節時不忘保持輕盈與美感，容易讓人感到安心又舒服；別用過度熱心蓋住疲倦。",
  "6-4": "品質意識和規律執行緊密互挺，是很可靠的長線守門人；留一點彈性容許不完美。",
  "6-5": "內心重視穩定照料，起手卻活潑愛換新法，很適合替傳統服務或日常環境注入新活力。",
  "6-6": "責任與品質標準成倍提升，身邊的人很依賴你；把「留給自己的照顧」也排進待辦。",
  "6-7": "關懷之前先經過冷靜判讀，較少盲目介入他人的問題，拿捏好尺度就能兼顧溫度與清醒。",
  "6-8": "既有守護人的心意，也懂調度資源與談妥規則，適合把好的照顧做成可永續運作的機制。",
  "6-9": "同理範圍廣、責任心也深，容易看見群體裡的缺口；挑出最關鍵的一兩件去守就好。",
  "7-1": "長期追問核心原理，日常起手卻果斷獨立，一旦想通就能很快把洞察落地成行動。",
  "7-2": "內在注重深度核實，互動時又懂得柔聲傾聽，讓人覺得你既聰明又沒有壓迫感。",
  "7-3": "把深層思辨轉譯成生動語言，是難得的解說者組合；小心別在講解裡略過最後決定。",
  "7-4": "研究深度加上紮實結構，越複雜的課題越能理出清晰架構，別忘了定下停止查資料的日子。",
  "7-5": "內心偏好靜觀思考，外表卻能自在換環境試探，讀書與實地驗證並用會成長得極快。",
  "7-6": "講究原理的同時也在意品質與體面，容易成為領域裡值得信賴的把關角色。",
  "7-7": "思辨與內省雙倍疊加，看事情極少停在表面；定期把想法寫出來給旁人檢驗能防止鑽牛角尖。",
  "7-8": "深度分析直通現實結果，不易流於空談，擅長從數據與結構裡找出高槓桿的關鍵點。",
  "7-9": "把個別真相連回更廣的人文脈絡，洞察帶著慈悲視角；偶爾回到眼前小事做具體執行。",
  "8-1": "目標感與獨立啟動互相推進，魄力十足；合作時把尊重與說明放前面效果更佳。",
  "8-2": "內在瞄準大局成效，起手卻懂得兼顧人情氣氛，談判與協調往往剛柔並濟。",
  "8-3": "懂得把實績轉成別人聽得懂的亮點，推動專案很帶動士氣；確認承諾與實際進度同步。",
  "8-4": "執行與控管都很紮實，能一層層把商業或團隊地基打穩，別讓忙碌壓縮掉思考餘裕。",
  "8-5": "講求實效又不怕換招，市場變化時反而容易看到新機會；保留核心資產再做彈性嘗試。",
  "8-6": "兼顧成效與品質責任，經營長線關係很得信任；避免凡事都親力親為到精力透支。",
  "8-7": "起手冷靜拆解風險，出手卻講求高回報與掌控，決策常比旁人更經得起時間考驗。",
  "8-8": "現實感與調度力成倍凸顯，抗壓度高；記得把休息與人際恢復算進長期成本裡。",
  "8-9": "擅長在成果和整體價值之間找平衡，適合推動帶社會意義的長期方案，別忘設好停損。",
  "9-1": "胸懷寬廣卻仍有清楚的主見，適合帶著善意先跨出第一步，同時保持收尾的果斷。",
  "9-2": "體貼和全局感疊加，對人際細微情緒感受很深；適度切開別人的難題才能輕盈同行。",
  "9-3": "人文視野搭上鮮明表達，很容易用故事打動不同背景的聽眾；別忘了替作品定好結束點。",
  "9-4": "有理想大局觀，也肯踏實把事情一格一格蓋完，讓宏大心意不會停留在口號階段。",
  "9-5": "跨界流動與包容視野都很鮮明，能把各地經驗串成新視角；記得留時間消化再轉下一站。",
  "9-6": "關懷群體又看重日常品質，容易成為穩定團隊人心的核心角色；把自我界線先劃清楚。",
  "9-7": "善於退後一步看懂事件全貌，分析帶著溫厚深度；把理解化成一件眼前能幫助人的小行動。",
  "9-8": "懂得整合資源來成就更大圖景，視野與落地力兼備；定期檢視投入是不是已經超出負荷。",
  "9-9": "格局宏闊、同理感充沛，較容易承載多重期待；練習俐落告別已完成階段，才騰得出新空間。",
};

export type PersonalYearRule = {
  cyclePos: string;
  title: string;
  theme: string;
  advance: string;
  hold: string;
  trap: string;
  titleEn: string;
  themeEn: string;
  advanceEn: string;
  holdEn: string;
};

export const PERSONAL_YEAR_RULES: Record<SingleDigit, PersonalYearRule> = {
  1: {
    cyclePos: "九年循環的第 1 步・播種起步期",
    title: "重設方向與開新局",
    theme: "舊一輪剛翻頁，重點在於決定接下來數年想投入的新題目、新習慣或新角色。",
    advance: "開啟小型試點、重整個人優先序、主動提出新合作或新計畫。",
    hold: "還沒有驗證想法前就一次押上全部資源，或硬拖著已明顯結束的舊案不肯鬆手。",
    trap: "急著要立刻看見大成果，反而忽略第一步的穩定扎根。",
    titleEn: "Seed & Reset",
    themeEn: "A new nine-year turn opens; decide which direction, habit, or role merits fresh energy.",
    advanceEn: "Small pilot starts, resetting priorities, initiating fresh collaborations.",
    holdEn: "All-in commitments before early testing, or clinging to finished chapters.",
  },
  2: {
    cyclePos: "九年循環的第 2 步・協調扎根期",
    title: "慢下來對齊與培養合作",
    theme: "前一年播下的方向還在醞釀，這一年重心轉向傾聽回饋、調整合作方式與耐心鋪路。",
    advance: "打磨夥伴關係、補齊細節、建立溝通默契與穩定支援系統。",
    hold: "硬催還未成熟的進度，或在情緒緊繃時急著下單方定論。",
    trap: "因為表面看起來走得慢而心生懷疑，忍不住中途推翻剛起步的安排。",
    titleEn: "Align & Cooperate",
    themeEn: "What started last year is still taking root; focus on feedback, pacing, and shared trust.",
    advanceEn: "Refining partnerships, closing detail gaps, building steady support.",
    holdEn: "Forcing unripe timelines or issuing rushed ultimatums under tension.",
  },
  3: {
    cyclePos: "九年循環的第 3 步・表達顯現期",
    title: "讓想法走出腦海被看見",
    theme: "內在累積的能量轉向外放，適合多交流、多輸出、讓個人風格與創意找到具體舞台。",
    advance: "發表作品、擴展有用人脈、參與學習或把原本的想法轉成好理解的內容。",
    hold: "同時開過多支線，或因為好玩分散了原本最值得推進的主題。",
    trap: "只停留在討論與靈感交換，沒有替表達安排定期收成。",
    titleEn: "Express & Connect",
    themeEn: "Energy turns outward; share ideas, publish work, and let creative momentum find form.",
    advanceEn: "Publishing outputs, widening useful circles, turning thoughts into visible pieces.",
    holdEn: "Spreading across too many side paths without finishing your main thread.",
  },
  4: {
    cyclePos: "九年循環的第 4 步・築基盤整期",
    title: "把結構修穩、把基礎打厚",
    theme: "節奏變得務實講究耐性，這一年看重制度、健康作息、財務紀律與可長期運轉的底盤。",
    advance: "優化流程、補齊合約與紀錄、安排規律作息及穩健存糧。",
    hold: "抱著僥倖心態走捷徑，或在尚未清理混亂前就盲目擴編。",
    trap: "覺得眼前重複枯燥而放棄細節，結果後幾年需要回頭補洞。",
    titleEn: "Build & Stabilize",
    themeEn: "Tempo turns practical; strengthen systems, health routines, finances, and durable foundations.",
    advanceEn: "Tightening workflows, updating records, reinforcing steady habits.",
    holdEn: "Shortcuts or rapid expansion before clearing messy backlogs.",
  },
  5: {
    cyclePos: "九年循環的第 5 步・轉折換擋期",
    title: "鬆動舊框與靈活調適",
    theme: "來到九年循環的中段，原本固定的做法會浮現更新空間，適合用可控的方式試新路。",
    advance: "測試新方法、調整環境或合作節奏、培養跨領域的新技能。",
    hold: "在衝動下同時拆掉所有既有支撐，把自由誤解成完全不要秩序。",
    trap: "只顧追逐新鮮感而忘記保留真正能長線累積的核心根基。",
    titleEn: "Shift & Explore",
    themeEn: "At the midpoint of the cycle, old routines loosen to invite adaptable experiments.",
    advanceEn: "Controlled method shifts, refreshing settings, picking up transferable skills.",
    holdEn: "Tearing down every working anchor out of restlessness.",
  },
  6: {
    cyclePos: "九年循環的第 6 步・承擔調和期",
    title: "顧好關係、責任與品質",
    theme: "重心回到身邊最重要的人與生活環境，適合調整責任分工、修復互動並拉高日常品質。",
    advance: "經營家人與重要夥伴、改善居住或工作空間、建立清楚且可持續的承諾。",
    hold: "替別人扛下超出能力的義務，或因追求面面俱到而忽略自己的休養。",
    trap: "嘴上答應太多，心裡卻悄悄累積不平與疲憊。",
    titleEn: "Care & Balance",
    themeEn: "Focus returns to core relationships, living quality, and sustainable responsibility.",
    advanceEn: "Deepening key bonds, upgrading everyday space, clarifying realistic commitments.",
    holdEn: "Taking on others' burdens at the expense of your own recovery.",
  },
  7: {
    cyclePos: "九年循環的第 7 步・沉潛核對期",
    title: "放慢腳步、回頭校準內在",
    theme: "比起向外猛衝，這一年更適合深度整理、學習進修與重新檢視原本的人生判斷依據。",
    advance: "進修專業、寫作復盤、調整生活節奏並給自己固定的獨處思考時段。",
    hold: "在資訊混亂或他人催逼時急著簽下重大承諾，或拿表面熱鬧填補焦慮。",
    trap: "退得太深而中斷與現實的連結，忘記思考終究要回到具體選擇。",
    titleEn: "Reflect & Refine",
    themeEn: "Pause outward speed to study, review, and sharpen the standards guiding your choices.",
    advanceEn: "Focused learning, honest review, scheduled quiet space for clearer thinking.",
    holdEn: "Pressured major commitments or masking doubt with busy noise.",
  },
  8: {
    cyclePos: "九年循環的第 8 步・兌現推進期",
    title: "收成成果與調整資源配置",
    theme: "前面數年的累積容易在這一年轉成更具體的成績、權責或財務考題，適合務實談判與配置。",
    advance: "檢視投入回報比、爭取應得位置與條件、把分散資源集中到核心項目。",
    hold: "忽略成本控管與契約細節，或在壓力下只盯數字而透支關係與身體。",
    trap: "把外界一時的評分當作唯一衡量，忘了真正穩健的實力靠長期節奏。",
    titleEn: "Execute & Harvest",
    themeEn: "Past effort tends to show measurable results; steer authority, budget, and priorities calmly.",
    advanceEn: "Reviewing return on effort, fair negotiation, concentrating resources cleanly.",
    holdEn: "Skipping contract details or burning out people for short-term targets.",
  },
  9: {
    cyclePos: "九年循環的第 9 步・收尾釋放期",
    title: "整理結案、替新一輪騰位",
    theme: "循環走到最後一格，重點在於溫和收束已完成的階段、清點帶得走的經驗並放下舊包袱。",
    advance: "完成拖延的收尾、整理環境與財務帳目、感謝過去並總結成長。",
    hold: "明知階段已滿仍硬抓著不放，或在收尾情緒裡草率開始全新的大型綁定。",
    trap: "把「結束」當成失敗，結果錯失替下一步輕裝上陣的空間。",
    titleEn: "Complete & Clear",
    themeEn: "The cycle closes; wrap up lingering loops, harvest lessons, and make room ahead.",
    advanceEn: "Finishing pending closures, decluttering space and obligations, honest wrap-up.",
    holdEn: "Clinging to expired roles or signing rushed oversized new commitments.",
  },
};

export const LP_GROUP_YEAR_NOTE_ZH: Record<LifePathNum, string> = {
  1: "對習慣開路的生命路徑 1 號而言，",
  2: "對重視默契的生命路徑 2 號而言，",
  3: "對靠表達流通的生命路徑 3 號而言，",
  4: "對看重秩序的生命路徑 4 號而言，",
  5: "對偏好彈性流動的生命路徑 5 號而言，",
  6: "對習慣主動承擔的生命路徑 6 號而言，",
  7: "對重視底層邏輯的生命路徑 7 號而言，",
  8: "對講究成果資源的生命路徑 8 號而言，",
  9: "對慣看全局的生命路徑 9 號而言，",
  11: "對感受細敏的生命路徑 11 號而言，",
  22: "對著眼長線架構的生命路徑 22 號而言，",
  33: "對心繫關懷引導的生命路徑 33 號而言，",
};

/** Short rhythm clash/fit hint based on single-digit parity and gap between Life Path and Personal Year. */
export const LP_STYLE_IN_YEAR_ZH: Record<"pioneer" | "connector" | "builder" | "explorer" | "caretaker" | "thinker", Record<SingleDigit, string>> = {
  pioneer: {
    1: "兩股起步力道同向，特別容易開出新局，記得挑一件主軸做深。",
    2: "容易嫌今年步調偏慢，反而更適合練「先聽完、再拍板」。",
    3: "想法推進順手，多把你的構想講給關鍵夥伴聽，更容易拿到響應。",
    4: "把直衝的衝勁放進清楚排程，今年打的底會特別耐用。",
    5: "變化對你並不陌生，別因貪快同時換掉多個原本穩定的支柱。",
    6: "先分清楚哪些責任值得親手扛，避免熱心答應後壓縮到自己的主線。",
    7: "放慢腳步對你反而是賺到，正好替下一輪大步啟動校準方向。",
    8: "目標和回饋感都很清晰，務實安排授權能讓你走得更遠。",
    9: "俐落收尾幾個耗神的舊案，下一個起點才會真正輕盈。",
  },
  connector: {
    1: "今年推著你往前站半步，不用等所有人點頭才說出你的決定。",
    2: "互動節奏特別順手，留意別在遷就別人的過程裡把底線讓光。",
    3: "很適合把溫潤的觀察力轉成文字或對話，讓原本看不見的貢獻被聽見。",
    4: "替人情合作補上清楚紀錄與分工表，這段關係反而更長久。",
    5: "適度鬆動既有的配合習慣，你會發現別人也能承接他們自己的份內事。",
    6: "容易想照顧每個人，先替自己保留固定休養時段是今年第一要務。",
    7: "安靜沉澱能幫你分開別人的情緒和自己的判斷，非常值得投資。",
    8: "主動談清楚公平回饋與權責，別怕把價值講在明面上。",
    9: "溫和向已完成的舊關係或角色道別，騰出心神迎接下一輪夥伴。",
  },
  builder: {
    1: "今年鼓勵你在還沒準備到滿分時，先試出第一個小版本。",
    2: "順手放寬對流程細節的緊繃，多聽夥伴不同的實作方式會有驚喜。",
    3: "試著把平常默默做好的成果講出來，好架構需要被別人理解。",
    4: "今年正好落在你的主場，優化底盤的投資會特別紮實，記得留點彈性。",
    5: "遇到計畫轉向別先當成失控，當成替既有系統升級接口反而輕鬆。",
    6: "把品質照顧和工期上限同時寫下來，避免越修越久卻拖累休息。",
    7: "檢視原本依賴的規則是不是還合用，適合做一場冷靜的去蕪存菁。",
    8: "紮實累積有機會轉化為實績，關鍵是把力氣押在回報最高的少數項目。",
    9: "清理過時流程與不再合用的工具，替明年的新局省下大量力氣。",
  },
  explorer: {
    1: "新局面很合你的胃口，起跑前先把真正想累積的主題釘牢。",
    2: "慢下來的協調期很考驗耐性，但把夥伴默契養穩會讓你走得更自由。",
    3: "交流與靈感活力飽滿，記得定期把分散的體驗整理成看得出軌跡的紀錄。",
    4: "這一年要求你先穩住節奏再談換招，適度建立常規反而替自由護航。",
    5: "變化加乘之下格外靈活，更要把「換方法」和「換掉核心目標」分開。",
    6: "這一年容易把腳步拉回身邊的承諾與生活品質，在變化裡守住安頓點最關鍵。",
    7: "暫停向外跑一段時間，回頭整理走過的經驗，你會看懂真正適合自己的方向。",
    8: "過去累積的多元嘗試有機會變現，專注收攏資源、減少分心最划算。",
    9: "替這幾年開過的支線做一次乾淨盤點，留精去雜後轉身更自在。",
  },
  caretaker: {
    1: "今年輪到把眼光拉回自己身上，先替個人新方向騰出第一順位。",
    2: "合作與陪伴感很舒適，順手練著把真實需求直接講出口。",
    3: "在照顧與品質之外加一點輕鬆創作，會讓日常氣氛明顯回暖。",
    4: "把零散的義務整理成清楚清單與分工，負擔會比你想的少一大截。",
    5: "容許自己調整長期習慣與生活動線，鬆綁一點不會因此失職。",
    6: "責任感容易成倍被放大，記得在每個承諾後面都寫上「休息安排」。",
    7: "給自己一段不被打擾的獨處整理期，比再多照顧十件事更能恢復力氣。",
    8: "檢視付出的時間與實質回饋有沒有對等，學會穩妥管理資源與界線。",
    9: "放下已經不再需要你扛的舊擔子，讓善意回到剛好的分量。",
  },
  thinker: {
    1: "思考成熟後就先動一小步，現實回饋會比繼續推演更快給出答案。",
    2: "多借重夥伴的現場觀察，能替你的判斷補上容易忽略的人情變數。",
    3: "把腦中整理好的洞見轉成平易近人的說法，影響力會明顯放大。",
    4: "邏輯核對與結構規劃很契合，替每個研究題目設下清楚的交付日。",
    5: "用小規模實地測試代替無限推想，親身經驗會打開新的視角。",
    6: "在講究邏輯之餘多留一分給身邊人的節奏與生活品質，平衡感更佳。",
    7: "今年與你的思考氣質高度共鳴，很適合深造與重構判斷座標，記得定時回到現實。",
    8: "分析力能直接轉化成策略與資源決策，別因追求完美資料而錯過合宜窗口。",
    9: "整理過去幾年的觀察筆記，收束不再值得耗神的疑問，輕裝邁向新循環。",
  },
};

export function lpToYearBucket(lp: LifePathNum): keyof typeof LP_STYLE_IN_YEAR_ZH {
  if (lp === 1) return "pioneer";
  if (lp === 2 || lp === 11) return "connector";
  if (lp === 4 || lp === 22) return "builder";
  if (lp === 5 || lp === 3) return "explorer";
  if (lp === 6 || lp === 33 || lp === 9) return "caretaker";
  return "thinker";
}

export type PinnacleRule = {
  title: string;
  focus: string;
  opportunity: string;
  risk: string;
  titleEn: string;
  focusEn: string;
};

export const PINNACLE_RULES: Record<PinnacleNum, PinnacleRule> = {
  1: {
    title: "自主立身",
    focus: "強調獨立決定、建立個人立場與主導自己的人生步調。",
    opportunity: "適合打造能代表自己的專案或角色，靠親自拍板長出底氣。",
    risk: "若把獨立誤讀成什麼都硬扛，容易在合作裡顯得孤軍奮戰。",
    titleEn: "Self-Reliant Lead",
    focusEn: "Building independent judgement, personal stance, and self-directed pacing.",
  },
  2: {
    title: "協調結盟",
    focus: "強調細膩合作、夥伴關係與耐心地等待時機成熟。",
    opportunity: "適合透過長期夥伴、幕後整合或精準溝通累積信任。",
    risk: "若過度怕起衝突而吞忍需求，容易覺得自己在關係裡被消磨。",
    titleEn: "Partnership & Timing",
    focusEn: "Deepening cooperation, trust, and patient alignment with others.",
  },
  3: {
    title: "表達展開",
    focus: "強調創意呈現、社交連結與把想法轉成可見作品。",
    opportunity: "適合寫作、分享、教學或擴大能展現個人風格的場域。",
    risk: "若線頭開太多卻缺固定收成，容易停留在熱鬧而缺乏沉澱。",
    titleEn: "Creative Visibility",
    focusEn: "Bringing ideas into visible expression, communication, and creative output.",
  },
  4: {
    title: "築基承重",
    focus: "強調紀律、流程建立、財務基礎與紮實的長線累積。",
    opportunity: "適合考取實力、建起可重複運作的機制並穩住生活根基。",
    risk: "若過度緊繃或抗拒調整，容易在例行勞務裡感到喘不過氣。",
    titleEn: "Foundation Building",
    focusEn: "Establishing discipline, reliable systems, finances, and lasting groundwork.",
  },
  5: {
    title: "轉換擴界",
    focus: "強調跨界體驗、彈性調整與擁抱階段性變動。",
    opportunity: "適合嘗試新環境、新市場或拓寬原本過度狹窄的生活半徑。",
    risk: "若變化沒有主線承接，容易在頻繁轉彎中耗散累積。",
    titleEn: "Adaptive Expansion",
    focusEn: "Exploring wider settings, adaptable methods, and constructive change.",
  },
  6: {
    title: "安頓承擔",
    focus: "強調家庭與重要關係、品質要求以及可持續的照顧責任。",
    opportunity: "適合經營穩定的生活圈、提升作品質感並建立值得信賴的口碑。",
    risk: "若忽略自己也是需要被照顧的人，責任容易滑成過載壓力。",
    titleEn: "Stewardship & Home",
    focusEn: "Tending key relationships, everyday quality, and balanced responsibility.",
  },
  7: {
    title: "深究定心",
    focus: "強調專業深耕、內在沉澱與辨明真正合用的價值觀。",
    opportunity: "適合研究、進修、專精一門硬工夫並建立冷靜判斷力。",
    risk: "若退得太遠不願分享或核對現實，容易產生孤立感。",
    titleEn: "Focused Mastery",
    focusEn: "Deep study, reflective clarity, and developing trusted specialist insight.",
  },
  8: {
    title: "統籌兌現",
    focus: "強調現實管理、資源分配、影響力與成果責任。",
    opportunity: "適合承擔管理任務、談判配置或把過往累積轉化成規模成績。",
    risk: "若只以成敗衡量價值，容易讓健康與人際承受過高張力。",
    titleEn: "Resource Stewardship",
    focusEn: "Managing resources, accountability, and measurable long-term outcomes.",
  },
  9: {
    title: "整合回饋",
    focus: "強調寬廣視野、收束過往與把經驗整理成可分享的智慧。",
    opportunity: "適合跨領域統合、人文與公共價值實踐，讓歷練產生更長餘韻。",
    risk: "若對已滿階段過度留戀，容易拖慢下一段輕裝前進的步調。",
    titleEn: "Wide Integration",
    focusEn: "Synthesizing experience, closing past loops, and serving a wider picture.",
  },
  11: {
    title: "敏銳啟發（大師高峰）",
    focus: "高峰保留雙位 11，代表此階段感受力與靈感密度偏高，也須同時參照基礎數 2 的協調功課。",
    opportunity: "適合將敏銳洞察轉化成教學、創作或能點亮他人的具體指引。",
    risk: "若缺乏日常作息與情緒界線，容易在過度接收訊號時顯得焦慮緊繃。",
    titleEn: "Heightened Inspiration (Master 11)",
    focusEn: "Master pinnacle 11 carries heightened sensitivity alongside the cooperative base of 2.",
  },
  22: {
    title: "宏構落地（大師高峰）",
    focus: "高峰保留雙位 22，代表此階段同時面對遠大藍圖與現實落地的雙重課題，並須參照基礎數 4 的秩序功課。",
    opportunity: "適合把具有長遠價值的構想拆成階段工程，邀集可靠夥伴共同築成。",
    risk: "若起步便想一步到位扛起整套架構，容易因壓力過重而延宕開始。",
    titleEn: "Grounded Vision (Master 22)",
    focusEn: "Master pinnacle 22 combines long-range architecture with the disciplined base of 4.",
  },
};

export type ChallengeRule = {
  title: string;
  lesson: string;
  practice: string;
  titleEn: string;
  lessonEn: string;
};

export const CHALLENGE_RULES: Record<ChallengeNum, ChallengeRule> = {
  0: {
    title: "全數選擇與自我定錨的課題",
    lesson: "挑戰數為 0 並不是「沒有難題」，而是各類功課都有可能同時出現在面前，重點在於練習「全數選擇與自我定錨的課題」：在開放選項裡親手選定自己要守住的核心標準，而不被外界牽著走。",
    practice: "定期檢視生活優先序，替自己寫下三條不隨外力搖擺的原則。",
    titleEn: "Open Choice & Self-Anchoring",
    lessonEn: "A zero challenge is not absence of friction; it highlights open choice and self-anchoring — choosing your own standards among all possibilities.",
  },
  1: {
    title: "獨立立場與拿捏主見",
    lesson: "容易在「過度依賴旁人肯定」與「衝太快忽略他人感受」兩端擺盪，重點是練出穩妥的自主決斷。",
    practice: "先獨立寫下自己的想法，再挑一位信任對象交換意見後定案。",
    titleEn: "Healthy Autonomy",
    lessonEn: "Balancing hesitation to decide with over-pushing alone; building calm, self-authored judgement.",
  },
  2: {
    title: "敏銳分寸與守住底線",
    lesson: "容易對氣氛與評價太敏感，一不小心就把別人的期待排在自己前面，重點是把溫和和立場同時留住。",
    practice: "遇事先區分「我感受到的不舒服」與「對方實際提出的要求」，再回應。",
    titleEn: "Boundaries in Sensitivity",
    lessonEn: "Keeping warmth without erasing your own needs under others' moods or expectations.",
  },
  3: {
    title: "專注表達與誠實收口",
    lesson: "容易同時追逐多種興趣或用輕鬆帶過真正卡住的事，重點是把零散靈感鍛鍊成穩定的輸出。",
    practice: "每次只專心推進一到兩件核心表達，做完再換下一題。",
    titleEn: "Focused Expression",
    lessonEn: "Turning scattered enthusiasm into steady finished expression instead of dodging hard parts with lightness.",
  },
  4: {
    title: "穩健秩序與保持彈性",
    lesson: "容易卡在「拖延不肯動手」或「規矩訂得太死不肯變」之間，重點是讓條理替生活服務而不是綁住自己。",
    practice: "以可執行的小步驟取代完美計畫，每兩週複查一次並容許微調。",
    titleEn: "Flexible Discipline",
    lessonEn: "Avoiding both procrastination and rigid perfection so structure serves real life.",
  },
  5: {
    title: "自由節制與留住主線",
    lesson: "容易在「嫌悶就想離開」與「過度壓抑不敢改變」之間拉扯，重點是替變化安上清楚的錨點。",
    practice: "在決定轉向之前，先確認這次是在逃避重複，還是真的出現更好方向。",
    titleEn: "Anchored Freedom",
    lessonEn: "Choosing constructive adaptation rather than drifting away whenever routine feels repetitive.",
  },
  6: {
    title: "照料責任與適度放手",
    lesson: "容易對自己和他人要求過高，或默默接下不該由你獨扛的事務，重點是讓責任有邊界、有關懷也有喘息。",
    practice: "接受「夠好就能往前走」，替自己的休養保留不可挪用的時間。",
    titleEn: "Bounded Care",
    lessonEn: "Releasing excessive perfectionism and rescuing habits so care stays sustainable.",
  },
  7: {
    title: "信任直覺與回到現實",
    lesson: "容易因懷疑過多而遲遲不下結論，或在心裡反覆推演忘了向外部核對，重點是讓深度化為實際行動。",
    practice: "蒐集足夠參考就先試一步，在真實回饋裡修正，少留無止境的空想。",
    titleEn: "Grounded Inquiry",
    lessonEn: "Turning doubt and over-analysis into testable steps rather than endless withdrawal.",
  },
  8: {
    title: "權責平衡與物質分寸",
    lesson: "容易在「害怕承擔主導與財務決定」和「過度緊抓控制」之間拉鋸，重點是穩穩運用資源而不被數字牽制。",
    practice: "把預算、目標與休息額度一起列出來，讓掌控感建立在清晰規則上。",
    titleEn: "Balanced Stewardship",
    lessonEn: "Holding authority and financial choices cleanly without slipping into fear or over-control.",
  },
};
