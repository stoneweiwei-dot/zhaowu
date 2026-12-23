import { RoyalRoadFictions } from "./royal-road-fictions";
import { SerialChapterIllustrations, SerialImageFrame } from "@/components/serial-image-frame";
import { SerialEnglishChapterVideo } from "@/components/serial-video-player";
import { SERIAL_EN_VIDEOS } from "@/lib/serial-en-videos";
import { Link, useRouterState } from "@tanstack/react-router";
import { toPublic, ZHAOWU_ORIGIN } from "@/lib/novel-site";
import { useEffect, useState } from "react";
import { useI18n, type Locale } from "@/lib/i18n";
import { PurchaseConsent, usePurchaseConsent, consentNeededText } from "@/components/purchase-consent";
import { NovelChapterBody } from "@/components/novel-chapter-body";
import { SerialListenPlayer } from "@/components/serial-listen";
import { loadNovelChapter, type ChapterResult, type PaidChapterId } from "@/lib/novel-chapter-reader";
import { startNovelVol1Checkout } from "@/lib/report-access";
import chapterOne from "@/content/serial-vol1/ch01.md?raw";
import chapterTwo from "@/content/serial-vol1/ch02.md?raw";
import chapterThree from "@/content/serial-vol1/ch03.md?raw";
import chapterOneEn from "@/content/serial-vol1/ch01-en.md?raw";
import chapterTwoEn from "@/content/serial-vol1/ch02-en.md?raw";
import chapterThreeEn from "@/content/serial-vol1/ch03-en.md?raw";
import {
  chapterBySlug,
  readSerialProgress,
  saveSerialProgress,
  serialCopyrightNotice,
  SERIES_AUTHOR_BADGE,
  SERIES_PRICE_LABEL,
  SERIES_SHORT_TITLE,
  SERIES_SHORT_TITLE_EN,
  SERIES_SHORT_TITLE_ZH,
  SERIES_TITLE,
  SERIES_TITLE_EN,
  VOL1_CHAPTERS,
  type SerialReadingProgress,
  type Vol1ChapterMeta,
} from "@/lib/novel-vol1";
import "@/serial-reader.css";

const CHAPTER_SEVEN_PREVIEW = {
  zh: [
    "指尖觸到那半塊黑色皮甲的剎那，一股混合著陳年老血、硫磺與枯草灰的粗糲氣息，順著沈昭的指腹直往鼻腔裡鑽。",
    "皮甲極厚，顯然是用某種深山老獸的背皮揉製而成，邊緣處卻不是被刀劍劈斷的，而是像被一柄燒紅的巨斧硬生生撕扯開來，焦黑的斷口上還沾著幾粒細碎的青銅渣。甲面上刻著的殘缺「甲」字，已被暗紅色的血水浸透，卻依舊透著一股寧折不彎的凶悍之氣。",
    "「別看了，這不是天庭那群老爺們穿的貨色。」",
  ],
  en: [
    "The instant Shen Zhao's fingertips touched the broken piece of black leather armor, a raw reek of old blood, sulfur, and the ash of dry grass seemed to travel straight from the pads of his fingers to his nostrils.",
    "The leather was extraordinarily thick, plainly worked from the back hide of some old beast from deep in the mountains. No sword or saber had cut that edge. It looked as though a huge red-hot axe had torn it apart by brute force. Flecks of bronze still clung to the blackened break. The leather was soaked in dark red blood where the incomplete character \"jia,\" meaning \"armor,\" had been carved. Even now the mark had the ferocity of something that would sooner break than bend.",
    "\"Enough staring. That's nothing the fine gentlemen of the Celestial Court would wear.\"",
  ],
};

const CHAPTER_EIGHT_PREVIEW = {
  zh: [
    "刺骨的陰河水一漫過頭頂，地底峽谷裡那陣轟隆隆的落石悶響便瞬間被隔絕在了水幕之外。",
    "水底極暗，卻並非伸手不見五指的死黑。水面之下三尺處，每隔十幾丈便漂浮著一盞巴掌大小的慘白紙燈籠，燈籠裡沒有蠟燭，只幽幽燃著一豆綠瑩瑩的冷火，順著湍急的水流無聲無息地往東北方向漂去，像一條在漆黑地脈裡蜿蜒遊走的鬼火長蛇。",
    "沈昭左手死死扣住紅娘子的手腕，右手將懷裡那塊剛從陳六手中接過的六甲兵符往衣襟深處按了按，雙腿在水下猛地一蹬，借著暗流的推力順水疾馳。",
  ],
  en: [
    "The moment the bone-chilling water of the yin river closed over Shen Zhao's head, it shut out the muffled thunder of falling rock in the underground gorge.",
    "It was dark underwater, though he could still make out his hand in front of his face. Three feet beneath the surface, deathly white paper lanterns no bigger than his palm drifted a hundred feet or more apart. There wasn't a candle in any of them. A pinprick of cold green fire burned in each. The swift current swept them silently northeast, a long serpent of ghostfire winding through the black earth veins.",
    "Shen Zhao held the Lady in Red fast by the wrist with his left hand. With his right he pressed the Six Armors Military Tally Chen Liu had just given him deeper inside his robe. Then he kicked hard and let the undercurrent carry them swiftly downstream.",
  ],
};

const CHAPTER_NINE_PREVIEW = {
  zh: [
    "夜風穿過北嶺亂石間的松林，發出陣陣嗚咽般的低鳴，將山坳底下那股濃稠得化不開的血腥與硫磺氣息一陣陣往高處推湧。",
    "沈昭伏在生滿青苔的巨岩後方，半個身子幾乎與冰冷的岩面融為一體。在《隱景八化》第一重「斂景」的催動下，他周身毛孔緊閉，心跳慢得像一口將涸的古井，就連剛剛在藥鼎裡淬鍊過的金蟬道骨，也將那抹暗金色的微光死死鎖進了脊柱最深處。",
    "他微微偏過頭，目光穿過低垂的松枝縫隙，將山坳底下的情形一寸寸收進眼底。",
  ],
  en: [
    "The night wind gave a low, mournful whine as it threaded through the pines and jumbled rocks of North Ridge. Gust after gust drove the reek of blood and sulfur up from the hollow, thick enough to hang in the air.",
    "Shen Zhao lay behind a moss-covered boulder, half his body all but one with the cold rock. He drew on Vista-Sheathing, the first stage of the Eight Transformations of the Hidden Vista. Every pore closed, and his heartbeat dwindled like the last trickle of water in an old well. Even his Golden Cicada Dao Bones, freshly tempered in the medicinal cauldron, held their faint dark gold gleam locked deep in his spine.",
    "He tilted his head a fraction and took in the hollow below, inch by inch, through the gaps in the low pine boughs.",
  ],
};

