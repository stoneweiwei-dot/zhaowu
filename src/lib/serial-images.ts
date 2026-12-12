import type { Vol1ChapterMeta } from "./novel-vol1";

export type SerialChapterSlug = Vol1ChapterMeta["slug"];
type Place = 1 | 2 | 3 | 4 | 5;
type LocalizedText = { "zh-Hant": string; "zh-Hans"?: string; en: string };

export type SerialImage = {
  src: `/serial/img/${string}`;
  alt: LocalizedText;
  caption?: LocalizedText;
  placement?: { zh: string; en: string };
  width?: number;
  height?: number;
};

export const SERIAL_IMAGES = {
  "intro": {
    src: "/serial/img/intro.webp",
    alt: { "zh-Hant": "九重天雲海層疊，少年獨立崖邊仰望星辰", en: "九重天雲海層疊，少年獨立崖邊仰望星辰" },
    width: 1200,
    height: 800,
  },
  "toc": {
    src: "/serial/img/toc.webp",
    alt: { "zh-Hant": "雲霧山水長卷，遠處一人獨行", en: "雲霧山水長卷，遠處一人獨行" },
    width: 1024,
    height: 512,
  },
  "worldview-tian-tiao": {
    src: "/serial/img/worldview-tian-tiao.webp",
    alt: { "zh-Hant": "白鶴飛過朱紅日輪與雲海，象徵九重天頒布天條", en: "白鶴飛過朱紅日輪與雲海，象徵九重天頒布天條" },
    width: 766,
    height: 880,
  },
  "worldview-huangquan": {
    src: "/serial/img/worldview-huangquan.webp",
    alt: { "zh-Hant": "幽藍水潭與枯柳，魚群困於死水，喻輪迴滯塞", en: "幽藍水潭與枯柳，魚群困於死水，喻輪迴滯塞" },
    width: 766,
    height: 880,
  },
  "worldview-darknet": {
    src: "/serial/img/worldview-darknet.webp",
    alt: { "zh-Hant": "荒野窯爐與孤塔，煙起，左道藏身之地", en: "荒野窯爐與孤塔，煙起，左道藏身之地" },
    width: 766,
    height: 880,
  },
  "worldview-orthodoxy": {
    src: "/serial/img/worldview-orthodoxy.webp",
    alt: { "zh-Hant": "雪中城池殿宇整齊成列，喻天庭編制戶口", en: "雪中城池殿宇整齊成列，喻天庭編制戶口" },
    width: 766,
    height: 880,
  },
  "characters-shenzhao": {
    src: "/serial/img/characters-shenzhao.webp",
    alt: { "zh-Hant": "漫畫風少年沈昭，短髮漢服，右臂彩色刺青", en: "漫畫風少年沈昭，短髮漢服，右臂彩色刺青" },
    width: 1200,
    height: 2133,
  },
  "characters-shopkeeper": {
    src: "/serial/img/characters-shopkeeper.webp",
    alt: { "zh-Hant": "大掌櫃：酒紅長袍，手按烏木算盤", en: "大掌櫃：酒紅長袍，手按烏木算盤" },
    width: 900,
    height: 1350,
  },
  "characters-chenliu": {
    src: "/serial/img/characters-chenliu.webp",
    alt: { "zh-Hant": "陳六：過山瑤首領，靈木青銅義肢，背負補綴戰旗", en: "陳六：過山瑤首領，靈木青銅義肢，背負補綴戰旗" },
    width: 900,
    height: 1350,
  },
  "characters-jinhua": {
    src: "/serial/img/characters-jinhua.webp",
    alt: { "zh-Hant": "金花聖母：白紗覆面，手持斷杵，旁有藥草竹棚", en: "金花聖母：白紗覆面，手持斷杵，旁有藥草竹棚" },
    width: 900,
    height: 1350,
  },
  "characters-zhangbanxian": {
    src: "/serial/img/characters-zhangbanxian.webp",
    alt: { "zh-Hant": "張半仙：寬袍滿懷符籙，掐指算路的年輕道士", en: "張半仙：寬袍滿懷符籙，掐指算路的年輕道士" },
    width: 900,
    height: 1350,
  },
  "characters-taizhen": {
    src: "/serial/img/characters-taizhen.webp",
    alt: { "zh-Hant": "太真夫人立於白鶴旁，一片帶血白鶴羽飄落", en: "太真夫人立於白鶴旁，一片帶血白鶴羽飄落" },
    width: 900,
    height: 1350,
  },
  "characters-yaofeng": {
    src: "/serial/img/characters-yaofeng.webp",
    alt: { "zh-Hant": "妖風：赤紅焦明幼崽，腳下清流環繞", en: "妖風：赤紅焦明幼崽，腳下清流環繞" },
    width: 900,
    height: 1350,
  },
  "characters-jituo": {
    src: "/serial/img/characters-jituo.webp",
    alt: { "zh-Hant": "祇陀太子：金身佛相、金甲白袍，飛鈸隨身", en: "祇陀太子：金身佛相、金甲白袍，飛鈸隨身" },
    width: 900,
    height: 1350,
  },
  "ch01-1": {
    src: "/serial/img/ch01-1.webp",
    alt: { "zh-Hant": "晨霧石橋，白鶴掠過山脊，鶴羽落入沈昭掌心。", en: "晨霧石橋，白鶴掠過山脊，鶴羽落入沈昭掌心。" },
    width: 1200,
    height: 800,
    placement: { zh: "一片泛著微涼清光的羽毛從高空打著旋飄下來", en: "with a cool, clear glow spiraled down" },
  },
  "ch01-2": {
    src: "/serial/img/ch01-2.webp",
    alt: { "zh-Hant": "天幕裂開，玄甲天兵踏雲降臨，沈昭獨立不跪。", en: "天幕裂開，玄甲天兵踏雲降臨，沈昭獨立不跪。" },
    width: 1200,
    height: 800,
    placement: { zh: "一列列身披玄甲的身影踏著翻湧的黑雲垂降而下。", en: "descended on churning black clouds" },
  },
  "ch01-3": {
    src: "/serial/img/ch01-3.webp",
    alt: { "zh-Hant": "堂屋中父親化灰，沈昭跪地欲抱，滿懷成燼。", en: "堂屋中父親化灰，沈昭跪地欲抱，滿懷成燼。" },
    width: 1200,
    height: 800,
    placement: { zh: "沈昭只覺得掌心一空，父親最後望著他的那雙眼睛", en: "hands were empty" },
  },
  "ch01-4": {
    src: "/serial/img/ch01-4.webp",
    alt: { "zh-Hant": "沈昭立於灰雪廢墟，攥灰望天，眼神冷硬。", en: "沈昭立於灰雪廢墟，攥灰望天，眼神冷硬。" },
    width: 1200,
    height: 800,
    placement: { zh: "他站在漫天灰雪中，緩緩抬起頭", en: "stood amid the falling ash snow" },
  },
  "ch01-5": {
    src: "/serial/img/ch01-5.webp",
    alt: { "zh-Hant": "破道觀香案上，血鶴羽壓著殘卷，沈昭持刀凝視。", en: "破道觀香案上，血鶴羽壓著殘卷，沈昭持刀凝視。" },
    width: 1200,
    height: 800,
    placement: { zh: "那裡靜靜躺著一根羽毛。", en: "A feather lay there, still and silent." },
  },
  "ch02-1": {
    src: "/serial/img/ch02-1.webp",
    alt: { "zh-Hant": "雷電照亮破廟，沈昭持柴刀藏身石柱後", en: "雷電照亮破廟，沈昭持柴刀藏身石柱後" },
    width: 1200,
    height: 800,
    placement: { zh: "窗外一道驚雷劈落，慘白的電光瞬間將破敗的正殿照得亮如白晝。", en: "flooding the ruined main hall" },
  },
  "ch02-2": {
    src: "/serial/img/ch02-2.webp",
    alt: { "zh-Hant": "香案上沾血白鶴羽壓住泛黃殘卷", en: "香案上沾血白鶴羽壓住泛黃殘卷" },
    width: 1200,
    height: 800,
    placement: { zh: "那根沾滿鮮血的白鶴羽，就靜靜壓在殘卷上", en: "lay quietly on the fragment" },
  },
  "ch02-3": {
    src: "/serial/img/ch02-3.webp",
    alt: { "zh-Hant": "沈昭練成斂景，融入神像陰影如死物", en: "沈昭練成斂景，融入神像陰影如死物" },
    width: 1200,
    height: 800,
    placement: { zh: "那個少年，竟像是與滿殿積灰、朽木和冰冷石座融為了一體", en: "blend into the dust" },
  },
  "ch02-4": {
    src: "/serial/img/ch02-4.webp",
    alt: { "zh-Hant": "沈昭揮刀拍飛白鶴羽，破開欠條紙網", en: "沈昭揮刀拍飛白鶴羽，破開欠條紙網" },
    width: 1200,
    height: 800,
    placement: { zh: "刀背精準無比地拍在白鶴羽的羽軸尾端", en: "struck the very base of the quill" },
  },
  "ch02-5": {
    src: "/serial/img/ch02-5.webp",
    alt: { "zh-Hant": "十二盞紅燈籠長龍與白骨軟轎逼近破廟", en: "十二盞紅燈籠長龍與白骨軟轎逼近破廟" },
    width: 1200,
    height: 800,
    placement: { zh: "整整十二盞大紅紙燈籠，在傾盆大雨中排成了一條筆直的長龍", en: "Twelve large red paper lanterns" },
  },
  "ch03-1": {
    src: "/serial/img/ch03-1.webp",
    alt: { "zh-Hant": "冷雨中沈昭持柴刀倚樹，遠方黑竹轎與白燈籠浮現。", en: "冷雨中沈昭持柴刀倚樹，遠方黑竹轎與白燈籠浮現。" },
    width: 1200,
    height: 800,
    placement: { zh: "他背靠著粗糙的樹幹，右手依舊死死攥著那把豁了口的柴刀", en: "back against the rough trunk" },
  },
  "ch03-2": {
    src: "/serial/img/ch03-2.webp",
    alt: { "zh-Hant": "竹轎掠過乾涸河床，下方鋪滿崩斷的粗大鐵鏈。", en: "竹轎掠過乾涸河床，下方鋪滿崩斷的粗大鐵鏈。" },
    width: 1200,
    height: 800,
    placement: { zh: "河床底部鋪滿了生鏽的巨大鐵鏈，每一根都有水桶粗細", en: "Huge rusted iron chains carpeted" },
  },
  "ch03-3": {
    src: "/serial/img/ch03-3.webp",
    alt: { "zh-Hant": "地底裂谷中燈火通明的巨大市集，紅黃燈籠照亮岩壁飛簷。", en: "地底裂谷中燈火通明的巨大市集，紅黃燈籠照亮岩壁飛簷。" },
    width: 1200,
    height: 800,
    placement: { zh: "整座城池全靠高懸在岩壁與飛簷上的數萬盞紅、黃兩色燈籠照亮", en: "Tens of thousands of red and yellow lanterns" },
  },
  "ch03-4": {
    src: "/serial/img/ch03-4.webp",
    alt: { "zh-Hant": "借火樓大堂內，暗紅長袍女子撥算盤，沈昭持刀而入。", en: "借火樓大堂內，暗紅長袍女子撥算盤，沈昭持刀而入。" },
    width: 1200,
    height: 800,
    placement: { zh: "正對著大門的太師椅上，坐著一名身穿暗紅色雲錦長袍的女子", en: "In a high-backed armchair" },
  },
  "ch03-5": {
    src: "/serial/img/ch03-5.webp",
    alt: { "zh-Hant": "沈昭仰頭吞下暗金古蟲，赤金雷網與刀劍寒光破門而入。", en: "沈昭仰頭吞下暗金古蟲，赤金雷網與刀劍寒光破門而入。" },
    width: 1200,
    height: 800,
    placement: { zh: "他仰起頭，在漫天壓下的赤金雷威與破門而入的無數刀劍寒光中", en: "He threw his head back" },
  },
  "ch04-1": {
    src: "/serial/img/ch04-1.webp",
    alt: { "zh-Hant": "沈昭吞蟲後在青石板上弓身劇痛，膚泛暗紅蒸出白霧。", en: "沈昭吞蟲後在青石板上弓身劇痛，膚泛暗紅蒸出白霧。" },
    width: 1200,
    height: 800,
    placement: { zh: "它像一顆燒得通紅的生鐵彈丸，在沈昭胸口轟然炸開。", en: "exploded in his chest" },
  },
  "ch04-2": {
    src: "/serial/img/ch04-2.webp",
    alt: { "zh-Hant": "玄甲天兵破門而入，尋血巡查使持金矛鎖定堂內。", en: "玄甲天兵破門而入，尋血巡查使持金矛鎖定堂內。" },
    width: 1200,
    height: 800,
    placement: { zh: "煙塵翻湧之中，十幾道身披玄甲的身影踏火而入。", en: "figures in black armor strode through the flames" },
  },
  "ch04-3": {
    src: "/serial/img/ch04-3.webp",
    alt: { "zh-Hant": "大掌櫃撥動烏木算珠化作帶火黑雨，擊退前排天兵。", en: "大掌櫃撥動烏木算珠化作帶火黑雨，擊退前排天兵。" },
    width: 1200,
    height: 800,
    placement: { zh: "算珠與玄甲天兵的長戟轟然相撞，竟然爆發出金鐵交鳴般的巨響！", en: "beads slammed into the black-armored" },
  },
  "ch04-4": {
    src: "/serial/img/ch04-4.webp",
    alt: { "zh-Hant": "沈昭在雷光中抬頭，新肌如青銅，金蟬道骨初成。", en: "沈昭在雷光中抬頭，新肌如青銅，金蟬道骨初成。" },
    width: 1200,
    height: 800,
    placement: { zh: "雷光之中，一直蜷縮在地上的沈昭，緩緩抬起了頭。", en: "Still curled on the floor in the midst of the lightning" },
  },
  "ch04-5": {
    src: "/serial/img/ch04-5.webp",
    alt: { "zh-Hant": "烏篷小舟衝入紫紅沼澤，五毒瘴林深處巨影現身。", en: "烏篷小舟衝入紫紅沼澤，五毒瘴林深處巨影現身。" },
    width: 1200,
    height: 800,
    placement: { zh: "破曉前的天色陰沉低垂，四周是一片望不到邊際的紫紅色沼澤。", en: "A purple-red swamp stretched away" },
  },
  "ch05-1": {
    src: "/serial/img/ch05-1.webp",
    alt: { "zh-Hant": "烏篷小舟破開紫紅瘴霧，水面如黏稠血漿，沈昭跪按心口。", en: "烏篷小舟破開紫紅瘴霧，水面如黏稠血漿，沈昭跪按心口。" },
    width: 1200,
    height: 800,
    placement: { zh: "烏篷小舟衝出溶洞的剎那，水面像是驟然凝成了黏稠的血漿。", en: "congeal into thick, sticky blood" },
  },
  "ch05-2": {
    src: "/serial/img/ch05-2.webp",
    alt: { "zh-Hant": "大掌櫃負傷立於船頭，與踏水而來的蛇姑對峙，水面毒蛇環伺。", en: "大掌櫃負傷立於船頭，與踏水而來的蛇姑對峙，水面毒蛇環伺。" },
    width: 1200,
    height: 800,
    placement: { zh: "大掌櫃站在船頭，暗紅色的雲錦長袍被瘴氣侵蝕得邊角發黑", en: "Chief Proprietor stood in the bow" },
  },
  "ch05-3": {
    src: "/serial/img/ch05-3.webp",
    alt: { "zh-Hant": "巨獸白骨拱門後，山谷中磷火燈下竹棚遍布，傷患流民與精怪棲身。", en: "巨獸白骨拱門後，山谷中磷火燈下竹棚遍布，傷患流民與精怪棲身。" },
    width: 1200,
    height: 800,
    placement: { zh: "穿過兩座由無數巨大獸骨交錯搭成的拱門後，眼前的景象讓沈昭腳步微頓。", en: "archways built from countless interlocking bones" },
  },
  "ch05-4": {
    src: "/serial/img/ch05-4.webp",
    alt: { "zh-Hant": "沈昭以掌按大掌櫃左肩，強吸赤金雷煞，右臂如燒紅鐵。", en: "沈昭以掌按大掌櫃左肩，強吸赤金雷煞，右臂如燒紅鐵。" },
    width: 1200,
    height: 800,
    placement: { zh: "沈昭掌心暗金紋路驟亮，一股霸道絕倫的吸力轟然爆發！", en: "Then came a sudden, irresistible pull" },
  },
  "ch05-5": {
    src: "/serial/img/ch05-5.webp",
    alt: { "zh-Hant": "天穹光柱撕開瘴霧，青銅古鏡白光直照沈昭胸口。", en: "天穹光柱撕開瘴霧，青銅古鏡白光直照沈昭胸口。" },
    width: 1200,
    height: 800,
    placement: { zh: "一道冰冷無情的白光穿透層層迷霧，精準無比地照在了沈昭胸口", en: "struck Shen Zhao square in the chest" },
  },
  "ch06-1": {
    src: "/serial/img/ch06-1.webp",
    alt: { "zh-Hant": "照業鏡白光鎖定，沈昭跪地強撐", en: "照業鏡白光鎖定，沈昭跪地強撐" },
    width: 1200,
    height: 800,
    placement: { zh: "沈昭悶哼一聲，單膝重重跪倒在碎石地上，右手五指死死扣進胸前衣襟。", en: "dropped hard to one knee" },
  },
  "ch06-2": {
    src: "/serial/img/ch06-2.webp",
    alt: { "zh-Hant": "金花聖母撒藥霧攔縛靈金絲", en: "金花聖母撒藥霧攔縛靈金絲" },
    width: 1200,
    height: 800,
    placement: { zh: "劇毒藥霧與縛靈金絲相撞，頓時冒起陣陣刺鼻的白煙。", en: "white smoke rose where the poisonous medicinal mist" },
  },
  "ch06-3": {
    src: "/serial/img/ch06-3.webp",
    alt: { "zh-Hant": "三顆裂珠破空擊向照業鏡", en: "三顆裂珠破空擊向照業鏡" },
    width: 1200,
    height: 800,
    placement: { zh: "三顆燃燒著暗金色雷煞的裂珠如三顆流星般破空而起", en: "three cracked beads shot upward like meteors" },
  },
  "ch06-4": {
    src: "/serial/img/ch06-4.webp",
    alt: { "zh-Hant": "沈昭拔地而起迎向青玉大印", en: "沈昭拔地而起迎向青玉大印" },
    width: 1200,
    height: 800,
    placement: { zh: "整個人竟拔地而起，迎著那座磨盤大小的青玉方印直衝上去！", en: "launched himself straight up" },
  },
  "ch06-5": {
    src: "/serial/img/ch06-5.webp",
    alt: { "zh-Hant": "深淵裂隙前二人察看染血甲片", en: "深淵裂隙前二人察看染血甲片" },
    width: 1200,
    height: 800,
    placement: { zh: "大地彷彿被一柄無形的巨斧劈出了一道深不見底的陰陽裂隙。", en: "an invisible axe had cleaved the earth" },
  },
} satisfies Record<string, SerialImage | null> & Record<`${SerialChapterSlug}-${Place}`, SerialImage | null>;

export type SerialImageKey = keyof typeof SERIAL_IMAGES;
