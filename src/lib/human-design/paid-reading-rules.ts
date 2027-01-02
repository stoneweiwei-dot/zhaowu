/**
 * Rule tables for the Human Design (人類圖) paid reading.
 *
 * Strictly modern 1987 Ra Uru Hu Human Design language in Traditional Chinese
 * (Taiwan usage). Zero BaZi/Ziwei/astrology/palm/numerology terms, zero
 * deterministic/fear-inducing words, zero fabricated ancient-text citations.
 */

import type {
  BodyKey,
  CenterId,
  HumanDesignAuthorityId,
  HumanDesignDefinitionId,
  HumanDesignTypeId,
} from "./engine";

export const BODY_LABEL_ZH: Record<BodyKey, string> = {
  Sun: "太陽",
  Earth: "地球",
  Moon: "月亮",
  NorthNode: "北交點",
  SouthNode: "南交點",
  Mercury: "水星",
  Venus: "金星",
  Mars: "火星",
  Jupiter: "木星",
  Saturn: "土星",
  Uranus: "天王星",
  Neptune: "海王星",
  Pluto: "冥王星",
};

export const BODY_LABEL_EN: Record<BodyKey, string> = {
  Sun: "Sun",
  Earth: "Earth",
  Moon: "Moon",
  NorthNode: "North Node",
  SouthNode: "South Node",
  Mercury: "Mercury",
  Venus: "Venus",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturn",
  Uranus: "Uranus",
  Neptune: "Neptune",
  Pluto: "Pluto",
};

export const TYPE_META: Record<HumanDesignTypeId, {
  zh: string;
  en: string;
  strategyZh: string;
  strategyEn: string;
  signatureZh: string;
  notSelfZh: string;
  workAdvice: string;
  lifeAdvice: string;
}> = {
  generator: {
    zh: "生產者",
    en: "Generator",
    strategyZh: "等待回應",
    strategyEn: "Wait to respond",
    signatureZh: "滿足感",
    notSelfZh: "挫敗感",
    workAdvice: "工作上把力氣留給真正讓你點頭有感的選項，一旦投入就適合專注做深、一步步累積扎實手感。",
    lifeAdvice: "日常別靠腦袋硬推計畫，先觀察身邊實際出現的提問或機會，讓身體的想做與不想做替你過濾雜事。",
  },
  manifesting_generator: {
    zh: "顯示生產者",
    en: "Manifesting Generator",
    strategyZh: "等待回應，行動前先告知",
    strategyEn: "Wait to respond, then inform",
    signatureZh: "滿足與平靜",
    notSelfZh: "挫敗與憤怒",
    workAdvice: "工作上擅長多線並行與快步修正，適合先回應出現的契機，動身前向相關夥伴簡單告知就能省下阻力。",
    lifeAdvice: "容許自己邊試邊調整步驟，不用強迫自己只走單一筆直路線，定期回頭補齊跳過的細節即可。",
  },
  projector: {
    zh: "投射者",
    en: "Projector",
    strategyZh: "等待邀請",
    strategyEn: "Wait for the invitation",
    signatureZh: "成功感",
    notSelfZh: "苦澀感",
    workAdvice: "你的長處在於看見整體效率與人的盲點，適合顧問、統籌、引導與制度優化，把精力放在真正賞識你的合作上。",
    lifeAdvice: "日常要特別留意體力界線，別拿自己跟高耗能節奏硬拚，重大關係、職涯與搬遷選擇等待明確邀請更省力。",
  },
  manifestor: {
    zh: "顯示者",
    en: "Manifestor",
    strategyZh: "行動前告知",
    strategyEn: "Inform before acting",
    signatureZh: "平靜感",
    notSelfZh: "憤怒感",
    workAdvice: "你是天生的開路啟動者，適合主導新方向與突破僵局，動手前簡短告知受影響的人就能減少無謂摩擦。",
    lifeAdvice: "日常需要足夠的自主與獨處修復空間，別勉強自己長時間維持同樣的衝刺輸出，把爆發力留給關鍵起點。",
  },
  reflector: {
    zh: "反映者",
    en: "Reflector",
    strategyZh: "等待一個月亮週期（約 28 天）",
    strategyEn: "Wait a lunar cycle (~28 days)",
    signatureZh: "驚喜感",
    notSelfZh: "失望感",
    workAdvice: "你像環境的清澈鏡面，能敏銳反映團隊氛圍是否健康，適合擔任評估、策展、品質觀察與社群協調角色。",
    lifeAdvice: "把居住與工作環境當作第一優先，重大決定多留大約一個月的時間反覆感受不同場合下的狀態再拍板。",
  },
};