const CHAPTER_TEN_PREVIEW = {
  zh: [
    "暮色像一匹浸了冷水的深青色麻布，順著東陵外圍層層疊疊的山巒往下壓，轉眼便將四十里山道吞沒了大半。",
    "青石古道蜿蜒在半山腰上，兩旁盡是枝幹虯曲的老松與齊腰深的荒草。山風掠過林梢，捲起幾片枯黃的落葉，在石階上打著旋兒滾遠。走在前頭的沈昭步履極穩，新換上的深青色粗布短打在暮風裡微微貼著身形，每一步踩在青石板上都幾乎沒有聲響。",
    "他舌尖底下正含著一粒盤三妹早上給的「清心避瘴丹」。藥丸只有綠豆大小，入口便沁出一縷極清極涼的雪蓮甘露，順著咽喉緩緩往下滲，與昨夜在藥鼎裡泡出的「寒髓定魂湯」藥力遙遙相應，將心脈深處那隻六翅金蟬死死按在蟄伏之中。",
  ],
  en: [
    "Dusk pressed down over ridge after ridge beyond Dongling like a bolt of dark blue hemp cloth soaked in cold water. In moments it had swallowed most of the forty li of mountain road.",
    "The old bluestone road wound along the mountainside between gnarled pines and waist-high grass. Wind skimmed the treetops and sent a few withered yellow leaves spinning down the stone steps. Shen Zhao led the way, his stride steady. The evening breeze pressed his freshly donned dark blue jacket and trousers against him, tracing his outline through the coarse cloth. His footfalls on the bluestone were almost soundless.",
    "Under his tongue was a Heart-Cleansing Miasma-Warding Pill that Pan Sanmei had given him that morning. It was no bigger than a mung bean. The moment it touched his tongue, it released a trickle of sweet snow lotus nectar, pure and cool. It seeped slowly down his throat, reinforcing the lingering effects of the Cold Marrow Soul-Steadying Decoction he'd absorbed in the medicine cauldron the night before. Together they kept the Six-Winged Golden Cicada dormant deep in his heart meridians.",
  ],
};

const CHAPTER_ELEVEN_PREVIEW = {
  zh: [
    "晨霧順著清河寬闊的水面緩緩鋪開，將整座石拱橋裹進了一片朦朧的玉綠色水汽裡。",
    "天剛破曉，東方山脊線上才滲出一抹極淡的魚肚白，清河鎮方向卻已經隱隱傳來了人聲鼎沸的喧嘩——那是三千多名劫後餘生的百姓陸續從迷神香的昏睡中醒來，正驚疑不定地湧向鎮中央那口撒了「清穢鎮瘟散」的青石大井。",
    "橋頭風冷，露水打濕了石欄上的青苔。沈昭站在橋拱最高處，並未回頭多看那座逐漸恢復煙火氣的小鎮，而是攤開右手掌心，借著微弱的晨光，仔細審視著剛從彌勒金像內部拆下來的那塊赤銅調令牌。",
  ],
  en: [
    "Morning mist spread slowly across the broad surface of the Qinghe River, wrapping the whole stone arch bridge in a haze of jade-green vapor.",
    "Dawn had barely broken. A sliver of pale light was just seeping over the eastern ridge, yet a low hubbub already carried from Qinghe Town. More than three thousand survivors were waking one by one from the stupor of the Bewitching Incense. Frightened and bewildered, they streamed toward the great bluestone well in the center of town. Its water had been treated with Impurity-Cleansing Plague-Suppressing Powder.",
    "The wind at the bridgehead was cold, and dew wet the moss on the stone railing. Shen Zhao stood at the crown of the arch. Leaving the town to stir back to life behind him, he opened his right hand and, in the faint morning light, studied the red copper dispatch tablet he'd just pried from inside the gilded statue of Maitreya.",
  ],
};

const CHAPTER_TWELVE_PREVIEW = {
  zh: [
    "冰冷刺骨的暗澗河水漫過腰際，迅速吞沒了三人躍入水潭時濺起的最後一圈漣漪。",
    "頭頂上方，那道橫掃過西側懸崖的淡金色巡天監察神光僅隔著數丈厚的石灰岩層掠過，帶起一陣沉悶如雷的空氣震顫。岩頂積蓄了數百年的鐘乳石尖端簌簌落下幾粒細碎的石粉，掉進幽暗的水面裡，連半點聲響都沒能傳出去。",
    "地下暗澗極窄，最寬處不過丈餘，兩側皆是常年被流水沖刷得光滑如鏡的青灰岩壁。河水幽深，在幾乎不見天光的地底呈現出一種近乎墨玉般的深青色，水流湍急卻異常平穩，帶著一股從十萬大山腹地滲出來的凜冽寒氣，順著地勢朝東南方向奔湧而去。",
  ],
  en: [
    "The icy water of the underground stream rose to their waists, swallowing the last ring of ripples from their plunge into the pool.",
    "Overhead, the pale gold beam of Sky-Patrolling Divine Light that had swept the western cliff swept past, only a few dozen feet of limestone between it and them. The air shuddered with a sound like muffled thunder. A dusting of grit shook loose from the tips of stalactites centuries in the making and fell into the dark water without a sound.",
    "The underground ravine was scarcely more than ten feet across at its widest. Years of running water had polished the blue-gray walls on either side smooth as mirrors. The water was deep, and where almost no daylight reached it, it was the deep green of ink-dark jade. The current ran swift and remarkably even, carrying a biting chill that seeped out of the heart of the Hundred Thousand Mountains as it rushed downhill to the southeast.",
  ],
};

const CHAPTER_THIRTEEN_PREVIEW = {
  zh: [
    "江風如刀，捲著濃重的水腥氣與碎草葉，狠狠刮過青石高崖的邊緣。",
    "一行人自石鼓渡沿清河下游東行至此，暮色已徹底沉了下來，西天最後一抹橘紅被厚重的鉛灰色雲層吞沒，天地間只剩下一片蒼茫而壓抑的暗青色。懸崖下方百丈處，奔流萬里的大江正像一頭被鐵鏈勒斷了咽喉的巨獸，在寬闊的河谷裡瘋狂翻滾、咆哮。數丈高的渾濁黃浪一排接著一排狠狠砸在兩岸的青石堤壩上，轟鳴聲震得腳底下的山岩都在微微發顫。",
    "江心深處，水霧迷濛，隱約有赤金色的電光與墨綠色的水柱在波濤底下猛烈對撞，激起一道道沖天而起的水幕。",
  ],
  en: [
    "The river wind cut like a blade, whipping up the heavy stench of water and shredded grass as it scraped savagely over the edge of the blue-stone cliff.",
    "The company had traveled east from Stone Drum Ferry along the lower Qinghe River, and now dusk had fully settled over the land. The last smear of orange-red in the western sky was swallowed by heavy lead-gray clouds, leaving the whole of heaven and earth drowned in a vast, oppressive blue-black gloom. A hundred zhang below the cliff, the Great River, after running ten thousand li, thrashed and roared through its broad valley like some gigantic beast with an iron chain torn through its throat. Rows of turbid yellow waves, each several zhang high, slammed again and again against the blue-stone embankments on both banks. The thunder of it made the mountain rock beneath their feet tremble.",
    "Deep at the center of the river, amid the churning mist, red-gold lightning and ink-green columns of water collided savagely beneath the waves, hurling up curtain after curtain of water that shot skyward.",
  ],
};

const CHAPTER_FOURTEEN_PREVIEW = {
  zh: [
    "大江北岸的支流暗汊窄得像一條被蘆葦縫合起來的墨綠色裂口，兩岸齊人高的枯葦在夜風裡沙沙低語，將兩葉沒有懸掛半盞燈火的狹長快船嚴嚴實實地掩進了濃重的夜色之中。",
    "船頭破開幽深如墨的河水，只發出極輕微的「嘩啦」水聲。兩名頭生青色鱗角、身披水草短褐的大江水族暗哨分立船尾，手中烏木長槳每次入水都悄無聲息，藉著水府暗流的推力，載著沈昭一行二十二人朝著西北方北嶺官道的方向疾馳而去。",
    "四更天剛過，夜露最寒。",
  ],
  en: [
    "A tributary inlet on the north bank of the Great River lay as narrow as an ink-green gash stitched shut by river reeds. On both banks, man-high withered reeds whispered in the night wind, completely veiling two long, narrow skiffs that flew not a single lamp in the heavy darkness.",
    "The prows cut through the deeply dark, inky river water with only the faintest \"huala\" sound of water. Two water-kin sentries of the Great River stood at the sterns, green scaled horns on their heads and short brown water-grass garments on their bodies. Their long oars of black wood entered the water without a sound each time, and using the thrust of the water palace's hidden currents, carried Shen Zhao's party of twenty-two swiftly toward the North Ridge official road in the northwest.",
    "The fourth watch had just passed, and the night dew was at its coldest.",
  ],
};

