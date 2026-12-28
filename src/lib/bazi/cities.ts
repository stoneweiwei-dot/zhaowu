import type { CityHit } from "./types";

const POPULAR_CITIES: CityHit[] = [
  { name: "臺北", country: "臺灣", display: "臺北，臺灣", latitude: 25.033, longitude: 121.5654, timezone: "Asia/Taipei" },
  { name: "新北", country: "臺灣", display: "新北，臺灣", latitude: 25.0169, longitude: 121.4628, timezone: "Asia/Taipei" },
  { name: "臺中", country: "臺灣", display: "臺中，臺灣", latitude: 24.1477, longitude: 120.6736, timezone: "Asia/Taipei" },
  { name: "臺南", country: "臺灣", display: "臺南，臺灣", latitude: 22.9997, longitude: 120.227, timezone: "Asia/Taipei" },
  { name: "高雄", country: "臺灣", display: "高雄，臺灣", latitude: 22.6273, longitude: 120.3014, timezone: "Asia/Taipei" },
  { name: "香港", country: "中國", display: "香港", latitude: 22.3193, longitude: 114.1694, timezone: "Asia/Hong_Kong" },
  { name: "澳門", country: "中國", display: "澳門", latitude: 22.1987, longitude: 113.5439, timezone: "Asia/Macau" },
  { name: "上海", country: "中國", display: "上海，中國", latitude: 31.2304, longitude: 121.4737, timezone: "Asia/Shanghai" },
  { name: "北京", country: "中國", display: "北京，中國", latitude: 39.9042, longitude: 116.4074, timezone: "Asia/Shanghai" },
  { name: "廣州", country: "中國", display: "廣州，中國", latitude: 23.1291, longitude: 113.2644, timezone: "Asia/Shanghai" },
  { name: "深圳", country: "中國", display: "深圳，中國", latitude: 22.5431, longitude: 114.0579, timezone: "Asia/Shanghai" },
  { name: "杭州", country: "中國", display: "杭州，中國", latitude: 30.2741, longitude: 120.1551, timezone: "Asia/Shanghai" },
  { name: "成都", country: "中國", display: "成都，中國", latitude: 30.5728, longitude: 104.0668, timezone: "Asia/Shanghai" },
  { name: "新加坡", country: "新加坡", display: "新加坡", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore" },
  { name: "吉隆坡", country: "馬來西亞", display: "吉隆坡，馬來西亞", latitude: 3.139, longitude: 101.6869, timezone: "Asia/Kuala_Lumpur" },
  { name: "東京", country: "日本", display: "東京，日本", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" },
  { name: "首爾", country: "韓國", display: "首爾，韓國", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" },
  { name: "雪梨", country: "澳洲", display: "雪梨，澳洲", latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney" },
  { name: "墨爾本", country: "澳洲", display: "墨爾本，澳洲", latitude: -37.8136, longitude: 144.9631, timezone: "Australia/Melbourne" },
  { name: "倫敦", country: "英國", display: "倫敦，英國", latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London" },
  { name: "紐約", country: "美國", display: "紐約，美國", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
  { name: "洛杉磯", country: "美國", display: "洛杉磯，美國", latitude: 34.0522, longitude: -118.2437, timezone: "America/Los_Angeles" },
  { name: "溫哥華", country: "加拿大", display: "溫哥華，加拿大", latitude: 49.2827, longitude: -123.1207, timezone: "America/Vancouver" },
];


/**
 * Expanded offline birthplace library (owner 2026-12-27: the dropdown had too
 * few cities). China provincial capitals and major cities, Taiwan counties,
 * Hong Kong / Macau (in POPULAR_CITIES above), overseas-Chinese cities and
 * world capitals / major cities. Every row carries coordinates and an IANA
 * timezone for true-solar-time correction, so search works fully offline.
 * Row format: "繁體|簡體|English|國家繁|國家簡|Country|lat|lon|timezone".
 */
const WORLD_CITY_ROWS = `天津|天津|Tianjin|中國|中国|China|39.0842|117.2009|Asia/Shanghai
重慶|重庆|Chongqing|中國|中国|China|29.5628|106.5528|Asia/Shanghai
石家莊|石家庄|Shijiazhuang|中國|中国|China|38.0428|114.5149|Asia/Shanghai
太原|太原|Taiyuan|中國|中国|China|37.8706|112.5489|Asia/Shanghai
呼和浩特|呼和浩特|Hohhot|中國|中国|China|40.8422|111.7492|Asia/Shanghai
瀋陽|沈阳|Shenyang|中國|中国|China|41.8057|123.4315|Asia/Shanghai
長春|长春|Changchun|中國|中国|China|43.8171|125.3235|Asia/Shanghai
哈爾濱|哈尔滨|Harbin|中國|中国|China|45.8038|126.5350|Asia/Shanghai
南京|南京|Nanjing|中國|中国|China|32.0603|118.7969|Asia/Shanghai
合肥|合肥|Hefei|中國|中国|China|31.8206|117.2272|Asia/Shanghai
福州|福州|Fuzhou|中國|中国|China|26.0745|119.2965|Asia/Shanghai
南昌|南昌|Nanchang|中國|中国|China|28.6820|115.8579|Asia/Shanghai
濟南|济南|Jinan|中國|中国|China|36.6512|117.1201|Asia/Shanghai
鄭州|郑州|Zhengzhou|中國|中国|China|34.7466|113.6254|Asia/Shanghai
武漢|武汉|Wuhan|中國|中国|China|30.5928|114.3055|Asia/Shanghai
長沙|长沙|Changsha|中國|中国|China|28.2282|112.9388|Asia/Shanghai
南寧|南宁|Nanning|中國|中国|China|22.8170|108.3665|Asia/Shanghai
海口|海口|Haikou|中國|中国|China|20.0440|110.3468|Asia/Shanghai
貴陽|贵阳|Guiyang|中國|中国|China|26.6470|106.6302|Asia/Shanghai
昆明|昆明|Kunming|中國|中国|China|25.0389|102.7183|Asia/Shanghai
西安|西安|Xian|中國|中国|China|34.3416|108.9398|Asia/Shanghai
蘭州|兰州|Lanzhou|中國|中国|China|36.0611|103.8343|Asia/Shanghai
西寧|西宁|Xining|中國|中国|China|36.6171|101.7782|Asia/Shanghai
銀川|银川|Yinchuan|中國|中国|China|38.4872|106.2309|Asia/Shanghai
烏魯木齊|乌鲁木齐|Urumqi|中國|中国|China|43.8256|87.6168|Asia/Shanghai
拉薩|拉萨|Lhasa|中國|中国|China|29.6500|91.1000|Asia/Shanghai
蘇州|苏州|Suzhou|中國|中国|China|31.2989|120.5853|Asia/Shanghai
無錫|无锡|Wuxi|中國|中国|China|31.5699|120.3017|Asia/Shanghai
寧波|宁波|Ningbo|中國|中国|China|29.8683|121.5440|Asia/Shanghai
溫州|温州|Wenzhou|中國|中国|China|27.9943|120.6994|Asia/Shanghai
廈門|厦门|Xiamen|中國|中国|China|24.4798|118.0894|Asia/Shanghai
泉州|泉州|Quanzhou|中國|中国|China|24.9110|118.5866|Asia/Shanghai
三明|三明|Sanming|中國|中国|China|26.2647|117.6393|Asia/Shanghai
青島|青岛|Qingdao|中國|中国|China|36.0671|120.3826|Asia/Shanghai
大連|大连|Dalian|中國|中国|China|38.9140|121.6147|Asia/Shanghai
佛山|佛山|Foshan|中國|中国|China|23.0215|113.1214|Asia/Shanghai
東莞|东莞|Dongguan|中國|中国|China|23.0205|113.7518|Asia/Shanghai
珠海|珠海|Zhuhai|中國|中国|China|22.2707|113.5767|Asia/Shanghai
中山|中山|Zhongshan|中國|中国|China|22.5186|113.3929|Asia/Shanghai
惠州|惠州|Huizhou|中國|中国|China|23.1116|114.4156|Asia/Shanghai
汕頭|汕头|Shantou|中國|中国|China|23.3540|116.6819|Asia/Shanghai
洛陽|洛阳|Luoyang|中國|中国|China|34.6180|112.4540|Asia/Shanghai
唐山|唐山|Tangshan|中國|中国|China|39.6300|118.1800|Asia/Shanghai
保定|保定|Baoding|中國|中国|China|38.8740|115.4620|Asia/Shanghai
徐州|徐州|Xuzhou|中國|中国|China|34.2650|117.1860|Asia/Shanghai
煙台|烟台|Yantai|中國|中国|China|37.4638|121.4479|Asia/Shanghai
柳州|柳州|Liuzhou|中國|中国|China|24.3250|109.4160|Asia/Shanghai
桂林|桂林|Guilin|中國|中国|China|25.2742|110.2900|Asia/Shanghai
三亞|三亚|Sanya|中國|中国|China|18.2528|109.5119|Asia/Shanghai
綿陽|绵阳|Mianyang|中國|中国|China|31.4675|104.7424|Asia/Shanghai
大理|大理|Dali|中國|中国|China|25.6065|100.2676|Asia/Shanghai
麗江|丽江|Lijiang|中國|中国|China|26.8721|100.2330|Asia/Shanghai
咸陽|咸阳|Xianyang|中國|中国|China|34.3316|108.7077|Asia/Shanghai
襄陽|襄阳|Xiangyang|中國|中国|China|32.0436|112.1444|Asia/Shanghai
宜昌|宜昌|Yichang|中國|中国|China|30.6919|111.2865|Asia/Shanghai
株洲|株洲|Zhuzhou|中國|中国|China|27.8304|113.1333|Asia/Shanghai
湘潭|湘潭|Xiangtan|中國|中国|China|27.8297|112.9440|Asia/Shanghai
贛州|赣州|Ganzhou|中國|中国|China|25.8310|114.9350|Asia/Shanghai
汕尾|汕尾|Shanwei|中國|中国|China|22.7853|115.3645|Asia/Shanghai
江門|江门|Jiangmen|中國|中国|China|22.5839|113.0825|Asia/Shanghai
湛江|湛江|Zhanjiang|中國|中国|China|21.2707|110.3594|Asia/Shanghai
茂名|茂名|Maoming|中國|中国|China|21.6628|110.9252|Asia/Shanghai
肇慶|肇庆|Zhaoqing|中國|中国|China|23.0515|112.4663|Asia/Shanghai
清遠|清远|Qingyuan|中國|中国|China|23.6817|113.0565|Asia/Shanghai
揭陽|揭阳|Jieyang|中國|中国|China|23.5499|116.3725|Asia/Shanghai
潮州|潮州|Chaozhou|中國|中国|China|23.6601|116.6212|Asia/Shanghai
桃園|桃园|Taoyuan|臺灣|台湾|Taiwan|24.9936|121.3010|Asia/Taipei
新竹|新竹|Hsinchu|臺灣|台湾|Taiwan|24.8138|120.9675|Asia/Taipei
苗栗|苗栗|Miaoli|臺灣|台湾|Taiwan|24.5601|120.8224|Asia/Taipei
彰化|彰化|Changhua|臺灣|台湾|Taiwan|24.0517|120.5161|Asia/Taipei
南投|南投|Nantou|臺灣|台湾|Taiwan|23.9098|120.6840|Asia/Taipei
雲林|云林|Yunlin|臺灣|台湾|Taiwan|23.7092|120.4313|Asia/Taipei
嘉義|嘉义|Chiayi|臺灣|台湾|Taiwan|23.4800|120.4491|Asia/Taipei
屏東|屏东|Pingtung|臺灣|台湾|Taiwan|22.6761|120.4875|Asia/Taipei
宜蘭|宜兰|Yilan|臺灣|台湾|Taiwan|24.7570|121.7530|Asia/Taipei
花蓮|花莲|Hualien|臺灣|台湾|Taiwan|23.9872|121.6015|Asia/Taipei
臺東|台东|Taitung|臺灣|台湾|Taiwan|22.7583|121.1444|Asia/Taipei
基隆|基隆|Keelung|臺灣|台湾|Taiwan|25.1276|121.7392|Asia/Taipei
澎湖|澎湖|Penghu|臺灣|台湾|Taiwan|23.5711|119.5791|Asia/Taipei
金門|金门|Kinmen|臺灣|台湾|Taiwan|24.4328|118.3218|Asia/Taipei
馬祖|马祖|Matsu|臺灣|台湾|Taiwan|26.1561|119.9525|Asia/Taipei
布里斯本|布里斯班|Brisbane|澳洲|澳大利亚|Australia|-27.4698|153.0251|Australia/Brisbane
珀斯|珀斯|Perth|澳洲|澳大利亚|Australia|-31.9505|115.8605|Australia/Perth
阿德萊德|阿德莱德|Adelaide|澳洲|澳大利亚|Australia|-34.9285|138.6007|Australia/Adelaide
坎培拉|堪培拉|Canberra|澳洲|澳大利亚|Australia|-35.2809|149.1300|Australia/Sydney
黃金海岸|黄金海岸|Gold Coast|澳洲|澳大利亚|Australia|-28.0167|153.4000|Australia/Brisbane
霍巴特|霍巴特|Hobart|澳洲|澳大利亚|Australia|-42.8821|147.3272|Australia/Hobart
達爾文|达尔文|Darwin|澳洲|澳大利亚|Australia|-12.4634|130.8456|Australia/Darwin
紐卡斯爾|纽卡斯尔|Newcastle|澳洲|澳大利亚|Australia|-32.9283|151.7817|Australia/Sydney
臥龍崗|卧龙岗|Wollongong|澳洲|澳大利亚|Australia|-34.4278|150.8931|Australia/Sydney
奧克拉|奥克兰|Auckland|紐西蘭|新西兰|New Zealand|-36.8485|174.7633|Pacific/Auckland
威靈頓|惠灵顿|Wellington|紐西蘭|新西兰|New Zealand|-41.2866|174.7756|Pacific/Auckland
基督城|基督城|Christchurch|紐西蘭|新西兰|New Zealand|-43.5321|172.6362|Pacific/Auckland
漢密爾頓|汉密尔顿|Hamilton|紐西蘭|新西兰|New Zealand|-37.7870|175.2793|Pacific/Auckland
多倫多|多伦多|Toronto|加拿大|加拿大|Canada|43.6532|-79.3832|America/Toronto
蒙特利爾|蒙特利尔|Montreal|加拿大|加拿大|Canada|45.5017|-73.5673|America/Toronto
卡加利|卡尔加里|Calgary|加拿大|加拿大|Canada|51.0447|-114.0719|America/Edmonton
渥太華|渥太华|Ottawa|加拿大|加拿大|Canada|45.4215|-75.6972|America/Toronto
愛民頓|埃德蒙顿|Edmonton|加拿大|加拿大|Canada|53.5461|-113.4938|America/Edmonton
溫尼伯|温尼伯|Winnipeg|加拿大|加拿大|Canada|49.8951|-97.1384|America/Winnipeg
魁北克市|魁北克市|Quebec City|加拿大|加拿大|Canada|46.8139|-71.2080|America/Toronto
哈利法克斯|哈利法克斯|Halifax|加拿大|加拿大|Canada|44.6488|-63.5752|America/Halifax
舊金山|旧金山|San Francisco|美國|美国|United States|37.7749|-122.4194|America/Los_Angeles
聖荷西|圣何塞|San Jose|美國|美国|United States|37.3382|-121.8863|America/Los_Angeles
西雅圖|西雅图|Seattle|美國|美国|United States|47.6062|-122.3321|America/Los_Angeles
芝加哥|芝加哥|Chicago|美國|美国|United States|41.8781|-87.6298|America/Chicago
休斯頓|休斯顿|Houston|美國|美国|United States|29.7604|-95.3698|America/Chicago
達拉斯|达拉斯|Dallas|美國|美国|United States|32.7767|-96.7970|America/Chicago
波士頓|波士顿|Boston|美國|美国|United States|42.3601|-71.0589|America/New_York
華盛頓|华盛顿|Washington, D.C.|美國|美国|United States|38.9072|-77.0369|America/New_York
邁阿密|迈阿密|Miami|美國|美国|United States|25.7617|-80.1918|America/New_York
拉斯維加斯|拉斯维加斯|Las Vegas|美國|美国|United States|36.1699|-115.1398|America/Los_Angeles
聖地牙哥|圣迭戈|San Diego|美國|美国|United States|32.7157|-117.1611|America/Los_Angeles
鳳凰城|菲尼克斯|Phoenix|美國|美国|United States|33.4484|-112.0740|America/Phoenix
丹佛|丹佛|Denver|美國|美国|United States|39.7392|-104.9903|America/Denver
亞特蘭大|亚特兰大|Atlanta|美國|美国|United States|33.7490|-84.3880|America/New_York
費城|费城|Philadelphia|美國|美国|United States|39.9526|-75.1652|America/New_York
底特律|底特律|Detroit|美國|美国|United States|42.3314|-83.0458|America/Detroit
明尼阿波利斯|明尼阿波利斯|Minneapolis|美國|美国|United States|44.9778|-93.2650|America/Chicago
波特蘭|波特兰|Portland|美國|美国|United States|45.5152|-122.6784|America/Los_Angeles
檀香山|檀香山|Honolulu|美國|美国|United States|21.3069|-157.8583|Pacific/Honolulu
安克拉治|安克雷奇|Anchorage|美國|美国|United States|61.2181|-149.9003|America/Anchorage
鹽湖城|盐湖城|Salt Lake City|美國|美国|United States|40.7608|-111.8910|America/Denver
奧斯汀|奥斯汀|Austin|美國|美国|United States|30.2672|-97.7431|America/Chicago
納什維爾|纳什维尔|Nashville|美國|美国|United States|36.1627|-86.7816|America/Chicago
新奧爾良|新奥尔良|New Orleans|美國|美国|United States|29.9511|-90.0715|America/Chicago
奧蘭多|奥兰多|Orlando|美國|美国|United States|28.5383|-81.3792|America/New_York
坦帕|坦帕|Tampa|美國|美国|United States|27.9506|-82.4572|America/New_York
夏洛特|夏洛特|Charlotte|美國|美国|United States|35.2271|-80.8431|America/New_York
匹茲堡|匹兹堡|Pittsburgh|美國|美国|United States|40.4406|-79.9959|America/New_York
克利夫蘭|克利夫兰|Cleveland|美國|美国|United States|41.4993|-81.6944|America/New_York
聖路易斯|圣路易斯|St. Louis|美國|美国|United States|38.6270|-90.1994|America/Chicago
堪薩斯城|堪萨斯城|Kansas City|美國|美国|United States|39.0997|-94.5786|America/Chicago
哥倫布|哥伦布|Columbus|美國|美国|United States|39.9612|-82.9988|America/New_York
印第安納波利斯|印第安纳波利斯|Indianapolis|美國|美国|United States|39.7684|-86.1581|America/New_York
密爾沃基|密尔沃基|Milwaukee|美國|美国|United States|43.0389|-87.9065|America/Chicago
阿爾伯克基|阿尔伯克基|Albuquerque|美國|美国|United States|35.0844|-106.6504|America/Denver
圖森|图森|Tucson|美國|美国|United States|32.2226|-110.9747|America/Phoenix
薩克拉門托|萨克拉门托|Sacramento|美國|美国|United States|38.5816|-121.4944|America/Los_Angeles
弗雷斯諾|弗雷斯诺|Fresno|美國|美国|United States|36.7468|-119.7726|America/Los_Angeles
長灘|长滩|Long Beach|美國|美国|United States|33.7701|-118.1937|America/Los_Angeles
奧克蘭|奥克兰|Oakland|美國|美国|United States|37.8044|-122.2712|America/Los_Angeles
貝克斯菲爾德|贝克斯菲尔德|Bakersfield|美國|美国|United States|35.3733|-119.0187|America/Los_Angeles
河濱市|河滨市|Riverside|美國|美国|United States|33.9533|-117.3962|America/Los_Angeles
曼徹斯特|曼彻斯特|Manchester|英國|英国|United Kingdom|53.4808|-2.2426|Europe/London
伯明翰|伯明翰|Birmingham|英國|英国|United Kingdom|52.4862|-1.8904|Europe/London
愛丁堡|爱丁堡|Edinburgh|英國|英国|United Kingdom|55.9533|-3.3183|Europe/London
格拉斯哥|格拉斯哥|Glasgow|英國|英国|United Kingdom|55.8642|-4.2518|Europe/London
利物浦|利物浦|Liverpool|英國|英国|United Kingdom|53.4084|-2.9916|Europe/London
利茲|利兹|Leeds|英國|英国|United Kingdom|53.8008|-1.5491|Europe/London
布里斯托|布里斯托尔|Bristol|英國|英国|United Kingdom|51.4545|-2.5879|Europe/London
劍橋|剑桥|Cambridge|英國|英国|United Kingdom|52.2053|0.1218|Europe/London
牛津|牛津|Oxford|英國|英国|United Kingdom|51.7520|-1.2577|Europe/London
都柏林|都柏林|Dublin|愛爾蘭|爱尔兰|Ireland|53.3498|-6.2603|Europe/Dublin
貝爾法斯特|贝尔法斯特|Belfast|英國|英国|United Kingdom|54.5973|-5.9301|Europe/London
卡迪夫|加的夫|Cardiff|英國|英国|United Kingdom|51.4816|-3.1791|Europe/London
巴黎|巴黎|Paris|法國|法国|France|48.8566|2.3522|Europe/Paris
里昂|里昂|Lyon|法國|法国|France|45.7640|4.8357|Europe/Paris
馬賽|马赛|Marseille|法國|法国|France|43.2965|5.3698|Europe/Paris
柏林|柏林|Berlin|德國|德国|Germany|52.5200|13.4050|Europe/Berlin
慕尼黑|慕尼黑|Munich|德國|德国|Germany|48.1351|11.5820|Europe/Berlin
漢堡|汉堡|Hamburg|德國|德国|Germany|53.5511|9.9937|Europe/Berlin
法蘭克福|法兰克福|Frankfurt|德國|德国|Germany|50.1109|8.6821|Europe/Berlin
科隆|科隆|Cologne|德國|德国|Germany|50.9375|6.9603|Europe/Berlin
斯圖加特|斯图加特|Stuttgart|德國|德国|Germany|48.7758|9.1829|Europe/Berlin
杜塞爾多夫|杜塞尔多夫|Dusseldorf|德國|德国|Germany|51.2277|6.7735|Europe/Berlin
阿姆斯特丹|阿姆斯特丹|Amsterdam|荷蘭|荷兰|Netherlands|52.3676|4.9041|Europe/Amsterdam
鹿特丹|鹿特丹|Rotterdam|荷蘭|荷兰|Netherlands|51.9244|4.4777|Europe/Amsterdam
海牙|海牙|The Hague|荷蘭|荷兰|Netherlands|52.0705|4.3007|Europe/Amsterdam
布魯塞爾|布鲁塞尔|Brussels|比利時|比利时|Belgium|50.8503|4.3517|Europe/Brussels
蘇黎世|苏黎世|Zurich|瑞士|瑞士|Switzerland|47.3769|8.5417|Europe/Zurich
日內瓦|日内瓦|Geneva|瑞士|瑞士|Switzerland|46.2044|6.1432|Europe/Zurich
維也納|维也纳|Vienna|奧地利|奥地利|Austria|48.2082|16.3738|Europe/Vienna
布拉格|布拉格|Prague|捷克|捷克|Czech Republic|50.0755|14.4378|Europe/Prague
華沙|华沙|Warsaw|波蘭|波兰|Poland|52.2297|21.0122|Europe/Warsaw
克拉科夫|克拉科夫|Krakow|波蘭|波兰|Poland|50.0647|19.9450|Europe/Warsaw
布達佩斯|布达佩斯|Budapest|匈牙利|匈牙利|Hungary|47.4979|19.0402|Europe/Budapest
馬德里|马德里|Madrid|西班牙|西班牙|Spain|40.4168|-3.7038|Europe/Madrid
巴塞隆納|巴塞罗那|Barcelona|西班牙|西班牙|Spain|41.3851|2.1734|Europe/Madrid
瓦倫西亞|瓦伦西亚|Valencia|西班牙|西班牙|Spain|39.4699|-0.3763|Europe/Madrid
羅馬|罗马|Rome|義大利|意大利|Italy|41.9028|12.4964|Europe/Rome
米蘭|米兰|Milan|義大利|意大利|Italy|45.4642|9.1900|Europe/Rome
威尼斯|威尼斯|Venice|義大利|意大利|Italy|45.4408|12.3155|Europe/Rome
佛羅倫斯|佛罗伦萨|Florence|義大利|意大利|Italy|43.7696|11.2558|Europe/Rome
拿坡里|那不勒斯|Naples|義大利|意大利|Italy|40.8518|14.2681|Europe/Rome
里斯本|里斯本|Lisbon|葡萄牙|葡萄牙|Portugal|38.7223|-9.1393|Europe/Lisbon
波爾圖|波尔图|Porto|葡萄牙|葡萄牙|Portugal|41.1579|-8.6291|Europe/Lisbon
雅典|雅典|Athens|希臘|希腊|Greece|37.9838|23.7275|Europe/Athens
斯德哥爾摩|斯德哥尔摩|Stockholm|瑞典|瑞典|Sweden|59.3293|18.0686|Europe/Stockholm
哥本哈根|哥本哈根|Copenhagen|丹麥|丹麦|Denmark|55.6761|12.5683|Europe/Copenhagen
奧斯陸|奥斯陆|Oslo|挪威|挪威|Norway|59.9139|10.7522|Europe/Oslo
赫爾辛基|赫尔辛基|Helsinki|芬蘭|芬兰|Finland|60.1699|24.9384|Europe/Helsinki
雷克雅維克|雷克雅未克|Reykjavik|冰島|冰岛|Iceland|64.1466|-21.9426|Atlantic/Reykjavik
莫斯科|莫斯科|Moscow|俄羅斯|俄罗斯|Russia|55.7558|37.6173|Europe/Moscow
聖彼得堡|圣彼得堡|St. Petersburg|俄羅斯|俄罗斯|Russia|59.9343|30.3351|Europe/Moscow
基輔|基辅|Kyiv|烏克蘭|乌克兰|Ukraine|50.4501|30.5234|Europe/Kiev
明斯克|明斯克|Minsk|白俄羅斯|白俄罗斯|Belarus|53.9006|27.5590|Europe/Minsk
伊斯坦堡|伊斯坦布尔|Istanbul|土耳其|土耳其|Turkey|41.0082|28.9784|Europe/Istanbul
安卡拉|安卡拉|Ankara|土耳其|土耳其|Turkey|39.9334|32.8597|Europe/Istanbul
布加勒斯特|布加勒斯特|Bucharest|羅馬尼亞|罗马尼亚|Romania|44.4268|26.1025|Europe/Bucharest
索菲亞|索菲亚|Sofia|保加利亞|保加利亚|Bulgaria|42.6977|23.3219|Europe/Sofia
貝爾格萊德|贝尔格莱德|Belgrade|塞爾維亞|塞尔维亚|Serbia|44.7866|20.4489|Europe/Belgrade
薩格勒布|萨格勒布|Zagreb|克羅地亞|克罗地亚|Croatia|45.8150|15.9819|Europe/Zagreb
盧布爾雅那|卢布尔雅那|Ljubljana|斯洛文尼亞|斯洛文尼亚|Slovenia|46.0569|14.5058|Europe/Ljubljana
布拉迪斯拉發|布拉迪斯拉发|Bratislava|斯洛伐克|斯洛伐克|Slovakia|48.1486|17.1077|Europe/Bratislava
里加|里加|Riga|拉脫維亞|拉脱维亚|Latvia|56.9496|24.1052|Europe/Riga
塔林|塔林|Tallinn|愛沙尼亞|爱沙尼亚|Estonia|59.4370|24.7536|Europe/Tallinn
維爾紐斯|维尔纽斯|Vilnius|立陶宛|立陶宛|Lithuania|54.6872|25.2797|Europe/Vilnius
大阪|大阪|Osaka|日本|日本|Japan|34.6937|135.5022|Asia/Tokyo
京都|京都|Kyoto|日本|日本|Japan|35.0116|135.7681|Asia/Tokyo
名古屋|名古屋|Nagoya|日本|日本|Japan|35.1815|136.9066|Asia/Tokyo
福岡|福冈|Fukuoka|日本|日本|Japan|33.5904|130.4017|Asia/Tokyo
札幌|札幌|Sapporo|日本|日本|Japan|43.0618|141.3545|Asia/Tokyo
神戶|神户|Kobe|日本|日本|Japan|34.6901|135.1955|Asia/Tokyo
橫濱|横滨|Yokohama|日本|日本|Japan|35.4437|139.6380|Asia/Tokyo
釜山|釜山|Busan|韓國|韩国|South Korea|35.1796|129.0756|Asia/Seoul
仁川|仁川|Incheon|韓國|韩国|South Korea|37.4563|126.7052|Asia/Seoul
大邱|大邱|Daegu|韓國|韩国|South Korea|35.8722|128.6014|Asia/Seoul
曼谷|曼谷|Bangkok|泰國|泰国|Thailand|13.7563|100.5018|Asia/Bangkok
清邁|清迈|Chiang Mai|泰國|泰国|Thailand|18.7883|98.9853|Asia/Bangkok
普吉|普吉|Phuket|泰國|泰国|Thailand|7.8804|98.3923|Asia/Bangkok
胡志明市|胡志明市|Ho Chi Minh City|越南|越南|Vietnam|10.8231|106.6297|Asia/Ho_Chi_Minh
河內|河内|Hanoi|越南|越南|Vietnam|21.0285|105.8542|Asia/Ho_Chi_Minh
峴港|岘港|Da Nang|越南|越南|Vietnam|16.0544|108.2022|Asia/Ho_Chi_Minh
雅加達|雅加达|Jakarta|印尼|印尼|Indonesia|-6.2088|106.8456|Asia/Jakarta
峇里島|巴厘岛|Bali|印尼|印尼|Indonesia|-8.4095|115.1889|Asia/Makassar
泗水|泗水|Surabaya|印尼|印尼|Indonesia|-7.2575|112.7521|Asia/Jakarta
萬隆|万隆|Bandung|印尼|印尼|Indonesia|-6.9175|107.6191|Asia/Jakarta
馬尼拉|马尼拉|Manila|菲律賓|菲律宾|Philippines|14.5995|120.9842|Asia/Manila
宿霧|宿务|Cebu|菲律賓|菲律宾|Philippines|10.3157|123.8854|Asia/Manila
達沃|达沃|Davao|菲律賓|菲律宾|Philippines|7.1907|125.4553|Asia/Manila
檳城|槟城|Penang|馬來西亞|马来西亚|Malaysia|5.4164|100.3301|Asia/Kuala_Lumpur
新山|新山|Johor Bahru|馬來西亞|马来西亚|Malaysia|1.4927|103.7414|Asia/Kuala_Lumpur
怡保|怡保|Ipoh|馬來西亞|马来西亚|Malaysia|4.5975|101.0901|Asia/Kuala_Lumpur
古晉|古晋|Kuching|馬來西亞|马来西亚|Malaysia|1.5533|110.3592|Asia/Kuching
亞庇|亚庇|Kota Kinabalu|馬來西亞|马来西亚|Malaysia|5.9804|116.0735|Asia/Kuala_Lumpur
馬六甲|马六甲|Melaka|馬來西亞|马来西亚|Malaysia|2.1896|102.2501|Asia/Kuala_Lumpur
金邊|金边|Phnom Penh|柬埔寨|柬埔寨|Cambodia|11.5564|104.9282|Asia/Phnom_Penh
暹粒|暹粒|Siem Reap|柬埔寨|柬埔寨|Cambodia|13.3671|103.8448|Asia/Phnom_Penh
仰光|仰光|Yangon|緬甸|缅甸|Myanmar|16.8661|96.1951|Asia/Rangoon
曼德勒|曼德勒|Mandalay|緬甸|缅甸|Myanmar|21.9588|96.0891|Asia/Rangoon
萬象|万象|Vientiane|寮國|老挝|Laos|17.9757|102.6331|Asia/Vientiane
加德滿都|加德满都|Kathmandu|尼泊爾|尼泊尔|Nepal|27.7172|85.3240|Asia/Kathmandu
科倫坡|科伦坡|Colombo|斯里蘭卡|斯里兰卡|Sri Lanka|6.9271|79.8612|Asia/Colombo
達卡|达卡|Dhaka|孟加拉|孟加拉国|Bangladesh|23.8103|90.4125|Asia/Dhaka
德里|德里|Delhi|印度|印度|India|28.6139|77.2090|Asia/Kolkata
孟買|孟买|Mumbai|印度|印度|India|18.9220|72.8347|Asia/Kolkata
班加羅爾|班加罗尔|Bangalore|印度|印度|India|12.9716|77.5946|Asia/Kolkata
清奈|金奈|Chennai|印度|印度|India|13.0827|80.2707|Asia/Kolkata
海得拉巴|海得拉巴|Hyderabad|印度|印度|India|17.3850|78.4867|Asia/Kolkata
加爾各答|加尔各答|Kolkata|印度|印度|India|22.5726|88.3639|Asia/Kolkata
浦那|浦那|Pune|印度|印度|India|18.5204|73.8567|Asia/Kolkata
艾哈邁達巴德|艾哈迈达巴德|Ahmedabad|印度|印度|India|23.0225|72.5714|Asia/Kolkata
卡拉奇|卡拉奇|Karachi|巴基斯坦|巴基斯坦|Pakistan|24.8607|67.0011|Asia/Karachi
拉合爾|拉合尔|Lahore|巴基斯坦|巴基斯坦|Pakistan|31.5497|74.3436|Asia/Karachi
伊斯蘭堡|伊斯兰堡|Islamabad|巴基斯坦|巴基斯坦|Pakistan|33.6844|73.0479|Asia/Karachi
喀布爾|喀布尔|Kabul|阿富汗|阿富汗|Afghanistan|34.5553|69.2075|Asia/Kabul
德黑蘭|德黑兰|Tehran|伊朗|伊朗|Iran|35.6892|51.3890|Asia/Tehran
巴格達|巴格达|Baghdad|伊拉克|伊拉克|Iraq|33.3152|44.3661|Asia/Baghdad
利雅德|利雅得|Riyadh|沙烏地阿拉伯|沙特阿拉伯|Saudi Arabia|24.7136|46.6753|Asia/Riyadh
吉達|吉达|Jeddah|沙烏地阿拉伯|沙特阿拉伯|Saudi Arabia|21.4858|39.1925|Asia/Riyadh
杜拜|迪拜|Dubai|阿聯酋|阿联酋|United Arab Emirates|25.2048|55.2708|Asia/Dubai
阿布達比|阿布扎比|Abu Dhabi|阿聯酋|阿联酋|United Arab Emirates|24.4539|54.3773|Asia/Dubai
多哈|多哈|Doha|卡塔爾|卡塔尔|Qatar|25.2854|51.5310|Asia/Qatar
科威特城|科威特城|Kuwait City|科威特|科威特|Kuwait|29.3759|47.9774|Asia/Kuwait
馬斯喀特|马斯喀特|Muscat|阿曼|阿曼|Oman|23.5859|58.4059|Asia/Muscat
特拉維夫|特拉维夫|Tel Aviv|以色列|以色列|Israel|32.0853|34.7818|Asia/Jerusalem
耶路撒冷|耶路撒冷|Jerusalem|以色列|以色列|Israel|31.7683|35.2137|Asia/Jerusalem
貝魯特|贝鲁特|Beirut|黎巴嫩|黎巴嫩|Lebanon|33.8938|35.5018|Asia/Beirut
安曼|安曼|Amman|約旦|约旦|Jordan|31.9454|35.9284|Asia/Amman
開羅|开罗|Cairo|埃及|埃及|Egypt|30.0444|31.2357|Africa/Cairo
拉各斯|拉各斯|Lagos|奈及利亞|尼日利亚|Nigeria|6.5244|3.3792|Africa/Lagos
奈洛比|内罗毕|Nairobi|肯雅|肯尼亚|Kenya|-1.2921|36.8219|Africa/Nairobi
約翰尼斯堡|约翰内斯堡|Johannesburg|南非|南非|South Africa|-26.2041|28.0473|Africa/Johannesburg
開普敦|开普敦|Cape Town|南非|南非|South Africa|-33.9249|18.4241|Africa/Johannesburg
德班|德班|Durban|南非|南非|South Africa|-29.8587|31.0218|Africa/Johannesburg
阿克拉|阿克拉|Accra|加納|加纳|Ghana|5.6037|-0.1870|Africa/Accra
阿迪斯阿貝巴|亚的斯亚贝巴|Addis Ababa|埃塞俄比亞|埃塞俄比亚|Ethiopia|9.0320|38.7469|Africa/Addis_Ababa
卡薩布蘭卡|卡萨布兰卡|Casablanca|摩洛哥|摩洛哥|Morocco|33.5731|-7.5898|Africa/Casablanca
突尼斯|突尼斯|Tunis|突尼斯|突尼斯|Tunisia|36.8065|10.1815|Africa/Tunis
阿爾及爾|阿尔及尔|Algiers|阿爾及利亞|阿尔及利亚|Algeria|36.7538|3.0588|Africa/Algiers
墨西哥城|墨西哥城|Mexico City|墨西哥|墨西哥|Mexico|19.4326|-99.1332|America/Mexico_City
瓜達拉哈拉|瓜达拉哈拉|Guadalajara|墨西哥|墨西哥|Mexico|20.6597|-103.3496|America/Mexico_City
蒙特雷|蒙特雷|Monterrey|墨西哥|墨西哥|Mexico|25.6866|-100.3161|America/Monterrey
聖保羅|圣保罗|Sao Paulo|巴西|巴西|Brazil|-23.5505|-46.6333|America/Sao_Paulo
里約熱內盧|里约热内卢|Rio de Janeiro|巴西|巴西|Brazil|-22.9068|-43.1729|America/Sao_Paulo
巴西利亞|巴西利亚|Brasilia|巴西|巴西|Brazil|-15.7975|-47.8919|America/Sao_Paulo
布宜諾斯艾利斯|布宜诺斯艾利斯|Buenos Aires|阿根廷|阿根廷|Argentina|-34.6037|-58.3816|America/Argentina/Buenos_Aires
聖地亞哥|圣地亚哥|Santiago|智利|智利|Chile|-33.4489|-70.6693|America/Santiago
利馬|利马|Lima|秘魯|秘鲁|Peru|-12.0464|-77.0428|America/Lima
波哥大|波哥大|Bogota|哥倫比亞|哥伦比亚|Colombia|4.7110|-74.0721|America/Bogota
麥德林|麦德林|Medellin|哥倫比亞|哥伦比亚|Colombia|6.2442|-75.5812|America/Bogota
巴拿馬城|巴拿马城|Panama City|巴拿馬|巴拿马|Panama|8.9824|-79.5199|America/Panama
哈瓦那|哈瓦那|Havana|古巴|古巴|Cuba|23.1136|-82.3666|America/Havana
聖何塞|圣何塞|San Jose|哥斯達黎加|哥斯达黎加|Costa Rica|9.9281|-84.0907|America/Costa_Rica
聖薩爾瓦多|圣萨尔瓦多|San Salvador|薩爾瓦多|萨尔瓦多|El Salvador|13.6929|-89.2182|America/El_Salvador
瓜地馬拉市|危地马拉市|Guatemala City|危地馬拉|危地马拉|Guatemala|14.6349|-90.5069|America/Guatemala
基多|基多|Quito|厄瓜多爾|厄瓜多尔|Ecuador|-0.1807|-78.4678|America/Guayaquil
拉巴斯|拉巴斯|La Paz|玻利維亞|玻利维亚|Bolivia|-16.5000|-68.1500|America/La_Paz
亞松森|亚松森|Asuncion|巴拉圭|巴拉圭|Paraguay|-25.2637|-57.5759|America/Asuncion
蒙得維的亞|蒙得维的亚|Montevideo|烏拉圭|乌拉圭|Uruguay|-34.9011|-56.1645|America/Montevideo
蘇瓦|苏瓦|Suva|斐濟|斐济|Fiji|-18.1416|178.4419|Pacific/Fiji
努美阿|努美阿|Noumea|新喀里多尼亞|新喀里多尼亚|New Caledonia|-22.2758|166.4580|Pacific/Noumea
莫爾茲比港|莫尔斯比港|Port Moresby|巴布亞紐幾內亞|巴布亚新几内亚|Papua New Guinea|-9.4438|147.1803|Pacific/Port_Moresby
帕皮提|帕皮提|Papeete|法屬波利尼西亞|法属波利尼西亚|French Polynesia|-17.5373|-149.5660|Pacific/Tahiti
阿皮亞|阿皮亚|Apia|薩摩亞|萨摩亚|Samoa|-13.8333|-171.7667|Pacific/Apia
努庫阿洛法|努库阿洛法|Nuku'alofa|湯加|汤加|Tonga|-21.1394|-175.2048|Pacific/Tongatapu`;

type WorldCityRow = { hit: CityHit; hans: string; english: string; countryHans: string; countryEnglish: string };

const WORLD_CITIES: WorldCityRow[] = WORLD_CITY_ROWS.split("\n").map((line) => {
  const [name, hans, english, country, countryHans, countryEnglish, latitude, longitude, timezone] = line.split("|");
  return {
    hit: { name, country, display: `${name}，${country}`, latitude: Number(latitude), longitude: Number(longitude), timezone },
    hans,
    english,
    countryHans,
    countryEnglish,
  };
});

export const FEATURED_CITIES: CityHit[] = [...POPULAR_CITIES, ...WORLD_CITIES.map((row) => row.hit)];

const WORLD_ALIASES: Record<string, string[]> = Object.fromEntries(
  WORLD_CITIES.map((row) => [
    row.hit.display,
    [row.hans, row.english, row.hit.country, row.countryHans, row.countryEnglish],
  ]),
);

const WORLD_DISPLAY: Record<string, Record<"zh-Hans" | "en", string>> = Object.fromEntries(
  WORLD_CITIES.map((row) => [
    `${row.hit.latitude},${row.hit.longitude}`,
    {
      "zh-Hans": `${row.hans}，${row.countryHans}`,
      en: `${row.english}, ${row.countryEnglish}`,
    },
  ]),
);

const POPULAR_ALIASES: Record<string, string[]> = {
  "臺北，臺灣": ["台北", "台北市", "Taipei", "Taiwan"],
  "新北，臺灣": ["新北市", "New Taipei", "Taiwan"],
  "臺中，臺灣": ["台中", "Taichung", "Taiwan"],
  "臺南，臺灣": ["台南", "Tainan", "Taiwan"],
  "高雄，臺灣": ["Kaohsiung", "Taiwan"],
  "香港": ["Hong Kong", "HK"],
  "澳門": ["澳门", "Macau", "Macao"],
  "上海，中國": ["上海", "Shanghai", "China"],
  "北京，中國": ["北京", "Beijing", "China"],
  "廣州，中國": ["广州", "Guangzhou", "China"],
  "深圳，中國": ["深圳", "Shenzhen", "China"],
  "杭州，中國": ["杭州", "Hangzhou", "China"],
  "成都，中國": ["成都", "Chengdu", "China"],
  "新加坡": ["Singapore"],
  "吉隆坡，馬來西亞": ["吉隆坡", "Kuala Lumpur", "Malaysia"],
  "東京，日本": ["东京", "Tokyo", "Japan"],
  "首爾，韓國": ["首尔", "Seoul", "Korea"],
  "雪梨，澳洲": ["悉尼", "Sydney", "NSW", "Australia"],
  "墨爾本，澳洲": ["墨尔本", "Melbourne", "Victoria", "Australia"],
  "倫敦，英國": ["伦敦", "London", "United Kingdom", "UK"],
  "紐約，美國": ["纽约", "New York", "NYC", "United States", "USA"],
  "洛杉磯，美國": ["洛杉矶", "Los Angeles", "LA", "United States", "USA"],
  "溫哥華，加拿大": ["温哥华", "Vancouver", "Canada"],
};

const FEATURED_ALIASES: Record<string, string[]> = { ...WORLD_ALIASES, ...POPULAR_ALIASES };

type CityDisplayLocale = "zh-Hant" | "zh-Hans" | "en";

export function standardTimeFallbackCity(locale: CityDisplayLocale, typedPlace = ""): CityHit {
  const place = typedPlace.trim();
  const fallback = locale === "en"
    ? "location unverified · Beijing standard time"
    : locale === "zh-Hans"
      ? "地点未确认 · 北京标准时间"
      : "地點未確認 · 北京標準時間";
  return {
    name: place || (locale === "en" ? "Unspecified birthplace" : locale === "zh-Hans" ? "未提供出生地" : "未提供出生地"),
    country: "",
    display: place ? `${place} · ${fallback}` : fallback,
    latitude: 39.9042,
    // The UTC+8 standard meridian. No longitude/equation-of-time correction is applied.
    longitude: 120,
    timezone: "Asia/Shanghai",
    standardTimeFallback: true,
  };
}

const POPULAR_DISPLAY: Record<string, Record<Exclude<CityDisplayLocale, "zh-Hant">, string>> = {
  "25.033,121.5654": { "zh-Hans": "台北，台湾", en: "Taipei, Taiwan" },
  "25.0169,121.4628": { "zh-Hans": "新北，台湾", en: "New Taipei, Taiwan" },
  "24.1477,120.6736": { "zh-Hans": "台中，台湾", en: "Taichung, Taiwan" },
  "22.9997,120.227": { "zh-Hans": "台南，台湾", en: "Tainan, Taiwan" },
  "22.6273,120.3014": { "zh-Hans": "高雄，台湾", en: "Kaohsiung, Taiwan" },
  "22.3193,114.1694": { "zh-Hans": "香港", en: "Hong Kong" },
  "22.1987,113.5439": { "zh-Hans": "澳门", en: "Macau" },
  "31.2304,121.4737": { "zh-Hans": "上海，中国", en: "Shanghai, China" },
  "39.9042,116.4074": { "zh-Hans": "北京，中国", en: "Beijing, China" },
  "23.1291,113.2644": { "zh-Hans": "广州，中国", en: "Guangzhou, China" },
  "22.5431,114.0579": { "zh-Hans": "深圳，中国", en: "Shenzhen, China" },
  "30.2741,120.1551": { "zh-Hans": "杭州，中国", en: "Hangzhou, China" },
  "30.5728,104.0668": { "zh-Hans": "成都，中国", en: "Chengdu, China" },
  "1.3521,103.8198": { "zh-Hans": "新加坡", en: "Singapore" },
  "3.139,101.6869": { "zh-Hans": "吉隆坡，马来西亚", en: "Kuala Lumpur, Malaysia" },
  "35.6762,139.6503": { "zh-Hans": "东京，日本", en: "Tokyo, Japan" },
  "37.5665,126.978": { "zh-Hans": "首尔，韩国", en: "Seoul, South Korea" },
  "-33.8688,151.2093": { "zh-Hans": "悉尼，澳大利亚", en: "Sydney, Australia" },
  "-37.8136,144.9631": { "zh-Hans": "墨尔本，澳大利亚", en: "Melbourne, Australia" },
  "51.5074,-0.1278": { "zh-Hans": "伦敦，英国", en: "London, United Kingdom" },
  "40.7128,-74.006": { "zh-Hans": "纽约，美国", en: "New York, United States" },
  "34.0522,-118.2437": { "zh-Hans": "洛杉矶，美国", en: "Los Angeles, United States" },
  "49.2827,-123.1207": { "zh-Hans": "温哥华，加拿大", en: "Vancouver, Canada" },
};

const FEATURED_DISPLAY: Record<string, Record<Exclude<CityDisplayLocale, "zh-Hant">, string>> = { ...WORLD_DISPLAY, ...POPULAR_DISPLAY };

function coordinateKey(city: Pick<CityHit, "latitude" | "longitude">) {
  return `${city.latitude},${city.longitude}`;
}

export function localizeCityHit(city: CityHit, locale: CityDisplayLocale): CityHit {
  if (city.standardTimeFallback) return standardTimeFallbackCity(locale, city.name === "未提供出生地" || city.name === "Unspecified birthplace" ? "" : city.name);
  const canonical = FEATURED_CITIES.find((candidate) => coordinateKey(candidate) === coordinateKey(city));
  if (!canonical) return city;
  const display = locale === "zh-Hant" ? canonical.display : FEATURED_DISPLAY[coordinateKey(city)]?.[locale];
  return display ? { ...city, display } : city;
}

function normalizeCityQuery(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s,，。·/\\-]+/g, "");
}

export function filterFeatured(query: string, limit = 12): CityHit[] {
  const q = normalizeCityQuery(query.trim());
  if (!q) return FEATURED_CITIES.slice(0, limit);
  const ranked: Array<{ city: CityHit; rank: number; index: number }> = [];
  FEATURED_CITIES.forEach((city, index) => {
    const aliases = FEATURED_ALIASES[city.display] ?? [];
    const names = [city.name, city.display, ...aliases].map(normalizeCityQuery);
    const haystack = normalizeCityQuery(`${city.name}${city.country}${city.display}${aliases.join("")}`);
    if (!haystack.includes(q)) return;
    const rank = names.includes(q) ? 0 : names.some((name) => name.startsWith(q)) ? 1 : 2;
    ranked.push({ city, rank, index });
  });
  return ranked
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((row) => row.city);
}

/**
 * Exact alias match for a featured city (e.g. "Sydney" -> 雪梨，澳洲).
 * Returns the city only when exactly one featured city claims that alias:
 * an alias shared by several cities (e.g. "Taiwan", "Australia") is ambiguous
 * and must never silently resolve to one of them.
 */
export function findFeaturedByAlias(query: string): CityHit | null {
  const q = normalizeCityQuery(query.trim());
  if (!q) return null;
  const matches = FEATURED_CITIES.filter((c) =>
    (FEATURED_ALIASES[c.display] ?? []).some((alias) => normalizeCityQuery(alias) === q),
  );
  return matches.length === 1 ? matches[0] : null;
}

export function timezoneOffsetHours(timeZone: string, at: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = dtf.formatToParts(at);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  );
  return (asUtc - at.getTime()) / 3_600_000;
}