export const AUTHORITY_META: Record<HumanDesignAuthorityId, {
  zh: string;
  en: string;
  shortGuide: string;
  decisionDetail: string;
}> = {
  emotional: {
    zh: "情緒權威",
    en: "Emotional (Solar Plexus)",
    shortGuide: "不在當下高潮或低谷做重大決定，等情緒波形走過幾輪再拍板。",
    decisionDetail: "遇到重要邀約或承諾時，把「睡一覺再答覆」當成固定習慣，直到興奮與煩躁都平靜下來仍覺得踏實才說好。",
  },
  sacral: {
    zh: "薦骨權威",
    en: "Sacral",
    shortGuide: "靠當下身體發出的「想／不想」回應做判斷，少靠反覆盤算。",
    decisionDetail: "把複雜題目拆成清楚的是非問句，留意胸腹瞬間是提起勁還是瞬間泄氣，那是你最可靠的日常羅盤。",
  },
  splenic: {
    zh: "直覺權威",
    en: "Splenic",
    shortGuide: "留意當下輕柔且只出現一次的直覺提醒，常與健康安全相關。",
    decisionDetail: "直覺訊號不會敲鑼打鼓也不愛重複，聽到瞬間覺得合宜或不對勁時，先記住那個第一感覺再核對現實。",
  },
  ego_manifested: {
    zh: "意志力顯示型權威",
    en: "Ego Manifested",
    shortGuide: "誠實確認自己真正想承諾什麼，行動前向關係人清楚告知。",
    decisionDetail: "你的核心動力來自真實的意願與資源衡量，答應之前問自己「我真心願意投入這份承諾嗎」，別只為面子勉強接下。",
  },
  ego_projected: {
    zh: "意志力投射型權威",
    en: "Ego Projected",
    shortGuide: "確認心意是否甘願投入，同時透過信任的對話檢視自己想要的未來。",
    decisionDetail: "在受到明確邀請的條件下，直說你真正想要的待遇與邊界，讓承諾建立在彼此對等而非單向勉強之上。",
  },
  self_projected: {
    zh: "自我投射權威",
    en: "Self-Projected (G)",
    shortGuide: "透過向信任對象說出想法，聽見自己聲音裡是否帶著篤定與方向感。",
    decisionDetail: "不需別人替你分析利弊，找一位安靜傾聽的朋友聊聊，留意哪些話一說出口胸口就變得開朗踏實。",
  },
  environmental: {
    zh: "環境權威（無內在權威）",
    en: "Environmental / Mental",
    shortGuide: "挑對舒服的空間與信任對象傾訴，藉著聲音與場域校準方向。",
    decisionDetail: "你的判斷特別仰賴周邊環境品質，換一個安靜清朗的角落跟不同朋友談談，很快就能聽見哪個選擇最順暢。",
  },
  lunar: {
    zh: "月亮週期權威",
    en: "Lunar Cycle",
    shortGuide: "重大選擇保留大約二十八天觀察期，在不同日子裡核對感受。",
    decisionDetail: "無須急著當場給答案，把重要決定寫下來，跟著每天心情與身邊談話的變化慢慢整理，時間到了答案會自己浮現。",
  },
};

export const DEFINITION_META: Record<HumanDesignDefinitionId, {
  zh: string;
  en: string;
  summary: string;
}> = {
  none: {
    zh: "無定義",
    en: "No Definition",
    summary: "九大中心皆為開放狀態，對身邊的人與空間格外敏感，節奏隨環境而流動。",
  },
  single: {
    zh: "單一定義",
    en: "Single Definition",
    summary: "所有已定義中心彼此相連成一塊，內在能量流通順暢，處理決定時節奏較連貫獨立。",
  },
  split: {
    zh: "二分人",
    en: "Split Definition",
    summary: "已定義中心分成兩組各自獨立的區塊，獨處時常想找一塊拼圖接起來，與人討論能幫助想法打通。",
  },
  triple_split: {
    zh: "三分人",
    en: "Triple Split Definition",
    summary: "已定義中心分成三組，處理大決定時適合走進不同人群與咖啡館感受流動，別硬逼自己單靠枯坐想通。",
  },
  quadruple_split: {
    zh: "四分人",
    en: "Quadruple Split Definition",
    summary: "已定義中心分成四組，資訊整合需要較寬裕的時間沉澱，慢一點反而能把多層面向收攏穩當。",
  },
};