const CHAPTER_FIFTEEN_PREVIEW = {
  zh: [
    "晨曦前的荒原冷得像一塊剛從冰窖裡撈出來的生鐵，高空那張遮天蔽日的金色天網大陣正發出令人牙酸的「嗡嗡」震鳴，無數道星宿符文交織成網，將方圓十里內的草木、泥土與流動的風都死死鎖在其中。",
    "東側岩溝邊緣，兩名身形壯碩的過山瑤戰士阿山與鐵牛正紅著眼眶，一左一右死死架住沈昭的胳膊，借著岩壁陰影往柳樹灣水口的方向狂奔。在他們身前幾步，另外幾名瑤族漢子背著昏迷不醒的張半仙，護著左腕滲血的紅娘子，正拼命朝著溝底那片茂密的蘆葦暗汊衝去。",
    "身後荒原中央，歲君太歲殷郊那三顆猙獰神首同時俯瞰下來，額頭豎眼吞吐著森然寒芒，上方兩隻巨手再度高高舉起了那口鑄滿冤魂浮雕的暗青銅落魂鐘。陳六用雙腿靈木青銅義肢與血肉之軀硬生生扛出的那三息生機，眼看就要徹底耗盡。",
  ],
  en: [
    "The wasteland before dawn was cold as raw iron just hauled from an ice cellar. High above, the golden sky-net formation that blotted out the heavens gave off a teeth-grating, buzzing tremor. Countless stellar runes wove together into a net that locked down every blade of grass, every clod of earth, and even the flowing wind within ten li.",
    "At the edge of the eastern rock gully, two broad-shouldered Guoshan Yao warriors, Ashan and Tieniu, their eyes red-rimmed, held Shen Zhao's arms in a death grip on either side. Using the shadow of the cliff wall, they sprinted toward the mouth of Willow Bay. A few paces ahead, several other Yao men carried the unconscious Zhang Banxian on their backs and shielded the Lady in Red, whose left wrist was seeping blood, as they all fought their way toward the dense reed-choked inlet at the bottom of the gully.",
    "Behind them in the center of the wasteland, the Grand Duke of the Year, Yin Jiao, glared down with all three of his hideous divine heads at once. The vertical eye on his forehead pulsed with a frigid, piercing light. Above him, his two giant hands raised the dark bronze Soul-Falling Bell once more, its surface carved with writhing reliefs of vengeful souls. The three breaths of life that Chen Liu had fought to buy with his flesh-and-blood body and his two dark spiritwood-and-bronze prosthetic legs were about to run out.",
  ],
};

const CHAPTER_SIXTEEN_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "晨曦從秦嶺餘脈的重巒疊嶂間滲出來時，荒原上的夜霧還未散盡，草葉上凝著一層細碎的白霜，踩上去發出輕微的「沙沙」聲。",
    "一行十五道身影沿著一條早已被荒草掩去大半的黃土古道，頂著清冷的山風一路向西。",
  ],
  en: [
    "Zhaowu · S Original",
    "When the first light of dawn seeped through the layered ridges of the Qinling foothills, the night mist over the wasteland had not yet fully dispersed. A fine layer of white frost clung to the blades of grass, and every step sent up a faint, crisp rustling.",
    "A line of fifteen figures followed an old loess road, more than half swallowed by wild grass, pressing steadily westward against the cold mountain wind.",
  ],
};

const CHAPTER_SEVENTEEN_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "黎明前的戈壁荒原冷得像一塊剛從九幽寒潭裡撈出來的生鐵，呼嘯的朔風捲著細碎砂礫，狠狠抽打在砂石高坡的背風處。",
    "東方天際已然滲出一抹魚肚白，十餘里外那座曾號稱大同福地的岐山鎮，此刻正被滾滾濃煙與沖天火光吞沒，隱約傳來三一教弟子驚慌失措的鐘鳴與流民四散奔逃的喧嘩。然而，高坡之上卻沒有一個人回頭多看一眼——所有人的目光，都被西方蒼穹深處那道突如其來的恐怖異象死死攫住了。",
  ],
  en: [
    "Zhaowu · S Original",
    "The Gobi wilderness before dawn was as cold as raw iron freshly dredged from the depths of the Ninefold Abyss. The howling north wind swept up fine grit and sand, lashing it savagely against the lee side of the sandy heights.",
    "A pale, fish-belly-white glow had already begun to seep into the eastern horizon. More than ten li away, Qishan Town—once famed as the Datong Blessed Land—was being swallowed by billowing smoke and fire that shot toward the heavens. The panicked ringing of bells by disciples of the Three-in-One Teaching and the uproar of refugees scattering in every direction drifted faintly through the air. Yet not one person on the high ridge looked back. Every gaze had been seized by the terrifying apparition that had suddenly appeared in the depths of the western heavens.",
  ],
};

const CHAPTER_EIGHTEEN_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "大荒原上的風，從來不帶半點人間煙火的暖意。",
    "朔風貼著乾裂的黃土與暗褐色礫石地面橫掃過去，捲起一道道灰黃色的沙霧，打在粗布衣衫上發出「噼啪」的脆響。眾人自風蝕赤砂谷西口踏出之後，已頂著這股狂暴的罡風往荒原深處行進了近兩個時辰。",
  ],
  en: [
    "Zhaowu · S Original",
    "The wind over the Great Wilderness had never carried the slightest warmth of the mortal world.",
    "The bitter north wind swept low across the cracked yellow earth and dark-brown gravel, raising sheets of gray-yellow sand-mist that struck their coarse clothes with sharp, cracking snaps. Since emerging from the western entrance of the Wind-Eroded Red Sand Valley, the group had already spent nearly four hours pressing into the depths of the wasteland beneath this raging gale.",
  ],
};

