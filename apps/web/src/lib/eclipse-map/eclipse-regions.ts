import type { Locale } from "@/i18n/config";

// 全食帶或環食帶由起點到終點經過的主要國家與海域，以日期為鍵。
// 由路徑資料逐點對照地區網格與沿線城市，再與 NASA 路徑表及維基百科的說明核對；全環食包含全食與環食的部分
const PATH_REGIONS: Record<string, Record<Locale, string>> = {
  "2026-02-17": {
    "zh-TW": "南極洲與南冰洋",
    en: "Antarctica and the Southern Ocean",
  },
  "2026-08-12": {
    "zh-TW": "俄羅斯北端、北冰洋、格陵蘭、冰島西部與西班牙北部",
    en: "the northern tip of Russia, the Arctic Ocean, Greenland, western Iceland and northern Spain",
  },
  "2027-02-06": {
    "zh-TW":
      "智利與阿根廷南部、烏拉圭、南大西洋，以及西非的象牙海岸、迦納、多哥、貝南與奈及利亞沿岸",
    en: "southern Chile and Argentina, Uruguay, the South Atlantic, and the West African coast in Côte d’Ivoire, Ghana, Togo, Benin and Nigeria",
  },
  "2027-08-02": {
    "zh-TW":
      "西班牙南端、摩洛哥、阿爾及利亞、突尼西亞、利比亞、埃及、蘇丹東北角、沙烏地阿拉伯、葉門與索馬利亞",
    en: "southern Spain, Morocco, Algeria, Tunisia, Libya, Egypt, northeastern Sudan, Saudi Arabia, Yemen and Somalia",
  },
  "2028-01-26": {
    "zh-TW":
      "加拉巴哥群島、厄瓜多、祕魯、巴西北部、法屬圭亞那、大西洋、葡萄牙南部、摩洛哥北端與西班牙",
    en: "the Galápagos, Ecuador, Peru, northern Brazil, French Guiana, the Atlantic, southern Portugal, the northern tip of Morocco and Spain",
  },
  "2028-07-22": {
    "zh-TW": "印度洋的科科斯群島與聖誕島、澳洲（包括雪梨）與紐西蘭南部",
    en: "the Cocos Islands and Christmas Island in the Indian Ocean, Australia (including Sydney) and southern New Zealand",
  },
  "2030-06-01": {
    "zh-TW":
      "阿爾及利亞、突尼西亞、利比亞西北角、馬爾他、希臘、土耳其西北部、黑海、俄羅斯南部、哈薩克北部、中國東北與日本北海道",
    en: "Algeria, Tunisia, northwestern Libya, Malta, Greece, northwestern Türkiye, the Black Sea, southern Russia, northern Kazakhstan, northeastern China and Hokkaido in Japan",
  },
  "2030-11-25": {
    "zh-TW": "納米比亞、波札那、南非、印度洋與澳洲東南部",
    en: "Namibia, Botswana, South Africa, the Indian Ocean and southeastern Australia",
  },
  "2031-05-21": {
    "zh-TW":
      "安哥拉、尚比亞、剛果民主共和國南部、坦尚尼亞、印度南部、斯里蘭卡北部、泰國南端、馬來西亞與印尼",
    en: "Angola, Zambia, the southern Democratic Republic of the Congo, Tanzania, southern India, northern Sri Lanka, southernmost Thailand, Malaysia and Indonesia",
  },
  "2031-11-14": {
    "zh-TW": "太平洋與巴拿馬；全食的部分都在太平洋上，巴拿馬看到的是環食",
    en: "the Pacific Ocean and Panama; totality falls entirely over the ocean, and Panama sees an annular eclipse",
  },
  "2032-05-09": {
    "zh-TW": "南大西洋與南冰洋，沒有經過陸地",
    en: "the South Atlantic and Southern Ocean, without touching land",
  },
  "2033-03-30": {
    "zh-TW": "俄羅斯遠東的楚科奇、白令海峽、美國阿拉斯加西部與北部，以及北冰洋",
    en: "Chukotka in the Russian Far East, the Bering Strait, western and northern Alaska, and the Arctic Ocean",
  },
  "2034-03-20": {
    "zh-TW":
      "大西洋、奈及利亞、喀麥隆北部、查德、蘇丹、埃及、沙烏地阿拉伯、科威特、伊朗、阿富汗、巴基斯坦、印度北部與中國西部",
    en: "the Atlantic, Nigeria, northern Cameroon, Chad, Sudan, Egypt, Saudi Arabia, Kuwait, Iran, Afghanistan, Pakistan, northern India and western China",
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
      "古巴、海地、多明尼加、小安地列斯群島、大西洋、賴比瑞亞、象牙海岸、迦納、多哥、貝南、尼日、查德、利比亞、蘇丹與埃及的交界一帶",
    en: "Cuba, Haiti, the Dominican Republic, the Lesser Antilles, the Atlantic, Liberia, Côte d’Ivoire, Ghana, Togo, Benin, Niger, Chad and the area where Libya, Sudan and Egypt meet",
  },
  "2038-07-02": {
    "zh-TW":
      "哥倫比亞、委內瑞拉、大西洋、西撒哈拉、茅利塔尼亞、馬利、阿爾及利亞南部、尼日、查德、蘇丹、南蘇丹、衣索比亞南部與肯亞",
    en: "Colombia, Venezuela, the Atlantic, Western Sahara, Mauritania, Mali, southern Algeria, Niger, Chad, Sudan, South Sudan, southern Ethiopia and Kenya",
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
    "zh-TW": "印度洋、紐西蘭中部、庫克群島與太平洋",
    en: "the Indian Ocean, central New Zealand, the Cook Islands and the Pacific",
  },
  "2045-08-12": {
    "zh-TW":
      "美國（由加州北部到佛羅里達州）、巴哈馬、海地北部、多明尼加、委內瑞拉東北部、千里達、蓋亞那、蘇利南、法屬圭亞那與巴西北部",
    en: "the United States (from northern California to Florida), the Bahamas, northern Haiti, the Dominican Republic, northeastern Venezuela, Trinidad, Guyana, Suriname, French Guiana and northern Brazil",
  },
  "2046-02-05": {
    "zh-TW": "印尼的巴布亞、巴布亞紐幾內亞、索羅門群島北側、太平洋與美國西部（加州北部到愛達荷州）",
    en: "Papua in Indonesia, Papua New Guinea, the northern edge of the Solomon Islands, the Pacific and the western United States (from northern California to Idaho)",
  },
  "2046-08-02": {
    "zh-TW": "巴西東部、南大西洋、安哥拉、納米比亞東北部、波札那、南非東北部、史瓦帝尼與印度洋",
    en: "eastern Brazil, the South Atlantic, Angola, northeastern Namibia, Botswana, northeastern South Africa, Eswatini and the Indian Ocean",
  },
  "2048-06-11": {
    "zh-TW":
      "美國中西部、加拿大東部、格陵蘭南端、冰島、挪威、瑞典、拉脫維亞、白俄羅斯、俄羅斯、哈薩克西部、土庫曼與阿富汗",
    en: "the American Midwest, eastern Canada, the southern tip of Greenland, Iceland, Norway, Sweden, Latvia, Belarus, Russia, western Kazakhstan, Turkmenistan and Afghanistan",
  },
  "2048-12-05": {
    "zh-TW": "南太平洋、智利與阿根廷南部、南大西洋、納米比亞與波札那",
    en: "the South Pacific, southern Chile and Argentina, the South Atlantic, Namibia and Botswana",
  },
  "2049-05-31": {
    "zh-TW":
      "祕魯、哥倫比亞南部、巴西北部、委內瑞拉南部、蓋亞那、維德角、塞內加爾、馬利、布吉納法索、迦納、奈及利亞、喀麥隆與剛果民主共和國",
    en: "Peru, southern Colombia, northern Brazil, southern Venezuela, Guyana, Cape Verde, Senegal, Mali, Burkina Faso, Ghana, Nigeria, Cameroon and the Democratic Republic of the Congo",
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

/** 全食帶或環食帶經過的地區；日偏食與月食為 null。網址代碼的最後十碼是日期 */
export function getPathRegions(slug: string, locale: Locale): string | null {
  return PATH_REGIONS[slug.slice(-10)]?.[locale] ?? null;
}