export type CenterRule = {
  defined: string;
  undefined: string;
};

/** Nine Energy Centers individually — written cleanly with zero cross-system terms. */
export const CENTER_RULES: Record<CenterId, CenterRule> = {
  head: {
    defined: "自帶穩定的思考與靈感頻率，心裡常有固定想追問的問題，適合慢慢沉澱出自己的觀點而不易被外頭話題牽走。",
    undefined: "容易吸進周圍人的疑問與焦慮，總覺得得把所有懸案立刻想通；練習區分「這題跟我有關嗎」，保留輕鬆好奇心即可。",
  },
  ajna: {
    defined: "思考與組織資訊的方式有一套固定軌道，擅長用穩定的角度整理邏輯，但提醒自己偶爾留出空間容納不同解讀。",
    undefined: "腦袋靈活善於切換多重視角，不會被單一立場卡死；留意在緊張時為了證明聰明而假裝確定，保持開放彈性才是強項。",
  },
  throat: {
    defined: "表達與把構想化為言行的管道穩定，說話帶有辨識度；順著自己的節奏開口，比搶話填滿沉默更有分量。",
    undefined: "說話風格能自然對應不同聽眾與場合，極具適應力；別在冷場時急著刷存在感，等被注意或邀請再發聲效果最好。",
  },
  g: {
    defined: "對自我定位與前進方向有一股穩定的內在羅盤，即使外境喧嘩也不容易迷路，適合長期堅守認同的價值。",
    undefined: "身份感與方向容易跟著所處空間和同伴變化，特別看重「我在哪裡、跟誰在一起」；選對場域就等於替自己選好狀態。",
  },
  heart: {
    defined: "具備穩定的意志動能與兌現承諾的爆發力，答應下來的事往往願意扛起，但須記住高強度衝刺後要排定休養。",
    undefined: "不需要一直靠硬撐或開空頭支票證明價值，你的強處在於客觀分辨什麼才值得投入；少跟人拚意志硬扛會輕鬆許多。",
  },
  sacral: {
    defined: "擁有可持續運轉的日常精力與實作耐力，只要選對真正感興趣的事務，投入的過程本身就能帶出踏實充電感。",
    undefined: "沒有固定全天候的續航儲備，容易在熱鬧環境裡借到別人的幹勁而忘了累；學會提早在精力見底前停下休息尤為重要。",
  },
  spleen: {
    defined: "直覺與環境警覺度穩定敏銳，對身體當下舒服或不妥有清楚感應，適合信任那聲來得快又輕的提醒。",
    undefined: "對他人的健康狀態與氣氛變化格外體察，有時卻因貪戀安心感而捨不得離開不再合適的人事物；練習溫和放下舊依附。",
  },
  solar: {
    defined: "情緒自帶高低起伏的波動節奏，感受厚度深沉而豐富，切記重大決定不要在波峰或波谷當下草率定案。",
    undefined: "像海綿一樣能敏銳接收並放大身邊人的情緒，常把別人的煩躁誤認成自己的；學會退後一步辨認來源就能常保澄明。",
  },
  root: {
    defined: "面對時程與現實壓力有一套穩定的推進節奏，懂得適時把壓力轉成行動，留意別把自己的急迫感傳染給旁人。",
    undefined: "容易為了趕快擺脫被催促的焦慮而急著把事情做完，結果越急越容易漏細節；提醒自己先放慢呼吸再判斷輕重緩急。",
  },
};