const CHAPTER_NINETEEN_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "斷脈焦谷西端岩階盡頭，十六人頂著朔風踏出天界裂隙荒原。短髮少年沈昭身著青綠色漢服，左臂纏著細麻布條，隱現暗金色蟬翼紋路，右臂盤踞彩色刺青。他按住胸口封存陳六殘魂的六甲兵符，懷揣白鶴羽、《隱景八化》殘卷與《九天抽脈玉簡》，心脈深處六翅金蟬燥熱翻湧，反噬期限只剩四十八天。右肩赤紅幼鳥妖風抖落淡金冠羽，噴出一縷玉綠水霧淨化殘餘災氣，紅娘子、張半仙、肩蹲黑貓的獨孤陀與十二名過山瑤戰士緊隨其後。",
    "穿過水波般的空間霧氣，巨碑以利爪刻著「虎王嶺」三字。此地乃大地妖修自治領地，虎王拒納靈炁並庇護底層小妖。眾人步入山腰妖市，黃鼠狼擺攤賣藥，凡人逃難匠師替牛頭小妖打鐵，以物易物。",
  ],
  en: [
    "Zhaowu · S Original",
    "At the end of the stone steps on the western edge of Severed Vein Charred Valley, the company of sixteen braved the bitter north wind and emerged from the wasteland of celestial rifts. The short-haired youth Shen Zhao wore cyan-green Hanfu, his left arm wrapped in strips of fine hemp cloth beneath which dark-gold cicada-wing patterns were faintly visible, while colorful tattoos coiled around his right arm. He pressed a hand against the Six Armors Military Tally at his chest, within which Chen Liu's soul remnant was sealed. He carried the white crane feather, the fragment of the Eight Transformations of the Hidden Vista, and the Nine Heavens Vein-Extraction Jade Slip within his robes. Deep within his heart meridian, the scorching qi of the Six-Winged Golden Cicada surged restlessly. Only forty-eight days remained before its backlash. Demonic Wind, the scarlet juvenile bird perched upon his right shoulder, shook loose its pale-gold crown feathers and breathed a wisp of jade-green water mist to purify the lingering calamity qi. Lady in Red, Zhang Banxian, Dugu Tuo with a black cat perched upon his shoulder, and the twelve Guoshan Yao warriors followed closely behind.",
    "Passing through spatial mist that rippled like water, they encountered an enormous stone stele bearing three characters carved by sharp claws: \"Tiger King's Ridge.\" This was an autonomous territory belonging to the demon cultivators of the earthly realm, where the Tiger King refused to surrender spirit qi as tribute and sheltered lesser demons of the lowest ranks. The company entered a demon market halfway up the mountain. Weasels sold medicinal remedies from roadside stalls, while fugitive mortal craftsmen forged iron for lesser ox-headed demons, exchanging goods through barter.",
  ],
};

const CHAPTER_TWENTY_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "「無籍生魂……候補入冊……」那道沙啞而木然的聲音，依舊順著灰白色石階緩緩飄蕩上來。",
    "沈昭沿著石階往下走了約莫百餘步，身後靈幽魔宮偏殿透出的玉綠色光芒便已徹底消失。四周沒有風，唯有一股極其潮濕的陰冷氣息，順著眾人的衣襟與袖口不斷往血肉深處鑽去。奇怪的是，越往石階深處走，那陣沉悶而富有規律的響聲反而變得越發清晰。",
  ],
  en: [
    "Zhaowu · S Original",
    "\"Unregistered living soul... awaiting supplementary enrollment...\" That hoarse, mechanical voice continued drifting slowly upward along the gray-white stone staircase.",
    "Shen Zhao descended the stone steps for a hundred-odd paces before the jade-green radiance emanating from the side hall of the Numinous Dark Demon Palace vanished completely behind him. There was no wind, only an intensely damp and chilling aura that continuously seeped through everyone's lapels and sleeves, penetrating deep into their flesh. Strangely enough, the farther they descended, the clearer that muffled, rhythmic sound became.",
  ],
};

const CHAPTER_21_PREVIEW = {
  zh: [
    "昭梧・S 原創",
    "黃泉下游那片終年不散的灰黑色濃霧，彷彿被一柄無形的巨鐮從中緩緩剖開。數百盞慘白色燈籠懸於陰雲深處，將那座高聳入雲的巨大古城映照得愈發森嚴而冰冷。方圓數里之內，竟連一株枯草、一棵死樹都尋不見，唯有那些從乾涸河床深處延伸而來的暗金色青銅管道，如同一條條盤踞於地下的巨蛇，最終盡數沒入古城之中。",
    "與人間那些歷經數百年風雨的古老城郭不同，這座古城沒有尋常的磚瓦城牆，而是由整塊整塊泛著死灰色光澤的玄鐵與青銅壘砌而成。每一塊玄鐵之上皆刻有密密麻麻的陰司篆文，彼此之間以暗金色符線相連。那些符線每隔數息便會微微亮起一次，隨之而來的，則是一陣從城牆深處傳出的沉悶震響。",
  ],
  en: [
    "Zhaowu · S Original",
    "The dense gray-black mist that lingered perpetually over the lower reaches of the Yellow Springs seemed to part slowly beneath the blade of an invisible, gigantic scythe. Hundreds of deathly white lanterns hung deep within the yin clouds, illuminating an enormous ancient city that towered into the heavens, lending its imposing silhouette an even more forbidding and chilling appearance. Within several li of the city, not so much as a blade of withered grass or a single dead tree could be found. There were only dark-gold bronze pipes extending from the depths of the desiccated riverbed, resembling enormous serpents coiled beneath the earth, all ultimately disappearing into the ancient city.",
    "Unlike the ancient cities of the mortal realm that had weathered centuries of wind and rain, this city possessed no ordinary walls of brick and tile. Instead, its walls had been constructed from enormous blocks of profound iron and bronze, each gleaming with a deathly gray luster. Every block of profound iron was densely engraved with the seal script of the Underworld, interconnected by dark-gold runic lines. Once every few breaths, those lines faintly illuminated, accompanied by a muffled reverberation emanating from deep within the city walls.",
  ],
};

const PAID_CHAPTER_PREVIEWS: Partial<Record<Vol1ChapterMeta["slug"], typeof CHAPTER_SEVEN_PREVIEW>> = {
  ch07: CHAPTER_SEVEN_PREVIEW,
  ch08: CHAPTER_EIGHT_PREVIEW,
  ch09: CHAPTER_NINE_PREVIEW,
  ch10: CHAPTER_TEN_PREVIEW,
  ch11: CHAPTER_ELEVEN_PREVIEW,
  ch12: CHAPTER_TWELVE_PREVIEW,
  ch13: CHAPTER_THIRTEEN_PREVIEW,
  ch14: CHAPTER_FOURTEEN_PREVIEW,
  ch15: CHAPTER_FIFTEEN_PREVIEW,
  ch16: CHAPTER_SIXTEEN_PREVIEW,
  ch17: CHAPTER_SEVENTEEN_PREVIEW,
  ch18: CHAPTER_EIGHTEEN_PREVIEW,
  ch19: CHAPTER_NINETEEN_PREVIEW,
  ch20: CHAPTER_TWENTY_PREVIEW,
  ch21: CHAPTER_21_PREVIEW,
};

