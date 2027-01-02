import type { Locale } from "@/i18n/config";

// 全食帶或環食帶由起點到終點經過的主要國家與海域，以日期為鍵。
// 由路徑資料逐點對照地區網格與沿線城市，再與 NASA 路徑表及維基百科的說明核對；全環食包含全食與環食的部分
const PATH_REGIONS: Record<string, Record<Locale, string>> = {
  "2026-02-17": {
    "zh-TW": "南極洲與南冰洋",
    en: "Antarctica and the Southern Ocean",
  },
  "2026-08-12": {
    "zh-TW": "俄羅斯北端、北冰洋、格陵蘭、冰島西部，以及西班牙北部與東部（包括馬約卡島）",
    en: "the northern tip of Russia, the Arctic Ocean, Greenland, western Iceland, and northern and eastern Spain (including Mallorca)",
  },
  "2027-02-06": {
    "zh-TW":
      "智利與阿根廷南部、烏拉圭、巴西最南端、南大西洋，以及西非的象牙海岸、迦納、多哥、貝南與奈及利亞沿岸",
    en: "southern Chile and Argentina, Uruguay, the southern tip of Brazil, the South Atlantic, and the West African coast in Côte d’Ivoire, Ghana, Togo, Benin and Nigeria",
  },
  "2027-08-02": {
    "zh-TW":
      "西班牙南端、摩洛哥、阿爾及利亞、突尼西亞、利比亞、埃及、蘇丹東北角、沙烏地阿拉伯、葉門與索馬利亞",
    en: "southern Spain, Morocco, Algeria, Tunisia, Libya, Egypt, northeastern Sudan, Saudi Arabia, Yemen and Somalia",
  },
  "2028-01-26": {
    "zh-TW":
      "加拉巴哥群島、厄瓜多、祕魯、哥倫比亞南端、巴西北部、蘇利南南端、法屬圭亞那、大西洋、葡萄牙南部、摩洛哥北端與西班牙",
    en: "the Galápagos, Ecuador, Peru, the southern tip of Colombia, northern Brazil, southern Suriname, French Guiana, the Atlantic, southern Portugal, the northern tip of Morocco and Spain",
  },
  "2028-07-22": {
    "zh-TW": "印度洋的科科斯群島與聖誕島、澳洲（包括雪梨）與紐西蘭南部",
    en: "the Cocos Islands and Christmas Island in the Indian Ocean, Australia (including Sydney) and southern New Zealand",
  },
  "2030-06-01": {
    "zh-TW":
      "阿爾及利亞、突尼西亞、利比亞西北角、馬爾他、希臘、保加利亞東南角、土耳其西北部、黑海、克里米亞、俄羅斯南部、哈薩克北部、西伯利亞南部、中國東北與日本北海道",
    en: "Algeria, Tunisia, northwestern Libya, Malta, Greece, southeastern Bulgaria, northwestern Türkiye, the Black Sea, Crimea, southern Russia, northern Kazakhstan, southern Siberia, northeastern China and Hokkaido in Japan",
  },
  "2030-11-25": {
    "zh-TW": "納米比亞、波札那、南非、賴索托、印度洋與澳洲東南部",
    en: "Namibia, Botswana, South Africa, Lesotho, the Indian Ocean and southeastern Australia",
  },
  "2031-05-21": {
    "zh-TW":
      "安哥拉、尚比亞、剛果民主共和國南部、馬拉威北端、坦尚尼亞、印度南部、斯里蘭卡北部、泰國南端、馬來西亞與印尼",
    en: "Angola, Zambia, the southern Democratic Republic of the Congo, northern Malawi, Tanzania, southern India, northern Sri Lanka, southernmost Thailand, Malaysia and Indonesia",
  },
  "2031-11-14": {
    "zh-TW": "太平洋與巴拿馬；全食的部分都在太平洋上，巴拿馬看到的是環食",
    en: "the Pacific Ocean and Panama; totality falls entirely over the ocean, and Panama sees an annular eclipse",
  },
  "2032-05-09": {
    "zh-TW": "南冰洋、南大西洋與印度洋南部，沒有經過陸地",
    en: "the Southern Ocean, the South Atlantic and the southern Indian Ocean, without touching land",
  },
  "2033-03-30": {
    "zh-TW": "俄羅斯遠東的楚科奇、白令海峽、美國阿拉斯加西部與北部，以及北冰洋",
    en: "Chukotka in the Russian Far East, the Bering Strait, western and northern Alaska, and the Arctic Ocean",
  },
  "2034-03-20": {
    "zh-TW":
      "大西洋、貝南東南角、奈及利亞、喀麥隆北部、查德、蘇丹、埃及、沙烏地阿拉伯、科威特、伊朗、阿富汗、巴基斯坦、印度北部與中國西部",
    en: "the Atlantic, the southeastern corner of Benin, Nigeria, northern Cameroon, Chad, Sudan, Egypt, Saudi Arabia, Kuwait, Iran, Afghanistan, Pakistan, northern India and western China",
  },
  "2034-09-12": {
    "zh-TW": "南太平洋、智利北部、玻利維亞、阿根廷北部、巴拉圭南端、巴西南端與南大西洋",
    en: "the South Pacific, northern Chile, Bolivia, northern Argentina, the southern edge of Paraguay, the far south of Brazil and the South Atlantic",
  },
  "2035-03-09": {
    "zh-TW": "印度洋、紐西蘭中部與南太平洋",
    en: "the Indian Ocean, central New Zealand and the South Pacific",
  },
  "2035-09-02": {
    "zh-TW": "中國北部（包括北京）、北韓、南韓最北端、日本本州中部與太平洋",
    en: "northern China (including Beijing), North Korea, the northern tip of South Korea, central Honshu in Japan and the Pacific",
  },
  "2037-07-13": {
    "zh-TW": "印度洋、澳洲（包括布里斯本）與紐西蘭北島",
    en: "the Indian Ocean, Australia (including Brisbane) and New Zealand’s North Island",
  },
  "2038-01-05": {
    "zh-TW":
      "古巴、海地、多明尼加、小安地列斯群島、大西洋、賴比瑞亞、象牙海岸、迦納、多哥、貝南、奈及利亞西北部、尼日、查德，以及利比亞、蘇丹與埃及的交界一帶",
    en: "Cuba, Haiti, the Dominican Republic, the Lesser Antilles, the Atlantic, Liberia, Côte d’Ivoire, Ghana, Togo, Benin, northwestern Nigeria, Niger, Chad and the area where Libya, Sudan and Egypt meet",
  },
  "2038-07-02": {
    "zh-TW":
      "哥倫比亞、委內瑞拉、小安地列斯群島南部、大西洋、西撒哈拉、茅利塔尼亞、馬利、阿爾及利亞南部、尼日、查德、蘇丹、南蘇丹、衣索比亞南部與肯亞",
    en: "Colombia, Venezuela, the southern Lesser Antilles, the Atlantic, Western Sahara, Mauritania, Mali, southern Algeria, Niger, Chad, Sudan, South Sudan, southern Ethiopia and Kenya",
  },
  "2038-12-26": {
    "zh-TW": "印度洋、澳洲、紐西蘭中部與南太平洋",
    en: "the Indian Ocean, Australia, central New Zealand and the South Pacific",
  },
  "2039-06-21": {
    "zh-TW":
      "美國阿拉斯加、加拿大北部、格陵蘭、挪威、瑞典、芬蘭南部、愛沙尼亞、拉脫維亞、白俄羅斯與俄羅斯西部",
    en: "Alaska, northern Canada, Greenland, Norway, Sweden, southern Finland, Estonia, Latvia, Belarus and western Russia",
  },
  "2039-12-15": {
    "zh-TW": "南太平洋、南極洲與南冰洋",
    en: "the South Pacific, Antarctica and the Southern Ocean",
  },
  "2041-04-30": {
    "zh-TW": "南大西洋、安哥拉、剛果民主共和國、烏干達、肯亞與索馬利亞",
    en: "the South Atlantic, Angola, the Democratic Republic of the Congo, Uganda, Kenya and Somalia",
  },
  "2041-10-25": {
    "zh-TW": "蒙古、中國東北、北韓、日本本州中部、太平洋與吉里巴斯",
    en: "Mongolia, northeastern China, North Korea, central Honshu in Japan, the Pacific and Kiribati",
  },
  "2042-04-20": {
    "zh-TW": "印尼的蘇門答臘與婆羅洲、馬來西亞東部、汶萊、菲律賓與太平洋",
    en: "Sumatra and Borneo in Indonesia, eastern Malaysia, Brunei, the Philippines and the Pacific",
  },
  "2042-10-14": {
    "zh-TW": "印度的尼科巴群島、泰國南部、馬來西亞、印尼、東帝汶、澳洲與紐西蘭",
    en: "India’s Nicobar Islands, southern Thailand, Malaysia, Indonesia, Timor-Leste, Australia and New Zealand",
  },
  "2043-04-09": {
    "zh-TW": "俄羅斯遠東，包括堪察加半島北部；月影軸線從地球旁邊掠過，因此沒有中心線",
    en: "the Russian Far East, including northern Kamchatka; the axis of the shadow just misses Earth, so there is no center line",
  },
  "2043-10-03": {
    "zh-TW": "印度洋南部與南冰洋，沒有經過陸地；月影軸線從地球旁邊掠過，因此沒有中心線",
    en: "the southern Indian Ocean and the Southern Ocean, without touching land; the axis of the shadow just misses Earth, so there is no center line",
  },
  "2044-02-28": {
    "zh-TW": "南極洲外海的南冰洋，以及南大西洋的南桑威奇群島",
    en: "the Southern Ocean off Antarctica and the South Sandwich Islands in the South Atlantic",
  },
  "2044-08-23": {
    "zh-TW": "格陵蘭、加拿大北部與西部（包括卡加利與愛德蒙頓），以及美國的蒙大拿州與北達科他州",
    en: "Greenland, northern and western Canada (including Calgary and Edmonton), and Montana and North Dakota in the United States",
  },
  "2045-02-16": {
    "zh-TW": "印度洋、紐西蘭南島大部分與北島南部、庫克群島與太平洋",
    en: "the Indian Ocean, most of New Zealand’s South Island and the southern North Island, the Cook Islands and the Pacific",
  },
  "2045-08-12": {
    "zh-TW":
      "美國（由加州北部到佛羅里達州）、巴哈馬、海地北部、多明尼加、委內瑞拉東北部、千里達、蓋亞那、蘇利南、法屬圭亞那與巴西北部",
    en: "the United States (from northern California to Florida), the Bahamas, northern Haiti, the Dominican Republic, northeastern Venezuela, Trinidad, Guyana, Suriname, French Guiana and northern Brazil",
  },
  "2046-02-05": {
    "zh-TW":
      "印尼的巴布亞、巴布亞紐幾內亞、索羅門群島北側、太平洋、美國夏威夷與美國西部（加州北部到愛達荷州）",
    en: "Papua in Indonesia, Papua New Guinea, the northern edge of the Solomon Islands, the Pacific, Hawaii and the western United States (from northern California to Idaho)",
  },
  "2046-08-02": {
    "zh-TW":
      "巴西東部、南大西洋、安哥拉、納米比亞東北部、波札那、南非東北部、史瓦帝尼、莫三比克南端與印度洋",
    en: "eastern Brazil, the South Atlantic, Angola, northeastern Namibia, Botswana, northeastern South Africa, Eswatini, the southern tip of Mozambique and the Indian Ocean",
  },
  "2048-06-11": {
    "zh-TW":
      "美國中西部、加拿大東部、格陵蘭南端、冰島、挪威、瑞典、愛沙尼亞、拉脫維亞、立陶宛、白俄羅斯、俄羅斯西部、烏克蘭東部、哈薩克西部、烏茲別克南部、土庫曼與阿富汗",
    en: "the American Midwest, eastern Canada, the southern tip of Greenland, Iceland, Norway, Sweden, Estonia, Latvia, Lithuania, Belarus, western Russia, eastern Ukraine, western Kazakhstan, southern Uzbekistan, Turkmenistan and Afghanistan",
  },
  "2048-12-05": {
    "zh-TW": "南太平洋、智利與阿根廷南部、南大西洋、納米比亞與波札那",
    en: "the South Pacific, southern Chile and Argentina, the South Atlantic, Namibia and Botswana",
  },
  "2049-05-31": {
    "zh-TW":
      "祕魯、哥倫比亞南部、巴西北部、委內瑞拉南部、蓋亞那、蘇利南、維德角、塞內加爾、甘比亞、馬利、幾內亞、象牙海岸、布吉納法索、迦納、多哥、貝南、奈及利亞、喀麥隆、剛果共和國與剛果民主共和國",
    en: "Peru, southern Colombia, northern Brazil, southern Venezuela, Guyana, Suriname, Cape Verde, Senegal, The Gambia, Mali, Guinea, Côte d’Ivoire, Burkina Faso, Ghana, Togo, Benin, Nigeria, Cameroon, the Republic of the Congo and the Democratic Republic of the Congo",
  },
  "2049-11-25": {
    "zh-TW": "沙烏地阿拉伯、葉門、印度洋、印尼與太平洋西部；兩端是環食，中間是全食",
    en: "Saudi Arabia, Yemen, the Indian Ocean, Indonesia and the western Pacific; the two ends are annular and the middle is total",
  },
  "2050-05-20": {
    "zh-TW": "南太平洋，沒有經過陸地；兩端是環食，中間是全食",
    en: "the South Pacific, without touching land; the two ends are annular and the middle is total",
  },
};