export const CHANNEL_DESC_ZH: Record<string, string> = {
  "64-47": "把零散往事與畫面整理成深刻洞察，需要時間消化才說得清。",
  "63-4": "用提問檢驗漏洞、用假設推敲解答，擅長推動邏輯驗證。",
  "61-24": "反覆咀嚼抽象與人生本質，在安靜處常能閃過原創領悟。",
  "17-62": "擅長將意見落實成清晰細節與步驟，很能把構想做成實用方案。",
  "43-23": "能把獨特靈光轉譯成好懂的話語，抓準受眾想聽的時機說最有說服力。",
  "11-56": "以故事、比喻與好奇心串連經驗，適合啟發交流與跨界說書。",
  "8-1": "用個人風格示範與引路，把獨特美感自然化為他人看見的方向。",
  "31-7": "具備整理共識與替群體點出目標的領導視野，獲得認同時影響力顯著。",
  "33-13": "善於傾聽經驗並適時沉澱收尾，替團隊保存值得借鏡的故事與歷史。",
  "10-20": "忠於當下真實狀態與做人準則，順勢表達就能自然展現穩定氣場。",
  "16-48": "重視不斷打磨熟練度與技術深度，持續練習能把天分磨成紮實手藝。",
  "20-57": "反應直指當下實情，敏銳的瞬間直覺往往比長篇推演更快抓住關鍵。",
  "21-45": "著重資源配置、秩序管理與團隊分工，合適權責能發揮高度組織力。",
  "35-36": "擁抱新鮮經驗並在歷練裡累積厚度，重點在於帶著彈性享受過程本身。",
  "12-22": "語氣與情感流動細膩富感染力，在氣氛合拍時說出口的話格外動人。",
  "20-34": "行動力與表達同步開啟，忙在自己真正熱愛的事物上最有爆發魅力。",
  "10-34": "靠親身實踐活出自我信念，不愛照搬制式劇本，走自己的路最有能量。",
  "15-5": "把固定生活作息與多變彈性調合在一起，能順暢帶動身邊環境的節拍。",
  "2-14": "握有實務資源動能與對方向的直覺牽引，選對舞台就能穩穩推進大事。",
  "46-29": "對認準的體驗全情投入，跌撞中也能收穫意想不到的轉折與成長。",
  "25-51": "帶著突破框架的勇氣與開闊胸懷，擅長在不確定裡點燃新的嘗試。",
  "10-57": "順著當下身體舒適感與自我原則調整動作，展現流暢而優雅的應變力。",
  "26-44": "擅長辨識人與價值的真實潛力，用好記又真誠的方式把好東西傳遞出去。",
  "37-40": "重視互信、陪伴與清楚的付出回報，能替群體與家庭守住溫暖凝聚力。",
  "34-57": "身體反應與行動力緊密聯動，危機來臨時常能憑直覺俐落保護自己。",
  "27-50": "看重照顧、品質與長久守望的責任感，對身邊重要人很有保護意識。",
  "59-6": "善於拉近人際距離與調整親密界線，能打開真誠深層的雙向合作。",
  "42-53": "懂得把一段經歷完整起頭、發展到收口，歷程越完整越有成熟收穫。",
  "3-60": "在限制與秩序裡醞釀創新突破，接受過渡期的停頓反而能催生轉機。",
  "9-52": "擁有把注意力釘在細節上的靜定耐力，適合處理長週期的專研與校對。",
  "32-54": "兼顧長遠延續性與向上蛻變的野心，懂得評估哪些計畫真正經得起時間。",
  "28-38": "願意為了值得的意義直面挑戰，在磨練裡找出屬於自己的人生答案。",
  "18-58": "敏銳察覺流程哪裡能做得更好，抱持改善喜悅來修正會比苛責更受歡迎。",
  "30-41": "對新體驗充滿想像與熱情，把期待當成旅程風味而非結果包袱會更自在。",
  "19-49": "細膩感受群體需求與彼此底線，講究公平原則與互相照顧的合作關係。",
  "39-55": "情感濃郁且具創意張力，容許心情自然起伏能讓靈感源源不斷湧現。",
};