function parseFreeChapter(raw: string) {
  const [title, ...lines] = raw.trim().split(/\r?\n|\x0b/);
  const cleaned = lines
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        line !== SERIES_AUTHOR_BADGE &&
        line !== "---" &&
        !line.startsWith("卷一全本買斷") &&
        !line.startsWith("《九天破妄記》為 S") &&
        !line.includes("A$9.90") &&
        !line.includes("zhao-wu.com/serial/vol1") &&
        !line.startsWith("Buy ") &&
        !line.startsWith("Nine Heavens: Breaking the Illusion is an original work") &&
        !line.startsWith("The Ninefold Empyrean: A Chronicle of Maya's End is an original work") &&
        !/^第[一二三四五六]章\s/.test(line) &&
        !line.startsWith("(The first three chapters are free"),
    );
  return { title: title.replace(/^#\s*/, "").trim(), lines: cleaned };
}

const FREE_CHAPTER_BODIES: Record<string, { title: string; lines: string[] }> = {
  ch01: parseFreeChapter(chapterOne),
  ch02: parseFreeChapter(chapterTwo),
  ch03: parseFreeChapter(chapterThree),
};

const FREE_CHAPTER_BODIES_EN: Record<string, { title: string; lines: string[] }> = {
  ch01: parseFreeChapter(chapterOneEn),
  ch02: parseFreeChapter(chapterTwoEn),
  ch03: parseFreeChapter(chapterThreeEn),
};

function uiCopy(locale: Locale) {
  if (locale === "zh-Hans") {
    return {
      eyebrow: "昭梧 · 连载",
      lead: "前三章免费试读，请慢慢读。",
      startFirst: "开始阅读第一章",
      continueLabel: (n: number) => `继续阅读第 ${n} 章`,
      tocTitle: "章节目录",
      tocButton: "目录",
      prevChapter: "上一章",
      nextChapter: "下一章",
      backToVol: "返回卷一目录",
      freeBadge: "免费试读",
      paidBadge: "卷一全本",
      unlockedBadge: "已开通",
      buyTitle: "续读卷一全本",
      buyDesc: "卷一全本 A$9.90，一次开通，不自动续费。可读第四至六章及后续章节。",
      buyButton: `开通卷一全本 · ${SERIES_PRICE_LABEL}`,
      ch3HookTitle: "前三章试读至此",
      ch3HookBody: "卷一全本 A$9.90，一次开通，不自动续费。可续读第四章《以骨为炉》、第五章《瘴林问药》与第六章《镜照业火，血破重围》。",
      ch3BuyLink: "续读卷一全本",
      unlockedStatus: "卷一已开通，可阅读全部已上线章节。",
      notReady: "尚未开放开通。请稍后再试。",
      storage: "无法在此浏览器保存凭证。请允许网站存储数据或改用其他浏览器后再继续。",
      fail: "暂时无法前往开通，请稍后重试。",
      pending: "正在确认开通状态。如等待较久，请先刷新本页，避免重复操作。",
      lockedBody: "本章收录于《九天破妄记》·卷一全本。一次开通即可阅读，不自动续费。",
      unavailable: "本章暂时无法读取，请重试。",
      retry: "重试读取本章",
      checking: "正在确认本章阅读权限…",
      originalNote: "本作正文以繁体呈现，保留原著语感。",
      serialLandingLead: "东方仙侠与因果秩序长篇连载。前三章免费试读，请慢慢读。",
      enterVol1: "查看目录与卷一简介",
    };
  }
  if (locale === "en") {
    return {
      eyebrow: "ZHAOWU · SERIAL",
      lead: "Chapters 1–3 are free to read. Take your time.",
      startFirst: "Read Chapter 1",
      continueLabel: (n: number) => `Continue Chapter ${n}`,
      tocTitle: "Chapter directory",
      tocButton: "Contents",
      prevChapter: "Previous chapter",
      nextChapter: "Next chapter",
      backToVol: "Volume 1 contents",
      freeBadge: "Free",
      paidBadge: "Volume 1",
      unlockedBadge: "Unlocked",
      buyTitle: "Continue Volume 1",
      buyDesc: "Volume 1 complete · A$9.90, one-time access with no auto-renewal. Opens Chapters 4–6 and onward.",
      buyButton: `Continue Volume 1 · ${SERIES_PRICE_LABEL}`,
      ch3HookTitle: "End of free chapters (1–3)",
      ch3HookBody: "Volume 1 complete · A$9.90, one-time access with no auto-renewal. Continues with Chapters 4, 5, and 6.",
      ch3BuyLink: "Continue Volume 1",
      unlockedStatus: "Volume 1 is unlocked. All published chapters are ready to read.",
      notReady: "Access is not open yet. Please try again later.",
      storage: "This browser cannot save your reading pass for recovery. Allow site storage or try another browser before continuing.",
      fail: "Checkout could not open. Please try again.",
      pending: "Checking access status. Refresh before trying again.",
      lockedBody: "This chapter is part of Volume 1. One-time access opens Chapters 4 onward with no auto-renewal.",
      unavailable: "This chapter could not load right now. Please try again.",
      retry: "Retry loading chapter",
      checking: "Checking chapter access…",
      originalNote: "Original Chinese serial text is presented below.",
      serialLandingLead: "Original Chinese mythic serial fiction. Read Chapters 1–3 free at your own pace.",
      enterVol1: "Volume 1 contents",
    };
  }
  return {
    eyebrow: "昭梧 · 連載",
    lead: "前三章免費試讀，請慢慢讀。",
    startFirst: "開始閱讀第一章",
    continueLabel: (n: number) => `繼續閱讀第 ${n} 章`,
    tocTitle: "章節目錄",
    tocButton: "目錄",
    prevChapter: "上一章",
    nextChapter: "下一章",
    backToVol: "返回卷一目錄",
    freeBadge: "免費",
    paidBadge: "卷一全本",
    unlockedBadge: "已開通",
    buyTitle: "續讀卷一全本",
    buyDesc: "卷一全本 A$9.90，一次開通，不自動續費。可讀第四至六章及後續章節。",
    buyButton: `開通卷一全本 · ${SERIES_PRICE_LABEL}`,
    ch3HookTitle: "前三章試讀至此",
    ch3HookBody: "卷一全本 A$9.90，一次開通，不自動續費。可續讀第四章《以骨為爐》、第五章《瘴林問藥》與第六章《鏡照業火，血破重圍》。",
    ch3BuyLink: "續讀卷一全本",
    unlockedStatus: "卷一已開通，可閱讀全部已上線章節。",
    notReady: "尚未開放開通。請稍後再試。",
    storage: "無法在此瀏覽器保存憑證。請允許網站儲存資料或改用其他瀏覽器後再繼續。",
    fail: "暫時無法前往開通，請稍後重試。",
    pending: "正在確認開通狀態。如等待較久，請先重新整理本頁，避免重複操作。",
    lockedBody: "本章收錄於《九天破妄記》·卷一全本。一次開通即可閱讀，不自動續費。",
    unavailable: "本章暫時無法讀取，請重試。",
    retry: "重試讀取本章",
    checking: "正在確認本章閱讀權限…",
    originalNote: "",
    serialLandingLead: "東方仙俠與因果秩序長篇連載。前三章免費試讀，請慢慢讀。",
    enterVol1: "查看目錄與卷一簡介",
  };
}

function useVol1Entitlement(paidChapterId: PaidChapterId = "vol1/ch04") {
  const [loaded, setLoaded] = useState<{ id: PaidChapterId; result: ChapterResult } | null>(null);
  const chapter = loaded?.id === paidChapterId ? loaded.result : null;
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void loadNovelChapter(paidChapterId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setLoaded({ id: paidChapterId, result });
    }).catch(() => {
      if (!controller.signal.aborted) setLoaded({ id: paidChapterId, result: { state: "unavailable" } });
    });
    return () => controller.abort();
  }, [paidChapterId, attempt]);

  return {
    chapter,
    retry: () => {
      setLoaded(null);
      setAttempt((n) => n + 1);
    },
  };
}

function TemporaryAccessNotice({ locale }: { locale: Locale }) {
  return (
    <p role="status" className="mt-3 text-sm text-cinnabar">
      {locale === "en" ? "Access restored for this tab only. Do not reload; enable website storage or restore from the original purchase page again. Do not purchase again."
        : locale === "zh-Hans" ? "本次权限仅在此页面有效。请勿刷新；允许网站存储或从原购买页面重新恢复，无需重复付款。"
        : "本次權限僅在此頁面有效。請勿重新整理；允許網站儲存或從原購買頁面重新恢復，無須重複付款。"}
    </p>
  );
}

