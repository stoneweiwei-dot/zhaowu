import type { Locale } from "@/lib/i18n";

export type SoulFlowerKey = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L";
export const SOUL_FLOWER_KEYS: SoulFlowerKey[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export type SoulFlowerResult = { name: string; crystal: string; story: string; guidance: string; task: string };

export const SOUL_FLOWER_RESULTS: Record<Locale, Record<SoulFlowerKey, SoulFlowerResult>> = {
  "zh-Hant": {
    A: { name: "白山茶", crystal: "月光石", story: "1913 年香奈兒把白山茶別在腰間，成了她的印記。翻菜單你先替朋友找她愛吃的，輪到你差點又說我都可以。其實你想坐窗邊點草莓鬆餅，今天說出來吧。", guidance: "練習小任性，未來七天說三次我想要。", task: "替自己點一份不用分享的甜點。" },
    B: { name: "勿忘草", crystal: "海藍寶", story: "十五世紀新人畫像裡的勿忘草，送給心上人盼別忘了對方。路過常去的飲料店，差點多點一杯半糖少冰，想念藏在說慣的話裡。", guidance: "讓想念有個去處，翻舊照片聽當時的歌。", task: "隨機播放一首三年前喜歡的歌。" },
    C: { name: "鬱金香", crystal: "黃水晶", story: "鄂圖曼陶匠把鬱金香畫上陶盤，花季過了餐桌還留著春天。你買的杯子留到特別日子才用，明早就用它盛熱咖啡。", guidance: "把平凡日子過得有點奢侈，穿捨不得穿的衣服去買早餐。", task: "在毫無紀念意義的日子買花送自己。" },
    D: { name: "鳶尾花", crystal: "紫水晶", story: "彩虹女神伊莉絲足尖觸地處開出鳶尾。你存了三次同一間陶藝教室課表，那是你寫給自己的三封短信。", guidance: "留十分鐘讀一讀，哪堂課光想就有點期待。", task: "今天報名一件一直想學的小事。" },
    E: { name: "向日葵", crystal: "太陽石", story: "梵谷畫向日葵畫到花瓣掉光還在畫。你笑起來別人跟著亮，累的時候別硬撐著發光。", guidance: "曬十分鐘太陽，什麼都不想。", task: "約朋友吃一頓不談工作的飯。" },
    F: { name: "櫻花", crystal: "粉晶", story: "櫻花七天全開全落，美在不拖。你做事乾脆，感情也別拖著不說。", guidance: "想說的話這週說完。", task: "拍一張今天的天空存起來。" },
    G: { name: "蓮花", crystal: "白水晶", story: "蓮花出淤泥，根還在泥裡。你清醒但不冷漠，難得。", guidance: "靜坐五分鐘，數呼吸。", task: "整理一個亂了很久的抽屜。" },
    H: { name: "玫瑰", crystal: "石榴石", story: "玫瑰刺和香一起長。你愛得直接，保護自己也直接。", guidance: "想要就說，不要就拒。", task: "買一朵紅玫瑰插桌上。" },
    I: { name: "雛菊", crystal: "橄欖石", story: "雛菊開在路邊，誰路過都看得見。你簡單，但不廉價。", guidance: "今天只做一件小事並做完。", task: "走一條沒走過的路回家。" },
    J: { name: "蘭花", crystal: "青金石", story: "蘭花一年開一次，開就開很久。你慢熱，但長情。", guidance: "給自己耐心，別催花期。", task: "寫一封信給三年後的自己。" },
    K: { name: "茉莉", crystal: "珍珠", story: "茉莉夜裡最香，白天看不出。你安靜，懂你的人才聞得到。", guidance: "晚上留一小時給自己。", task: "泡一杯茉莉茶慢慢喝。" },
    L: { name: "梅花", crystal: "黑曜石", story: "梅花雪裡開，冷的時候最精神。你越難越穩。", guidance: "難事拆小，一天攻一點。", task: "早起看一次日出。" },
  },
  "zh-Hans": {
    A: { name: "白山茶", crystal: "月光石", story: "1913 年香奈儿把白山茶别在腰间，成了她的印记。翻菜单你先替朋友找她爱吃的，轮到你差点又说我都可以。其实你想坐窗边点草莓松饼，今天说出来吧。", guidance: "练习小任性，未来七天说三次我想要。", task: "替自己点一份不用分享的甜点。" },
    B: { name: "勿忘草", crystal: "海蓝宝", story: "十五世纪新人画像里的勿忘草，送给心上人盼别忘了对方。路过常去的饮料店，差点多点一杯半糖少冰，想念藏在说惯的话里。", guidance: "让想念有个去处，翻旧照片听当时的歌。", task: "随机播放一首三年前喜欢的歌。" },
    C: { name: "郁金香", crystal: "黄水晶", story: "鄂图曼陶匠把郁金香画上陶盘，花季过了餐桌还留着春天。你买的杯子留到特别日子才用，明早就用它盛热咖啡。", guidance: "把平凡日子过得有点奢侈，穿舍不得穿的衣服去买早餐。", task: "在毫无纪念意义的日子买花送自己。" },
    D: { name: "鸢尾花", crystal: "紫水晶", story: "彩虹女神伊莉丝足尖触地处开出鸢尾。你存了三次同一间陶艺教室课表，那是你写给自己的三封短信。", guidance: "留十分钟读一读，哪堂课光想就有点期待。", task: "今天报名一件一直想学的小事。" },
    E: { name: "向日葵", crystal: "太阳石", story: "梵高画向日葵画到花瓣掉光还在画。你笑起来别人跟着亮，累的时候别硬撑着发光。", guidance: "晒十分钟太阳，什么都不想。", task: "约朋友吃一顿不谈工作的饭。" },
    F: { name: "樱花", crystal: "粉晶", story: "樱花七天全开全落，美在不拖。你做事干脆，感情也别拖着不说。", guidance: "想说的话这周说完。", task: "拍一张今天的天空存起来。" },
    G: { name: "莲花", crystal: "白水晶", story: "莲花出淤泥，根还在泥里。你清醒但不冷漠，难得。", guidance: "静坐五分钟，数呼吸。", task: "整理一个乱了很久的抽屉。" },
    H: { name: "玫瑰", crystal: "石榴石", story: "玫瑰刺和香一起长。你爱得直接，保护自己也直接。", guidance: "想要就说，不要就拒。", task: "买一朵红玫瑰插桌上。" },
    I: { name: "雏菊", crystal: "橄榄石", story: "雏菊开在路边，谁路过都看得见。你简单，但不廉价。", guidance: "今天只做一件小事并做完。", task: "走一条没走过的路回家。" },
    J: { name: "兰花", crystal: "青金石", story: "兰花一年开一次，开就开很久。你慢热，但长情。", guidance: "给自己耐心，别催花期。", task: "写一封信给三年后的自己。" },
    K: { name: "茉莉", crystal: "珍珠", story: "茉莉夜里最香，白天看不出。你安静，懂你的人才闻得到。", guidance: "晚上留一小时给自己。", task: "泡一杯茉莉茶慢慢喝。" },
    L: { name: "梅花", crystal: "黑曜石", story: "梅花雪里开，冷的时候最精神。你越难越稳。", guidance: "难事拆小，一天攻一点。", task: "早起看一次日出。" },
  },
  en: {
    A: { name: "White Camellia", crystal: "Moonstone", story: "In 1913 Chanel pinned a white camellia at her waist and made it her signature. You scan the menu for what your friend loves, then nearly say “anything is fine” for yourself. You actually want the window seat and strawberry pancakes — say so today.", guidance: "Practise small wilfulness: say “I want” three times in the next seven days.", task: "Order a dessert just for yourself, no sharing." },
    B: { name: "Forget-Me-Not", crystal: "Aquamarine", story: "Fifteenth-century newlywed portraits held forget-me-nots, a plea not to be forgotten. Passing your usual drink shop you nearly order one extra, half-sugar, less ice — longing hides in familiar words.", guidance: "Give longing somewhere to go: old photos, the songs from then.", task: "Shuffle-play a song you loved three years ago." },
    C: { name: "Tulip", crystal: "Citrine", story: "Ottoman potters painted tulips on plates so spring stayed on the table after the season. The cup you saved for a special day — use it for tomorrow morning's coffee.", guidance: "Make an ordinary day a little luxurious; wear the good clothes to buy breakfast.", task: "Buy yourself flowers on a day with no occasion at all." },
    D: { name: "Iris", crystal: "Amethyst", story: "Irises bloom where Iris, goddess of the rainbow, touched the earth. You saved the same pottery class timetable three times — three short letters to yourself.", guidance: "Take ten minutes to read it; notice which class already excites you.", task: "Sign up today for one small thing you have always wanted to learn." },
    E: { name: "Sunflower", crystal: "Sunstone", story: "Van Gogh painted sunflowers until the petals fell and kept painting. Your smile lights other people up; when you are tired, do not force the glow.", guidance: "Ten minutes of sun, thinking of nothing.", task: "Share a meal with a friend, no work talk." },
    F: { name: "Cherry Blossom", crystal: "Rose Quartz", story: "Cherry blossoms open and fall within seven days — beautiful because they do not drag. You act decisively; do not drag your feelings either.", guidance: "Say what you need to say this week.", task: "Photograph today's sky and keep it." },
    G: { name: "Lotus", crystal: "Clear Quartz", story: "The lotus rises from mud with its roots still in it. You are clear-eyed without being cold — rare.", guidance: "Sit quietly five minutes, count your breaths.", task: "Tidy one long-messy drawer." },
    H: { name: "Rose", crystal: "Garnet", story: "Thorn and scent grow together on a rose. You love directly, and protect yourself directly too.", guidance: "Say yes when you want, no when you don't.", task: "Put one red rose on your desk." },
    I: { name: "Daisy", crystal: "Peridot", story: "Daisies bloom by the roadside where everyone passing can see them. You are simple, never cheap.", guidance: "Do one small thing today, and finish it.", task: "Walk home by a road you have never taken." },
    J: { name: "Orchid", crystal: "Lapis Lazuli", story: "An orchid blooms once a year, then blooms for a long time. You warm slowly and love long.", guidance: "Be patient with yourself; do not rush your season.", task: "Write a letter to yourself three years from now." },
    K: { name: "Jasmine", crystal: "Pearl", story: "Jasmine is most fragrant at night and unremarkable by day. You are quiet; only those who know you can sense it.", guidance: "Keep one evening hour for yourself.", task: "Brew jasmine tea and drink it slowly." },
    L: { name: "Plum Blossom", crystal: "Obsidian", story: "Plum blossoms open in snow, most alive in the cold. The harder it gets, the steadier you are.", guidance: "Break hard things small; take one piece a day.", task: "Get up early and watch one sunrise." },
  },
};