export const PROFILE_META: Record<string, {
  zh: string;
  en: string;
  summary: string;
  growth: string;
}> = {
  "1/3": {
    zh: "1/3 探究者／烈士",
    en: "1/3 Investigator / Martyr",
    summary: "意識面喜歡先把底細查清楚才安心，潛意識面則靠親手試驗與修正摸出真本事。",
    growth: "把研究與實測交替進行，別因怕犯錯卡在查資料，也別因失敗太快否定累積。",
  },
  "1/4": {
    zh: "1/4 探究者／機會主義者",
    en: "1/4 Investigator / Opportunist",
    summary: "一方面需要紮實知識當靠山，一方面靠長期信任的熟人網絡迎來關鍵機會。",
    growth: "先把本事打深，再大方與身邊信任的朋友分享你正在忙的題目。",
  },
  "2/4": {
    zh: "2/4 隱士／機會主義者",
    en: "2/4 Hermit / Opportunist",
    summary: "獨處充電時最能展現渾然天成的才華，而人生重要轉機多半由熟識的人主動帶來。",
    growth: "在社交與獨處間切換清楚，放心拒接不符合當下狀態的雜聚。",
  },
  "2/5": {
    zh: "2/5 隱士／異端者",
    en: "2/5 Hermit / Heretic",
    summary: "平常渴望安靜做自己，卻常被外界投射成能解決難題的救火關鍵角色。",
    growth: "面對他人期待先確認真實能力與邊界，只接真正對得上你天賦的委託。",
  },
  "3/5": {
    zh: "3/5 烈士／異端者",
    en: "3/5 Martyr / Heretic",
    summary: "從真實試錯裡鍛鍊出實用方案，總能在緊要關頭提出打破常規的新解法。",
    growth: "別把外界過高的想像全背在肩上，坦白分享什麼可行、什麼還需要測試。",
  },
  "3/6": {
    zh: "3/6 烈士／人生典範",
    en: "3/6 Martyr / Role Model",
    summary: "人生前半段充滿鮮活試探與修正，走過歷練後更能以客觀平靜的姿態活出示範。",
    growth: "容許自己對每個階段有不同節奏，早年的彎路正是日後最可貴的底蘊。",
  },
  "4/6": {
    zh: "4/6 機會主義者／人生典範",
    en: "4/6 Opportunist / Role Model",
    summary: "重視穩固友誼與社群連結，隨年齡沉澱後會自然成為身邊人信賴的參考對象。",
    growth: "細心經營核心人脈圈，給自己足夠的退後觀察時間再進入新角色。",
  },
  "4/1": {
    zh: "4/1 機會主義者／探究者",
    en: "4/1 Opportunist / Investigator",
    summary: "並列角度的人生軌跡，同時看重穩定的熟人信任與牢不可破的事實基礎。",
    growth: "把生活軌道守得簡單明朗，靠穩紮穩打就能走出一條獨特長路。",
  },
  "5/1": {
    zh: "5/1 異端者／探究者",
    en: "5/1 Heretic / Investigator",
    summary: "外界容易把你視為帶來實用解法的關鍵角色，而你的內在靠扎實研究撐起這份信任。",
    growth: "承諾之前確認掌握了足夠事實，用實際有效的方案穩穩回應合理期待。",
  },
  "5/2": {
    zh: "5/2 異端者／隱士",
    en: "5/2 Heretic / Hermit",
    summary: "帶著能解決問題的鮮明氣場，卻同樣需要安靜不被打擾的空間讓靈感發酵。",
    growth: "別硬撐著無時無刻上台救援，挑出真正值得出手的時刻才顯得遊刃有餘。",
  },
  "6/2": {
    zh: "6/2 人生典範／隱士",
    en: "6/2 Role Model / Hermit",
    summary: "人生走過早期體驗、中段退後沉澱與後期以身作則三個層次，並自帶渴望安靜的底色。",
    growth: "順著歲月慢慢長出平穩與智慧，在被真心賞識時自然走出來分享即可。",
  },
  "6/3": {
    zh: "6/3 人生典範／烈士",
    en: "6/3 Role Model / Martyr",
    summary: "集結宏觀的觀察視角與永不停止的親身實驗精神，透過持續修正示範真實的彈性。",
    growth: "不用追求零失誤的完美人設，坦誠分享你的修正心得本身就極具啟發。",
  },
};

export const ANGLE_LABEL_ZH = {
  right: "右角度（以個人探索為主線）",
  juxtaposition: "並列角度（走專屬折衷的獨特軌跡）",
  left: "左角度（在與他人的互動合作中展現角色）",
} as const;

export const ANGLE_LABEL_EN = {
  right: "Right Angle (personal journey focus)",
  juxtaposition: "Juxtaposition (fixed unique bridge)",
  left: "Left Angle (transpersonal interactive focus)",
} as const;