function serialAuthorBadge(locale: Locale) {
  if (locale === "zh-Hans") return "昭梧・S 原创";
  if (locale === "en") return "ZHAOWU · S Original";
  return SERIES_AUTHOR_BADGE;
}

function SerialAttributionAndCopyright({ locale }: { locale: Locale }) {
  const copy = uiCopy(locale);
  return (
    <footer className="serial-copyright-box" data-serial-copyright>
      <p lang={locale === "zh-Hant" ? "zh-Hant" : undefined} className="font-medium text-ink">
        <span className="serial-seal-dot mr-2" aria-hidden="true" />
        {serialAuthorBadge(locale)}
      </p>
      {copy.originalNote ? <p className="mt-1 text-xs">{copy.originalNote}</p> : null}
      <p className="mt-2" data-royal-road-notice>
        English edition on Royal Road by ZhaowuS (official) —{" "}
        <a
          href="https://www.royalroad.com/profile/1155232"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#954433] underline underline-offset-4"
        >
          https://www.royalroad.com/profile/1155232
        </a>
      </p>
      <p className="mt-2" data-novel-vol1-copyright>{serialCopyrightNotice(locale)}</p>
    </footer>
  );
}

function SerialBuyoutCard({
  locale,
  paid,
  canBuy,
  id,
  heading,
  body,
}: {
  locale: Locale;
  paid: boolean;
  canBuy: boolean;
  id?: string;
  heading?: string;
  body?: string;
}) {
  const copy = uiCopy(locale);
  const consent = usePurchaseConsent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const routerPath = useRouterState({ select: (s) => s.location.pathname });
  const currentPublicPath = toPublic(typeof window !== "undefined" ? window.location.pathname : routerPath);
  const restoreHref = `${ZHAOWU_ORIGIN}/novel-handoff/?to=${encodeURIComponent(currentPublicPath)}`;
  const restoreLabel =
    locale === "en"
      ? "Bought on zhao-wu.com? Restore purchase"
      : locale === "zh-Hans"
      ? "在 zhao-wu.com 买过？恢复购买"
      : "在 zhao-wu.com 買過？恢復購買";

  async function buy() {
    if (!canBuy || busy || !consent.require()) return;
    setBusy(true);
    setError("");
    try {
      await startNovelVol1Checkout();
    } catch (cause) {
      setBusy(false);
      const code = cause instanceof Error ? cause.message : "";
      setError(
        code === "CONSENT_REQUIRED"
          ? consentNeededText(locale === "zh-Hans" || locale === "en" ? locale : "zh-Hant")
          : code === "PRICE_NOT_CONFIGURED"
          ? copy.notReady
          : code === "CHECKOUT_STORAGE_UNAVAILABLE"
          ? copy.storage
          : copy.fail,
      );
    }
  }

  return (
    <section id={id} className="serial-paper-card mt-8 p-5 sm:p-6" data-novel-vol1-buy>
      <h2 className="serial-heading-font text-xl font-semibold">{heading ?? copy.buyTitle}</h2>
      <p className="mt-2 text-sm leading-7 text-ink-soft">{body ?? copy.buyDesc}</p>
      <p className="mt-1 text-xs leading-6 text-ink-soft">{locale === "en" ? "First 3 chapters free · Chapters 4 onward in Volume 1 · One payment, no auto-renewal. Bought before? Use Restore purchase below — do not pay again. Refunded orders lose access." : locale === "zh-Hans" ? "前三章免费 · 第四章起收录于卷一 · 一次付款，不自动续费。买过请用下方恢复购买，勿重复付款；退款订单将取消权限。" : "前三章免費 · 第四章起收錄於卷一 · 一次付款，不自動續費。買過請用下方恢復購買，勿重複付款；退款訂單將取消權限。"}</p>
      {paid ? (
        <p role="status" className="mt-3 text-sm font-medium text-[#2c584b]">{copy.unlockedStatus}</p>
      ) : canBuy ? (
        <div className="mt-4">
          <PurchaseConsent
            locale={locale === "zh-Hans" || locale === "en" ? locale : "zh-Hant"}
            checked={consent.checked}
            needed={consent.needed}
            onChange={consent.toggle}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void buy()}
            className="serial-btn-vermilion mt-3 disabled:opacity-50"
            data-novel-vol1-buy-button
          >
            {busy ? "…" : copy.buyButton}
          </button>
          {error ? <p role="alert" className="mt-2 text-sm text-cinnabar">{error}</p> : null}
          <p className="mt-3 text-xs text-ink-soft">
            <a
              href={restoreHref}
              className="inline-flex min-h-11 items-center text-[#2c584b] underline underline-offset-4"
              data-novel-restore-link
            >
              {restoreLabel}
            </a>
          </p>
        </div>
      ) : (
        <>
          <p role="status" className="mt-3 text-sm text-ink-soft">{copy.checking}</p>
          <p className="mt-2 text-xs text-ink-soft">
            <a
              href={restoreHref}
              className="inline-flex min-h-11 items-center text-[#2c584b] underline underline-offset-4"
              data-novel-restore-link
            >
              {restoreLabel}
            </a>
          </p>
        </>
      )}
    </section>
  );
}

function BilingualChapterLabel({
  title,
  titleEn,
  showBilingual,
  sizeClass = "text-base",
}: {
  title: string;
  titleEn: string;
  showBilingual: boolean;
  sizeClass?: string;
}) {
  if (!showBilingual) {
    return (
      <span lang="zh-Hant" className={`serial-heading-font ${sizeClass} font-medium`}>
        {title}
      </span>
    );
  }
  return (
    <span className="min-w-0">
      <span lang="en" className={`block serial-heading-font ${sizeClass} font-medium leading-snug`}>{titleEn}</span>
      <span lang="zh-Hant" className="serial-bilingual-sub">{title}</span>
    </span>
  );
}

function ResumeBanner({ progress, locale }: { progress: SerialReadingProgress | null; locale: Locale }) {
  if (!progress) return null;
  const copy = uiCopy(locale);
  const progressMeta = chapterBySlug(progress.slug);
  return (
    <div className="serial-resume-banner mt-5" data-serial-resume>
      <div className="min-w-0">
        <p className="text-xs tracking-[0.14em] text-[#2c584b]">
          <span className="serial-seal-dot mr-2" aria-hidden="true" />
          {copy.continueLabel(progress.chapter)}
        </p>
        <div className="mt-1">
          <BilingualChapterLabel
            title={progress.title}
            titleEn={progressMeta?.titleEn ?? progress.title}
            showBilingual={locale === "en"}
          />
        </div>
      </div>
      <Link
        to="/serial/vol1/$chapter"
        params={{ chapter: progress.slug }}
        className="serial-btn-primary"
        data-serial-resume-link
      >
        {copy.continueLabel(progress.chapter)}
      </Link>
    </div>
  );
}