// 全食或環食最久的地點，由路徑資料的座標對照地圖整理；英文含介系詞
const LONGEST_PLACES: Record<string, Record<Locale, string>> = {
  "2026-02-17": { "zh-TW": "南極洲外海", en: "off the coast of Antarctica" },
  "2026-08-12": { "zh-TW": "冰島西側外海", en: "just off western Iceland" },
  "2027-02-06": { "zh-TW": "巴西南部外海", en: "off southern Brazil" },
  "2027-08-02": { "zh-TW": "埃及路克索附近", en: "near Luxor, Egypt" },
  "2028-01-26": {
    "zh-TW": "巴西北端、靠近法屬圭亞那的地方",
    en: "in far northern Brazil, close to French Guiana",
  },
  "2028-07-22": {
    "zh-TW": "澳洲西北部的金伯利地區",
    en: "in the Kimberley region of northwestern Australia",
  },
  "2030-06-01": { "zh-TW": "俄羅斯的西伯利亞西部", en: "in western Siberia, Russia" },
  "2030-11-25": { "zh-TW": "印度洋南部", en: "in the southern Indian Ocean" },
  "2031-05-21": { "zh-TW": "印度西南外海", en: "off southwestern India" },
  "2031-11-14": { "zh-TW": "太平洋中部", en: "in the central Pacific" },
  "2032-05-09": {
    "zh-TW": "非洲以南的印度洋南端",
    en: "in the far southern Indian Ocean, south of Africa",
  },
  "2033-03-30": { "zh-TW": "美國阿拉斯加北端", en: "at the northern tip of Alaska" },
  "2034-03-20": { "zh-TW": "查德東部", en: "in eastern Chad" },
  "2034-09-12": { "zh-TW": "祕魯南部外海", en: "off southern Peru" },
  "2035-03-09": { "zh-TW": "澳洲以南的印度洋", en: "in the Indian Ocean south of Australia" },
  "2035-09-02": { "zh-TW": "日本以東的太平洋", en: "in the Pacific east of Japan" },
  "2037-07-13": { "zh-TW": "澳洲昆士蘭州西南部", en: "in southwestern Queensland, Australia" },
  "2038-01-05": { "zh-TW": "大西洋中部", en: "in the central Atlantic" },
  "2038-07-02": {
    "zh-TW": "厄瓜多與哥倫比亞西方外海",
    en: "in the Pacific west of Ecuador and Colombia",
  },
  "2038-12-26": {
    "zh-TW": "澳洲與紐西蘭之間的塔斯曼海",
    en: "in the Tasman Sea between Australia and New Zealand",
  },
  "2039-06-21": { "zh-TW": "加拿大北極群島", en: "in the Canadian Arctic Archipelago" },
  "2039-12-15": { "zh-TW": "南極洲的羅斯冰棚", en: "on the Ross Ice Shelf in Antarctica" },
  "2041-04-30": { "zh-TW": "安哥拉外海", en: "off the coast of Angola" },
  "2041-10-25": {
    "zh-TW": "太平洋的馬紹爾群島西部一帶",
    en: "in the Pacific near the western Marshall Islands",
  },
  "2042-04-20": { "zh-TW": "日本南方的菲律賓海", en: "in the Philippine Sea south of Japan" },
  "2042-10-14": { "zh-TW": "澳洲中部", en: "in central Australia" },
  "2044-02-28": {
    "zh-TW": "南桑威奇群島以南的海上",
    en: "at sea south of the South Sandwich Islands",
  },
  "2044-08-23": { "zh-TW": "加拿大西北地區", en: "in Canada’s Northwest Territories" },
  "2045-02-16": {
    "zh-TW": "紐西蘭東北方的南太平洋",
    en: "in the South Pacific northeast of New Zealand",
  },
  "2045-08-12": { "zh-TW": "巴哈馬", en: "in the Bahamas" },
  "2046-02-05": { "zh-TW": "太平洋中部", en: "in the central Pacific" },
  "2046-08-02": { "zh-TW": "安哥拉中部", en: "in central Angola" },
  "2048-06-11": { "zh-TW": "冰島東南方外海", en: "off southeastern Iceland" },
  "2048-12-05": { "zh-TW": "阿根廷以東的南大西洋", en: "in the South Atlantic east of Argentina" },
  "2049-05-31": { "zh-TW": "維德角以西的大西洋", en: "in the Atlantic west of Cape Verde" },
  "2049-11-25": {
    "zh-TW": "印尼蘇門答臘以西的印度洋",
    en: "in the Indian Ocean west of Sumatra, Indonesia",
  },
  "2050-05-20": { "zh-TW": "南太平洋", en: "in the South Pacific" },
};

/** 全食帶或環食帶經過的地區；日偏食與月食為 null。網址代碼的最後十碼是日期 */
export function getPathRegions(slug: string, locale: Locale): string | null {
  return PATH_REGIONS[slug.slice(-10)]?.[locale] ?? null;
}

/** 全食或環食最久的地點名稱；沒有中心線的日食、日偏食與月食為 null */
export function getLongestPlace(slug: string, locale: Locale): string | null {
  return LONGEST_PLACES[slug.slice(-10)]?.[locale] ?? null;
}