export function SerialLandingView() {
  const { locale } = useI18n();
  const copy = uiCopy(locale);
  const [progress, setProgress] = useState<SerialReadingProgress | null>(null);

  useEffect(() => {
    setProgress(readSerialProgress());
  }, []);

  return (
    <main className="serial-reader-shell" data-serial-index>
      <p className="text-xs tracking-[0.24em] text-[#954433]">{copy.eyebrow}</p>
      <div className="serial-paper-card mt-4 p-6 sm:p-8">
        <p lang={locale === "zh-Hant" ? "zh-Hant" : undefined} className="serial-author-badge">
          <span className="serial-author-seal">{serialAuthorBadge(locale)}</span>
        </p>
        {locale === "en" ? (
          <>
            <h1 lang="en" className="serial-heading-font mt-4 text-3xl leading-tight sm:text-4xl">
              <span>{SERIES_SHORT_TITLE_EN}</span>
              <span lang="zh-Hant" className="serial-bilingual-title-zh">{SERIES_SHORT_TITLE_ZH}</span>
            </h1>
          </>
        ) : (
          <>
            <h1 lang="zh-Hant" className="serial-heading-font mt-4 text-3xl leading-tight sm:text-4xl">
              {SERIES_SHORT_TITLE}
            </h1>
            <p lang="zh-Hant" className="mt-1 text-sm text-ink-soft">{SERIES_TITLE}</p>
          </>
        )}
        <p className="mt-4 max-w-2xl text-[16px] leading-8 text-ink-soft">{copy.serialLandingLead}</p>

        <ResumeBanner progress={progress} locale={locale} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/serial/vol1/$chapter" params={{ chapter: "ch01" }} className="serial-btn-primary" data-serial-start-ch01>
            {copy.startFirst}
          </Link>
          <Link to="/serial/vol1" className="serial-btn-secondary">
            {copy.enterVol1}
          </Link>
        </div>
      </div>

      <SerialAttributionAndCopyright locale={locale} />
    </main>
  );
}

export function SerialVol1TocView({ showCopyright = true }: { showCopyright?: boolean } = {}) {
  const { locale } = useI18n();
  const copy = uiCopy(locale);
  const { chapter } = useVol1Entitlement("vol1/ch04");
  const [progress, setProgress] = useState<SerialReadingProgress | null>(null);
  const paid = chapter?.state === "ready";

  useEffect(() => {
    setProgress(readSerialProgress());
  }, []);

  return (
    <main className="serial-reader-shell" data-novel-vol1-page>
      <p className="text-xs tracking-[0.24em] text-[#954433]">{copy.eyebrow}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span lang={locale === "zh-Hant" ? "zh-Hant" : undefined} className="serial-author-seal">{serialAuthorBadge(locale)}</span>
      </div>
      {locale === "en" ? (
        <h1 lang="en" className="serial-heading-font mt-4 text-3xl leading-tight sm:text-4xl">
          <span>{SERIES_TITLE_EN}</span>
          <span lang="zh-Hant" className="serial-bilingual-title-zh">{SERIES_TITLE}</span>
        </h1>
      ) : (
        <h1 lang="zh-Hant" className="serial-heading-font mt-4 text-3xl leading-tight sm:text-4xl">
          {SERIES_TITLE}
        </h1>
      )}
      <p className="mt-3 max-w-2xl text-[16px] leading-8 text-ink-soft">{copy.lead}</p>
      <RoyalRoadFictions locale={locale} />

      {chapter?.state === "ready" && chapter.temporaryAccess ? <TemporaryAccessNotice locale={locale} /> : null}
      <ResumeBanner progress={progress} locale={locale} />

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/serial/vol1/$chapter" params={{ chapter: "ch01" }} className="serial-btn-primary" data-serial-start-ch01>
          {copy.startFirst}
        </Link>
      </div>

      <section className="mt-8" aria-labelledby="serial-vol1-toc-heading" data-serial-toc>
        <h2 id="serial-vol1-toc-heading" className="serial-heading-font text-xl font-semibold">
          {copy.tocTitle}
        </h2>
        <SerialImageFrame slot="toc" />
        <div className="serial-toc-list mt-3">
          {VOL1_CHAPTERS.filter((item) => !item.hidden).map((item) => (
            <Link
              key={item.slug}
              to="/serial/vol1/$chapter"
              params={{ chapter: item.slug }}
              className="serial-toc-item"
              data-current={progress?.slug === item.slug ? "true" : "false"}
              data-serial-toc-item={item.slug}
            >
              <BilingualChapterLabel title={item.title} titleEn={item.titleEn} showBilingual={locale === "en"} />
              <span className={`shrink-0 text-xs tracking-[0.12em] ${item.free || paid ? "text-[#2c584b]" : "text-[#954433]"}`}>
                {item.free ? copy.freeBadge : paid ? copy.unlockedBadge : copy.paidBadge}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <SerialBuyoutCard locale={locale} paid={paid} canBuy={chapter?.state === "locked" || chapter?.state === "unavailable"} id="buy" />
      {showCopyright ? <SerialAttributionAndCopyright locale={locale} /> : null}
    </main>
  );
}

function ChapterNavigationBar({
  current,
  prev,
  next,
  paid,
  locale,
}: {
  current: Vol1ChapterMeta;
  prev: Vol1ChapterMeta | null;
  next: Vol1ChapterMeta | null;
  paid: boolean;
  locale: Locale;
}) {
  const copy = uiCopy(locale);
  return (
    <div className="mt-8 space-y-3" data-serial-chapter-nav>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {prev ? (
          <Link to="/serial/vol1/$chapter" params={{ chapter: prev.slug }} className="serial-btn-secondary">
            ← {copy.prevChapter}
          </Link>
        ) : (
          <Link to="/serial/vol1" className="serial-btn-secondary">
            ← {copy.backToVol}
          </Link>
        )}
        <Link to="/serial/vol1" className="serial-btn-secondary">
          {copy.tocButton}
        </Link>
        {next ? (
          <Link to="/serial/vol1/$chapter" params={{ chapter: next.slug }} className="serial-btn-primary">
            {copy.nextChapter} →
          </Link>
        ) : (
          <Link to="/serial/vol1" className="serial-btn-secondary">
            {copy.backToVol}
          </Link>
        )}
      </div>
      <details className="serial-paper-card p-3" data-serial-chapter-toc>
        <summary className="min-h-11 cursor-pointer list-none px-2 py-2 text-sm font-medium text-[#2c584b]">
          {copy.tocTitle}（{current.number} / {VOL1_CHAPTERS.filter((item) => !item.hidden).length}）
        </summary>
        <div className="serial-toc-list mt-2 border-t border-[rgba(44,88,75,0.16)] pt-3">
          {VOL1_CHAPTERS.filter((item) => !item.hidden).map((item) => (
            <Link
              key={item.slug}
              to="/serial/vol1/$chapter"
              params={{ chapter: item.slug }}
              className="serial-toc-item"
              data-current={item.slug === current.slug ? "true" : "false"}
            >
              <BilingualChapterLabel title={item.title} titleEn={item.titleEn} showBilingual={locale === "en"} sizeClass="text-sm" />
              <span className="text-xs text-ink-soft">
                {item.free ? copy.freeBadge : paid ? copy.unlockedBadge : copy.paidBadge}
              </span>
            </Link>
          ))}
        </div>
      </details>
    </div>
  );
}

export function SerialChapterView({ chapterSlug }: { chapterSlug: string }) {
  const { locale } = useI18n();
  const copy = uiCopy(locale);
  const meta = chapterBySlug(chapterSlug);
  const preview = meta && !meta.hidden ? PAID_CHAPTER_PREVIEWS[meta.slug] : undefined;
  const targetPaidId: PaidChapterId = meta?.paidChapterId ?? "vol1/ch04";
  const { chapter, retry } = useVol1Entitlement(targetPaidId);
  const [readLang, setReadLang] = useState<"zh" | "en" | "bilingual">(locale === "en" ? "en" : "zh");

  useEffect(() => {
    setReadLang(locale === "en" ? "en" : "zh");
  }, [locale, chapterSlug]);

  useEffect(() => {
    if (meta && !meta.hidden) saveSerialProgress(meta.slug);
  }, [meta?.slug]);

  if (!meta || meta.hidden) {
    return (
      <main className="serial-reader-shell" data-novel-vol1-page>
        <h1 lang="zh-Hant" className="serial-heading-font text-2xl">{SERIES_TITLE}</h1>
        <p className="mt-4 text-base text-ink-soft">{copy.backToVol}</p>
        <Link to="/serial/vol1" className="serial-btn-primary mt-4">{copy.backToVol}</Link>
      </main>
    );
  }

  const youtubeId = locale === "en" ? SERIAL_EN_VIDEOS[meta.slug] : undefined;
  const visibleChapters = VOL1_CHAPTERS.filter((item) => !item.hidden);
  const index = visibleChapters.findIndex((item) => item.slug === meta.slug);
  const prev = index > 0 ? visibleChapters[index - 1] : null;
  const next = index >= 0 && index < visibleChapters.length - 1 ? visibleChapters[index + 1] : null;
  const paid = chapter?.state === "ready";
  const canBuy = chapter?.state === "locked" || chapter?.state === "unavailable";
  const freeContent = meta.free ? FREE_CHAPTER_BODIES[meta.slug] : null;
  const freeContentEn = meta.free ? FREE_CHAPTER_BODIES_EN[meta.slug] : null;
  const paidHasEnglish = paid && Boolean(chapter.paragraphsEn?.length);
  const canToggleLang = Boolean((meta.free && freeContentEn) || paidHasEnglish);
  const listenLang: "zh" | "en" = readLang === "en" ? "en" : readLang === "zh" ? "zh" : locale === "en" ? "en" : "zh";
  const showBilingualHeading = locale === "en" || (canToggleLang && (readLang === "en" || readLang === "bilingual"));

  return (
    <main className="serial-reader-shell" data-novel-vol1-page data-serial-chapter={meta.slug}>
      <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-2 text-xs tracking-[0.14em] text-[#2c584b]">
        <Link to="/serial" className="underline underline-offset-4">{copy.eyebrow}</Link>
        <span aria-hidden="true">›</span>
        <Link to="/serial/vol1" lang={locale === "en" ? "en" : "zh-Hant"} className="underline underline-offset-4">
          {locale === "en" ? SERIES_TITLE_EN : SERIES_TITLE}
        </Link>
      </nav>

      <header className="mt-4 border-b border-[rgba(44,88,75,0.2)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span lang={locale === "zh-Hant" ? "zh-Hant" : undefined} className="serial-author-seal">{serialAuthorBadge(locale)}</span>
            <span className={`text-xs tracking-[0.16em] ${meta.free || paid ? "text-[#2c584b]" : "text-[#954433]"}`}>
              {meta.free ? copy.freeBadge : paid ? copy.unlockedBadge : copy.paidBadge}
            </span>
          </div>
          {canToggleLang ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={locale === "en" ? "Reading language" : "正文語言切換"} data-serial-lang-toggle>
              {([
                ["zh", "中文"],
                ["en", "English"],
                ["bilingual", locale === "en" ? "Dual" : locale === "zh-Hans" ? "对照" : "對照"],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={readLang === mode}
                  onClick={() => setReadLang(mode)}
                  className={readLang === mode ? "serial-lang-btn is-active" : "serial-lang-btn"}
                  data-serial-lang-mode={mode}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <h1 lang={showBilingualHeading ? "en" : "zh-Hant"} className="serial-heading-font mt-3 text-2xl leading-snug sm:text-3xl">
          {showBilingualHeading ? (
            <>
              <span>{meta.titleEn}</span>
              <span lang="zh-Hant" className="serial-bilingual-title-zh">{meta.title}</span>
            </>
          ) : (
            meta.title
          )}
        </h1>
        {meta.free || paid || preview ? (
          <SerialListenPlayer lang={listenLang} audioSlug={meta.free ? meta.slug : undefined} resetKey={meta.slug + ":" + readLang + ":" + (paid ? "paid" : "open")} />
        ) : null}
      </header>

      {chapter?.state === "ready" && chapter.temporaryAccess ? <TemporaryAccessNotice locale={locale} /> : null}
      {youtubeId ? (
        <div className="serial-paper-card mt-7 min-w-0 p-3 sm:p-4" data-serial-chapter-video={meta.slug}>
          <SerialEnglishChapterVideo chapter={meta.slug} title={meta.titleEn} youtubeId={youtubeId} />
        </div>
      ) : null}

      <article lang={readLang === "bilingual" ? undefined : readLang === "en" ? "en" : "zh-Hant"} className="mt-7" data-novel-vol1-chapter={meta.number} data-locked={meta.free || paid ? "false" : "true"}>
        {meta.free && freeContent ? (
          readLang === "en" && freeContentEn ? (
            <div lang="en" className="serial-reader-prose" data-serial-prose-lang="en">
              <SerialChapterIllustrations chapter={meta.slug} lines={freeContentEn.lines} language="en">
                {freeContentEn.lines.map((line, i) => <p key={i}>{line}</p>)}
              </SerialChapterIllustrations>
            </div>
          ) : readLang === "bilingual" && freeContentEn ? (
            <div className="serial-reader-prose space-y-5" data-serial-prose-lang="bilingual">
              <SerialChapterIllustrations chapter={meta.slug} lines={freeContent.lines}>
                {freeContent.lines.map((line, i) => (
                  <div key={i} className="serial-bilingual-pair" data-paragraph-index={i}>
                    <p lang="zh-Hant" className="serial-bilingual-zh">{line}</p>
                    {freeContentEn.lines[i] ? (
                      <p lang="en" className="serial-bilingual-en">{freeContentEn.lines[i]}</p>
                    ) : null}
                  </div>
                ))}
              </SerialChapterIllustrations>
            </div>
          ) : (
            <div lang="zh-Hant" className="serial-reader-prose whitespace-pre-wrap" data-serial-prose-lang="zh">
              <SerialChapterIllustrations chapter={meta.slug} lines={freeContent.lines}>
                {freeContent.lines.map((line, i) => <p key={i}>{line}</p>)}
              </SerialChapterIllustrations>
            </div>
          )
        ) : (
          <div className="serial-reader-prose">
            {preview && !paid ? (
              <div lang={locale === "en" ? "en" : "zh-Hant"} data-serial-preview>
                {preview[locale === "en" ? "en" : "zh"].map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            ) : null}
            {chapter ? (
              <NovelChapterBody
                result={chapter}
                retry={retry}
                locked={copy.lockedBody}
                pending={copy.pending}
                unavailable={copy.unavailable}
                retryLabel={copy.retry}
                readLang={readLang}
                chapterSlug={meta.slug}
              />
            ) : (
              <p role="status" className="text-ink-soft">{copy.checking}</p>
            )}
          </div>
        )}
      </article>

      {meta.number === 3 ? (
        <SerialBuyoutCard
          locale={locale}
          paid={paid}
          canBuy={canBuy}
          id="buy"
          heading={copy.ch3HookTitle}
          body={copy.ch3HookBody}
        />
      ) : null}

      {!meta.free && !paid ? (
        <SerialBuyoutCard locale={locale} paid={paid} canBuy={canBuy} id="buy" />
      ) : null}

      <ChapterNavigationBar current={meta} prev={prev} next={next} paid={paid} locale={locale} />
      <SerialAttributionAndCopyright locale={locale} />
    </main>
  );
}
