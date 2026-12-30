import type { Locale } from "@/i18n/config";

/** 太空史上的一件大事；日期一律是世界時，與大家習慣的日期不同時在說明中寫明 */
export interface HistoryEvent {
  // 用於網址的錨點，公開後不可更改
  id: string;
  // YYYY-MM-DD
  date: string;
  // 日期與說法的出處
  source: string;
  // 站內的相關頁面，不含語系前綴
  path?: string;
  text: Record<Locale, { title: string; description: string }>;
}

const WIKIPEDIA = "https://en.wikipedia.org/wiki";
const NASA = "https://www.nasa.gov";
const NASA_SCIENCE = "https://science.nasa.gov";

/** 依月日排列，同一天的由早到晚；每一則都要打開來源核對過才收錄 */
export const HISTORY_EVENTS: readonly HistoryEvent[] = [
  {
    id: "ceres-discovered",
    date: "1801-01-01",
    source: `${WIKIPEDIA}/Ceres_(dwarf_planet)`,
    text: {
      "zh-TW": {
        title: "皮亞齊發現第一顆小行星穀神星",
        description:
          "義大利天文學家皮亞齊在西西里島的巴勒摩天文臺發現穀神星。它起初被當成行星，後來改列小行星，現在歸類為矮行星。",
      },
      en: {
        title: "Piazzi discovers Ceres, the first known asteroid",
        description:
          "Giuseppe Piazzi spotted Ceres from Palermo, Sicily. It was first announced as a planet, later called an asteroid, and is now classed as a dwarf planet.",
      },
    },
  },
  {
    id: "arrokoth-flyby",
    date: "2019-01-01",
    source: `${NASA_SCIENCE}/mission/new-horizons/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "新視野號飛掠小天體阿羅科斯",
        description:
          "阿羅科斯位在海王星外的古柏帶，由兩個相連的天體組成，是太空船近距離造訪過最遠的天體。",
      },
      en: {
        title: "New Horizons flies past Arrokoth",
        description:
          "Arrokoth, two lobes stuck together in the Kuiper belt beyond Neptune, is the most distant object a spacecraft has ever visited up close.",
      },
    },
  },
  {
    id: "luna-1",
    date: "1959-01-02",
    source: `${WIKIPEDIA}/Luna_1`,
    text: {
      "zh-TW": {
        title: "月球 1 號升空，首次有太空船飛掠月球",
        description:
          "月球 1 號原本要撞擊月球，結果從旁邊約 6,000 公里處飛過，成為第一個脫離地球軌道、繞著太陽轉的人造物體。",
      },
      en: {
        title: "Luna 1 launches and becomes the first spacecraft to fly past the Moon",
        description:
          "The Soviet probe was meant to hit the Moon but missed by about 6,000 km (3,700 miles). It became the first human-made object to leave Earth orbit and circle the Sun.",
      },
    },
  },
  {
    id: "change-4",
    date: "2019-01-03",
    source: `${WIKIPEDIA}/Chang%27e_4`,
    path: "/moon-landings?site=change-4",
    text: {
      "zh-TW": {
        title: "嫦娥四號首次降落月球背面",
        description:
          "中國的嫦娥四號降落在馮卡門隕石坑，並放出月球車玉兔二號。月球背面無法直接和地球通訊，訊號要靠中繼衛星轉送。",
      },
      en: {
        title: "Chang'e 4 makes the first landing on the far side of the Moon",
        description:
          "China's lander touched down in Von Kármán crater and released the Yutu-2 rover. The far side never faces Earth, so its signals travel through a relay satellite.",
      },
    },
  },
  {
    id: "galilean-moons",
    date: "1610-01-07",
    source: `${WIKIPEDIA}/Galilean_moons`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "伽利略記下木星旁的三顆小星",
        description:
          "伽利略在這天的信中提到木星旁有三顆小星，當時以為是恆星。後來他確認它們繞著木星轉，加上不久後看到的第四顆，就是木星的四大衛星。",
      },
      en: {
        title: "Galileo notes three small stars beside Jupiter",
        description:
          "In a letter written that day, Galileo described what he took to be fixed stars. They turned out to be moons circling Jupiter, and with a fourth seen soon after are now called the Galilean moons.",
      },
    },
  },
  {
    id: "huygens-titan",
    date: "2005-01-14",
    source: `${WIKIPEDIA}/Huygens_(spacecraft)`,
    text: {
      "zh-TW": {
        title: "惠更斯號降落在土星的衛星泰坦",
        description:
          "歐洲太空總署的惠更斯號隨卡西尼號飛到土星，降落在泰坦的地表。這是目前唯一一次在外太陽系的登陸。",
      },
      en: {
        title: "Huygens lands on Saturn's moon Titan",
        description:
          "The European probe had traveled to Saturn aboard Cassini. It is still the only landing ever made in the outer solar system.",
      },
    },
  },
  {
    id: "slim",
    date: "2024-01-19",
    source: `${WIKIPEDIA}/Smart_Lander_for_Investigating_Moon`,
    path: "/moon-landings?site=slim",
    text: {
      "zh-TW": {
        title: "日本 SLIM 登陸月球，成為第五國",
        description:
          "SLIM 測試在離目標 100 公尺內精準著陸。先前在月球軟著陸的是蘇聯、美國、中國與印度。當時日本是 1 月 20 日凌晨。",
      },
      en: {
        title: "SLIM makes Japan the fifth country to land on the Moon",
        description:
          "The lander was built to touch down within 100 meters (330 feet) of its target. Japan followed the Soviet Union, the United States, China and India. It was already January 20 in Japan.",
      },
    },
  },
  {
    id: "voyager-2-uranus",
    date: "1986-01-24",
    source: `${NASA_SCIENCE}/mission/voyager/voyager-2/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家二號飛掠天王星",
        description:
          "它從天王星雲頂上方約 8 萬 1,500 公里處飛過，發現多顆新衛星。到目前為止，仍沒有第二艘太空船造訪過天王星。",
      },
      en: {
        title: "Voyager 2 flies past Uranus",
        description:
          "It passed about 81,500 km (50,600 miles) above the cloud tops and found a string of new moons. No other spacecraft has been there since.",
      },
    },
  },
  {
    id: "apollo-1",
    date: "1967-01-27",
    source: `${NASA}/mission/apollo-1/`,
    text: {
      "zh-TW": {
        title: "阿波羅 1 號測試時起火，三人罹難",
        description:
          "太空人葛里森、懷特與查菲在發射臺上進行演練時，指揮艙起火，三人罹難。原定的首次阿波羅載人飛行因此延後。",
      },
      en: {
        title: "Three astronauts die in the Apollo 1 fire",
        description:
          "Gus Grissom, Ed White and Roger Chaffee were killed when fire broke out in their command module during a rehearsal on the launch pad. The first crewed Apollo flight was delayed as a result.",
      },
    },
  },
  {
    id: "formosat-1",
    date: "1999-01-27",
    source: `${WIKIPEDIA}/FORMOSAT-1`,
    text: {
      "zh-TW": {
        title: "台灣第一顆衛星福衛一號升空",
        description:
          "福衛一號從美國佛羅里達州發射，當時叫做中華衛星一號，用來觀測海洋與電離層，服役約五年半。發射時佛羅里達州還是 1 月 26 日晚上。",
      },
      en: {
        title: "Taiwan's first satellite, FORMOSAT-1, launches",
        description:
          "Then known as ROCSAT-1, it lifted off from Florida and spent about five and a half years studying the oceans and the ionosphere. It was still the evening of January 26 in Florida.",
      },
    },
  },
  {
    id: "challenger",
    date: "1986-01-28",
    source: `${WIKIPEDIA}/Space_Shuttle_Challenger_disaster`,
    text: {
      "zh-TW": {
        title: "挑戰者號升空後解體，七人罹難",
        description:
          "太空梭挑戰者號在發射後 73 秒解體，機上七人全數罹難，其中包括要在太空中授課的教師麥考利芙。",
      },
      en: {
        title: "Challenger is lost with its crew of seven",
        description:
          "The space shuttle broke apart 73 seconds after launch. All seven people on board died, among them Christa McAuliffe, a teacher who was to give lessons from orbit.",
      },
    },
  },
  {
    id: "explorer-1",
    date: "1958-02-01",
    source: `${WIKIPEDIA}/Explorer_1`,
    text: {
      "zh-TW": {
        title: "美國第一顆衛星探險家 1 號升空",
        description:
          "它帶的儀器首次測到環繞地球的范艾倫輻射帶。發射時美國東部還是 1 月 31 日晚上。",
      },
      en: {
        title: "Explorer 1 becomes the first American satellite",
        description:
          "Its instruments made the first detection of the Van Allen radiation belts around Earth. It was still the evening of January 31 at the launch site in Florida.",
      },
    },
  },
  {
    id: "columbia",
    date: "2003-02-01",
    source: `${WIKIPEDIA}/Space_Shuttle_Columbia_disaster`,
    text: {
      "zh-TW": {
        title: "哥倫比亞號返航時解體，七人罹難",
        description:
          "太空梭哥倫比亞號重返大氣層時，在德州與路易斯安那州上空解體，機上七人全數罹難。原因是發射時脫落的碎片撞傷了左翼。",
      },
      en: {
        title: "Columbia is lost with its crew of seven",
        description:
          "The space shuttle broke up over Texas and Louisiana as it returned to Earth, killing all seven people on board. Debris had damaged its left wing during launch.",
      },
    },
  },
  {
    id: "luna-9",
    date: "1966-02-03",
    source: `${WIKIPEDIA}/Luna_9`,
    path: "/moon-landings?site=luna-9",
    text: {
      "zh-TW": {
        title: "月球 9 號首次在月球軟著陸",
        description: "蘇聯的月球 9 號平穩降落在月面，並傳回影像，是第一艘做到的太空船。",
      },
      en: {
        title: "Luna 9 makes the first soft landing on the Moon",
        description:
          "The Soviet probe was the first spacecraft to touch down gently on the Moon and send back pictures from its surface.",
      },
    },
  },
  {
    id: "hope-mars",
    date: "2021-02-09",
    source: `${WIKIPEDIA}/Emirates_Mars_Mission`,
    path: "/mars",
    text: {
      "zh-TW": {
        title: "阿聯的希望號進入火星軌道",
        description:
          "阿拉伯聯合大公國成為第一個抵達火星的阿拉伯國家。同一個月，中國的天問一號與美國的毅力號也陸續抵達。",
      },
      en: {
        title: "The Emirates' Hope probe enters orbit around Mars",
        description:
          "The United Arab Emirates became the first Arab country to reach Mars. China's Tianwen-1 and NASA's Perseverance arrived later the same month.",
      },
    },
  },
  {
    id: "ohsumi",
    date: "1970-02-11",
    source: `${WIKIPEDIA}/Ohsumi_(satellite)`,
    text: {
      "zh-TW": {
        title: "日本第一顆人造衛星大隅號升空",
        description:
          "大隅號重約 24 公斤。日本成為繼蘇聯、美國與法國之後，第四個用自己的火箭把衛星送上軌道的國家。",
      },
      en: {
        title: "Japan launches Ohsumi, its first satellite",
        description:
          "The satellite weighed about 24 kg (53 lb). Japan became the fourth country to put one into orbit on its own rocket, after the Soviet Union, the United States and France.",
      },
    },
  },
  {
    id: "pale-blue-dot",
    date: "1990-02-14",
    source: `${NASA_SCIENCE}/mission/voyager/voyager-1s-pale-blue-dot/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家一號拍下「暗淡藍點」",
        description:
          "航海家一號在 60 億公里外回頭拍攝地球，地球在照片裡只是一個小光點。拍完 34 分鐘後，它就永遠關閉了相機。",
      },
      en: {
        title: "Voyager 1 takes the Pale Blue Dot photograph",
        description:
          "Looking back from 6 billion km (3.7 billion miles), it caught Earth as a single speck of light. Its cameras were switched off for good 34 minutes later.",
      },
    },
  },
  {
    id: "chelyabinsk",
    date: "2013-02-15",
    source: `${WIKIPEDIA}/Chelyabinsk_meteor`,
    text: {
      "zh-TW": {
        title: "隕石在車里雅賓斯克上空爆炸",
        description:
          "一顆直徑約 18 公尺的小行星在俄羅斯烏拉山區上空解體，震波震碎大量玻璃，有 1,491 人就醫，多半是被碎玻璃割傷，沒有人直接被隕石擊中。",
      },
      en: {
        title: "A meteor explodes over Chelyabinsk",
        description:
          "An asteroid about 18 meters (60 feet) across broke up over the Urals in Russia. The shock wave sent 1,491 people to seek medical care, mostly for cuts from flying glass, but no one was hit by the meteorite itself.",
      },
    },
  },
  {
    id: "pluto-discovered",
    date: "1930-02-18",
    source: `${WIKIPEDIA}/Pluto`,
    text: {
      "zh-TW": {
        title: "湯博比對照片，發現了冥王星",
        description:
          "24 歲的湯博在美國羅威爾天文臺，比對一月拍下的兩張底片，找到一個移動的光點。冥王星之後當了 76 年的第九顆行星。",
      },
      en: {
        title: "Clyde Tombaugh discovers Pluto",
        description:
          "Comparing two photographic plates taken in January, the 24-year-old at Lowell Observatory in Arizona noticed a dot that had moved. Pluto spent the next 76 years as the ninth planet.",
      },
    },
  },
  {
    id: "perseverance",
    date: "2021-02-18",
    source: `${NASA_SCIENCE}/mission/mars-2020-perseverance/`,
    path: "/mars-landings?site=perseverance",
    text: {
      "zh-TW": {
        title: "毅力號降落在火星的傑哲羅坑",
        description: "NASA 的毅力號在這裡尋找古代生命的跡象，並採集岩石樣本。",
      },
      en: {
        title: "Perseverance lands in Jezero crater on Mars",
        description:
          "NASA's rover came to look for signs of ancient life and to collect samples of rock.",
      },
    },
  },
  {
    id: "mir-launch",
    date: "1986-02-19",
    source: `${WIKIPEDIA}/Mir`,
    text: {
      "zh-TW": {
        title: "和平號太空站的核心艙升空",
        description:
          "蘇聯的和平號是第一座在軌道上分段組裝的太空站，1996 年完工，2001 年結束任務。當時莫斯科是 2 月 20 日。",
      },
      en: {
        title: "The first piece of the Mir space station launches",
        description:
          "Mir was the first station put together module by module in orbit. Assembly took until 1996, and it stayed up until 2001. In Moscow it was already February 20.",
      },
    },
  },
  {
    id: "glenn-orbit",
    date: "1962-02-20",
    source: `${WIKIPEDIA}/Mercury-Atlas_6`,
    text: {
      "zh-TW": {
        title: "葛倫成為第一個繞行地球的美國人",
        description: "他搭乘友誼 7 號繞了地球三圈，當天在北大西洋降落。",
      },
      en: {
        title: "John Glenn becomes the first American to orbit Earth",
        description:
          "He circled the planet three times in Friendship 7 and splashed down in the North Atlantic the same day.",
      },
    },
  },
  {
    id: "trappist-1",
    date: "2017-02-22",
    source: `${NASA}/news-release/nasa-telescope-reveals-largest-batch-of-earth-size-habitable-zone-planets-around-single-star/`,
    path: "/exoplanets?planet=trappist-1-e",
    text: {
      "zh-TW": {
        title: "NASA 公布 TRAPPIST-1 的七顆行星",
        description:
          "這顆紅矮星離我們約 40 光年，周圍有七顆大小和地球相近的行星，其中幾顆的位置可能讓液態水存在。",
      },
      en: {
        title: "Seven Earth-sized planets announced around TRAPPIST-1",
        description:
          "The red dwarf is about 40 light-years away. Several of its planets orbit where liquid water might be possible.",
      },
    },
  },
  {
    id: "reiter-returns",
    date: "1996-02-29",
    source: `${WIKIPEDIA}/Soyuz_TM-22`,
    text: {
      "zh-TW": {
        title: "歐洲太空人萊特爾結束 179 天任務",
        description: "德國籍的萊特爾從和平號太空站返回地球，創下當時西歐太空人停留最久的紀錄。",
      },
      en: {
        title: "Thomas Reiter returns after 179 days in space",
        description:
          "The German astronaut came home from the Mir station with what was then the longest flight by a Western European.",
      },
    },
  },
  {
    id: "blue-ghost",
    date: "2025-03-02",
    source: `${WIKIPEDIA}/Blue_Ghost_Mission_1`,
    path: "/moon-landings?site=blue-ghost-1",
    text: {
      "zh-TW": {
        title: "藍鬼 1 號降落月球，民間首次全程順利",
        description:
          "美國螢火蟲航太的登陸艇降落在危海，帶著 NASA 的儀器。這是民間公司第一次完全成功的月球軟著陸。",
      },
      en: {
        title: "Firefly's Blue Ghost lands on the Moon",
        description:
          "The lander set down in Mare Crisium with NASA instruments aboard, the first fully successful Moon landing by a private company.",
      },
    },
  },
  {
    id: "kepler-launch",
    date: "2009-03-07",
    source: `${WIKIPEDIA}/Kepler_space_telescope`,
    path: "/exoplanets",
    text: {
      "zh-TW": {
        title: "克卜勒太空望遠鏡升空，尋找系外行星",
        description:
          "它在九年多裡觀測了 53 萬多顆恆星，從星光的微小變化找到 2,600 多顆行星。當時美國東部是 3 月 6 日晚上。",
      },
      en: {
        title: "The Kepler telescope launches to look for exoplanets",
        description:
          "Over nine years it watched more than 530,000 stars for tiny dips in brightness and found over 2,600 planets. It was still March 6 at the launch site in Florida.",
      },
    },
  },
  {
    id: "uranus-discovered",
    date: "1781-03-13",
    source: `${WIKIPEDIA}/Uranus`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "赫雪爾發現天王星",
        description: "這是第一顆用望遠鏡發現的行星。已知太陽系的範圍因此大了一倍。",
      },
      en: {
        title: "William Herschel discovers Uranus",
        description:
          "It was the first planet found with a telescope, and it doubled the size of the known solar system.",
      },
    },
  },
  {
    id: "goddard-rocket",
    date: "1926-03-16",
    source: `${NASA}/dr-robert-h-goddard-american-rocketry-pioneer/`,
    text: {
      "zh-TW": {
        title: "戈達德試射第一枚液體燃料火箭",
        description: "這次試射在美國麻州奧本進行，燃料是汽油和液態氧。",
      },
      en: {
        title: "Robert Goddard flies the first liquid-fueled rocket",
        description: "It took off from Auburn, Massachusetts, burning gasoline and liquid oxygen.",
      },
    },
  },
  {
    id: "first-spacewalk",
    date: "1965-03-18",
    source: `${WIKIPEDIA}/Voskhod_2`,
    text: {
      "zh-TW": {
        title: "列昂諾夫完成人類首次太空漫步",
        description: "蘇聯太空人列昂諾夫離開上升 2 號太空船，在外面待了大約 12 分鐘。",
      },
      en: {
        title: "Alexei Leonov takes the first spacewalk",
        description:
          "The Soviet cosmonaut spent about 12 minutes outside his Voskhod 2 spacecraft.",
      },
    },
  },
  {
    id: "messenger-mercury",
    date: "2011-03-18",
    source: `${NASA_SCIENCE}/mission/messenger/`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "信使號成為第一艘繞行水星的太空船",
        description:
          "NASA 的信使號發射後飛了將近七年才進入水星軌道，一直觀測到 2015 年，最後撞上水星表面。當時美國還是 3 月 17 日晚上。",
      },
      en: {
        title: "MESSENGER becomes the first spacecraft to orbit Mercury",
        description:
          "NASA's probe took nearly seven years to get there and kept working until 2015, when it hit the planet's surface. It was still the evening of March 17 in the United States.",
      },
    },
  },
  {
    id: "mariner-10-mercury",
    date: "1974-03-29",
    source: `${NASA_SCIENCE}/mission/mariner-10/`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "水手 10 號首次飛掠水星",
        description:
          "它從水星上方約 700 公里處飛過。它先借金星的重力轉向，是第一艘用這種方法前往另一顆行星的太空船。",
      },
      en: {
        title: "Mariner 10 makes the first visit to Mercury",
        description:
          "It passed about 700 km (440 miles) from the planet. It had used the gravity of Venus to get there, the first time one planet was used to reach another.",
      },
    },
  },
  {
    id: "artemis-2-flyby",
    date: "2026-04-06",
    source: `${WIKIPEDIA}/Artemis_II`,
    path: "/moon-landings",
    text: {
      "zh-TW": {
        title: "阿提米絲二號載四人繞過月球",
        description:
          "這是 1972 年後首次有人飛到月球附近。四名太空人離地球最遠時約 40 萬 6,771 公里，打破阿波羅 13 號的紀錄。",
      },
      en: {
        title: "Artemis II carries four people around the Moon",
        description:
          "They were the first to travel to the Moon since 1972. At 406,771 km (252,756 miles) from Earth, they also went farther than anyone before, passing Apollo 13's record.",
      },
    },
  },
  {
    id: "first-black-hole-image",
    date: "2019-04-10",
    source: `${WIKIPEDIA}/Event_Horizon_Telescope`,
    path: "/black-hole",
    text: {
      "zh-TW": {
        title: "人類第一張黑洞影像公布",
        description: "事件視界望遠鏡把多地的電波望遠鏡連成一體，拍到 M87 星系中心的超大質量黑洞。",
      },
      en: {
        title: "The first image of a black hole is released",
        description:
          "The Event Horizon Telescope linked radio dishes around the world to show the giant black hole at the center of the galaxy M87.",
      },
    },
  },
  {
    id: "gagarin",
    date: "1961-04-12",
    source: `${WIKIPEDIA}/Vostok_1`,
    text: {
      "zh-TW": {
        title: "加加林成為第一個進入太空的人",
        description:
          "蘇聯太空人加加林搭乘東方 1 號繞地球一圈，從發射到落地共 108 分鐘。他在七公里高空彈射，用自己的降落傘著地。",
      },
      en: {
        title: "Yuri Gagarin becomes the first human in space",
        description:
          "He circled Earth once in Vostok 1. The flight took 108 minutes from launch to landing, and he ejected 7 km (23,000 feet) up to come down on his own parachute.",
      },
    },
  },
  {
    id: "first-shuttle",
    date: "1981-04-12",
    source: `${NASA}/mission/sts-1/`,
    text: {
      "zh-TW": {
        title: "太空梭哥倫比亞號首次飛上太空",
        description: "楊恩與克里彭駕駛哥倫比亞號繞地球 37 圈，兩天後降落在加州。",
      },
      en: {
        title: "The space shuttle flies for the first time",
        description:
          "John Young and Robert Crippen took Columbia around Earth 37 times and landed in California two days later.",
      },
    },
  },
  {
    id: "apollo-13",
    date: "1970-04-14",
    source: `${WIKIPEDIA}/Apollo_13`,
    text: {
      "zh-TW": {
        title: "阿波羅 13 號的氧氣槽在途中爆炸",
        description:
          "登月因此取消，三名太空人靠登月小艇的電力與氧氣，在 4 月 17 日平安返回。爆炸時美國還是 4 月 13 日晚上。",
      },
      en: {
        title: "An oxygen tank explodes on Apollo 13",
        description:
          "The landing was called off, and the three astronauts used the lunar module as a lifeboat to get home safely on April 17. It was still the evening of April 13 in the United States.",
      },
    },
  },
  {
    id: "formosat-3",
    date: "2006-04-15",
    source: "https://www.eoportal.org/satellite-missions/formosat-3",
    text: {
      "zh-TW": {
        title: "福衛三號六顆衛星一起升空",
        description:
          "台灣與美國合作的福衛三號從加州發射，六顆衛星接收 GPS 訊號穿過大氣時的偏折，推算氣溫、氣壓與水氣，用來改進天氣預報。發射時加州還是 4 月 14 日。",
      },
      en: {
        title: "Six FORMOSAT-3 satellites launch together",
        description:
          "A joint mission of Taiwan and the United States, launched from California. The six satellites measured how GPS signals bend through the atmosphere to work out temperature, pressure and moisture for weather forecasts. It was still April 14 in California.",
      },
    },
  },
  {
    id: "salyut-1",
    date: "1971-04-19",
    source: `${WIKIPEDIA}/Salyut_1`,
    path: "/iss",
    text: {
      "zh-TW": {
        title: "第一座太空站禮炮 1 號升空",
        description: "蘇聯的禮炮 1 號只接待過一組太空人，同年 10 月重返大氣層。",
      },
      en: {
        title: "Salyut 1, the first space station, launches",
        description:
          "The Soviet station hosted a single crew and came down in October of the same year.",
      },
    },
  },
  {
    id: "aryabhata",
    date: "1975-04-19",
    source: "https://www.isro.gov.in/aryabhata_1.html",
    text: {
      "zh-TW": {
        title: "印度第一顆人造衛星阿耶波多號升空",
        description: "衛星由印度自製，以印度古代的天文學家命名，搭乘蘇聯的火箭升空。",
      },
      en: {
        title: "India's first satellite, Aryabhata, launches",
        description:
          "Built in India and named after an ancient Indian astronomer, it went up on a Soviet rocket.",
      },
    },
  },
  {
    id: "ingenuity",
    date: "2021-04-19",
    source: `${NASA_SCIENCE}/mission/mars-2020-perseverance/ingenuity-mars-helicopter/`,
    path: "/mars-landings?site=perseverance",
    text: {
      "zh-TW": {
        title: "機智號直升機在火星首次飛行",
        description:
          "這是飛行器第一次在另一顆行星上受控動力飛行。機智號原定只飛五次，最後飛了 72 次。",
      },
      en: {
        title: "The Ingenuity helicopter flies on Mars",
        description:
          "It was the first powered, controlled flight on another planet. Planned for five flights, Ingenuity went on to make 72.",
      },
    },
  },
  {
    id: "soyuz-1",
    date: "1967-04-24",
    source: `${WIKIPEDIA}/Soyuz_1`,
    text: {
      "zh-TW": {
        title: "聯合 1 號返航失事，科馬洛夫罹難",
        description:
          "太空船的主降落傘沒有打開，蘇聯太空人科馬洛夫在返回地面時罹難，是第一位在太空飛行任務中喪生的人。",
      },
      en: {
        title: "Vladimir Komarov is killed on Soyuz 1",
        description:
          "The Soviet cosmonaut died when his spacecraft's main parachute failed to open. He was the first person to lose his life during a spaceflight.",
      },
    },
  },
  {
    id: "dong-fang-hong-1",
    date: "1970-04-24",
    source: `${WIKIPEDIA}/Dong_Fang_Hong_1`,
    text: {
      "zh-TW": {
        title: "中國第一顆人造衛星東方紅一號升空",
        description: "衛星重 173 公斤，比先前各國的第一顆衛星都重，在軌道上播放樂曲〈東方紅〉。",
      },
      en: {
        title: "China launches Dong Fang Hong 1, its first satellite",
        description:
          "At 173 kg (381 lb) it was heavier than the first satellites of the four countries before it, and it broadcast the song it was named after.",
      },
    },
  },
  {
    id: "hubble-launch",
    date: "1990-04-24",
    source: `${NASA}/mission/sts-31/`,
    text: {
      "zh-TW": {
        title: "哈伯太空望遠鏡搭太空梭升空",
        description:
          "發現號太空梭隔天把它放進軌道。後來才發現主鏡的形狀有誤差，1993 年由太空人上去修正。",
      },
      en: {
        title: "The Hubble Space Telescope launches",
        description:
          "Space shuttle Discovery released it into orbit the next day. Its main mirror turned out to be slightly the wrong shape, and astronauts fixed the problem in 1993.",
      },
    },
  },
  {
    id: "taylor-wang",
    date: "1985-04-29",
    source: `${WIKIPEDIA}/Taylor_Wang`,
    text: {
      "zh-TW": {
        title: "王贛駿成為第一位上太空的華人",
        description:
          "在台灣長大的物理學家王贛駿，搭太空梭挑戰者號升空，在太空實驗室研究失重時液滴的變化。儀器一開始故障，他在太空中親手修好。",
      },
      en: {
        title: "Taylor Wang becomes the first person of Chinese origin in space",
        description:
          "Raised in Taiwan, the physicist flew on the space shuttle Challenger to study how drops of liquid behave in weightlessness. His instrument failed at first, and he repaired it in orbit.",
      },
    },
  },
  {
    id: "tianhe",
    date: "2021-04-29",
    source: `${WIKIPEDIA}/Tianhe_core_module`,
    text: {
      "zh-TW": {
        title: "天和核心艙升空，中國開始建造太空站",
        description: "天和是天宮太空站的第一個艙段，可供三名太空人居住。",
      },
      en: {
        title: "China launches the first module of its space station",
        description: "Tianhe, the core of the Tiangong station, has living quarters for three.",
      },
    },
  },
  {
    id: "shepard",
    date: "1961-05-05",
    source: `${NASA}/mission/mercury-redstone-3-freedom-7/`,
    text: {
      "zh-TW": {
        title: "雪帕德成為第一個上太空的美國人",
        description:
          "他搭乘自由 7 號飛到約 187 公里高，沒有進入軌道，整趟約 15 分鐘。這天比加加林的飛行晚 23 天。",
      },
      en: {
        title: "Alan Shepard becomes the first American in space",
        description:
          "Freedom 7 rose to about 187 km (116 miles) and came straight back down, a 15-minute flight made 23 days after Gagarin's.",
      },
    },
  },
  {
    id: "skylab-launch",
    date: "1973-05-14",
    source: `${WIKIPEDIA}/Skylab`,
    path: "/iss",
    text: {
      "zh-TW": {
        title: "美國第一座太空站天空實驗室升空",
        description:
          "先後有三組太空人進駐，合計約 24 週。1979 年它重返大氣層，碎片散落到澳洲西部。",
      },
      en: {
        title: "Skylab, the first American space station, launches",
        description:
          "Three crews lived there for a total of about 24 weeks. It fell back to Earth in 1979, scattering debris over Western Australia.",
      },
    },
  },
  {
    id: "zhurong",
    date: "2021-05-14",
    source: `${WIKIPEDIA}/Tianwen-1`,
    path: "/mars-landings?site=zhurong",
    text: {
      "zh-TW": {
        title: "祝融號降落在火星的烏托邦平原",
        description: "中國成為第二個在火星上使用探測車的國家。著陸時北京已是 5 月 15 日早上。",
      },
      en: {
        title: "China's Zhurong rover lands on Mars",
        description:
          "After it rolled onto Utopia Planitia, China became the second country to drive a rover on Mars. It was already the morning of May 15 in Beijing.",
      },
    },
  },
  {
    id: "ikaros",
    date: "2010-05-20",
    source: `${WIKIPEDIA}/IKAROS`,
    text: {
      "zh-TW": {
        title: "日本發射太陽帆太空船伊卡洛斯號",
        description:
          "它展開 14 公尺見方的薄帆，靠陽光的壓力推進，是第一艘在行星際空間做到的太空船。發射時日本已是 5 月 21 日。",
      },
      en: {
        title: "Japan launches the solar sail IKAROS",
        description:
          "It opened a sail 14 meters (46 feet) on a side and became the first spacecraft to use sunlight as its main propulsion. It was already May 21 in Japan.",
      },
    },
  },
  {
    id: "kennedy-moon-goal",
    date: "1961-05-25",
    source: `${WIKIPEDIA}/We_choose_to_go_to_the_Moon`,
    path: "/moon-landings",
    text: {
      "zh-TW": {
        title: "甘迺迪提出在 1960 年代結束前登月",
        description:
          "美國總統甘迺迪向國會提議，在 1960 年代結束前讓人登上月球並安全返回。當時美國的載人太空飛行只有 15 分鐘。",
      },
      en: {
        title: "Kennedy sets the goal of landing on the Moon",
        description:
          "He asked Congress to commit to putting a man on the Moon and bringing him back before the decade was out. The United States had 15 minutes of human spaceflight behind it.",
      },
    },
  },
  {
    id: "eddington-eclipse",
    date: "1919-05-29",
    source: `${WIKIPEDIA}/Solar_eclipse_of_May_29,_1919`,
    path: "/eclipses",
    text: {
      "zh-TW": {
        title: "日全食觀測支持愛因斯坦的廣義相對論",
        description:
          "英國的兩支隊伍分別在巴西與非洲西岸外海的普林西比島，拍攝太陽旁邊的恆星，測量星光經過太陽附近時的偏折。",
      },
      en: {
        title: "A total solar eclipse puts Einstein to the test",
        description:
          "British teams in Brazil and on the island of Príncipe photographed stars near the hidden Sun. The bending of their light supported general relativity.",
      },
    },
  },
  {
    id: "crew-dragon-demo-2",
    date: "2020-05-30",
    source: `${NASA}/news-release/nasa-astronauts-launch-from-america-in-historic-test-flight-of-spacex-crew-dragon/`,
    path: "/iss",
    text: {
      "zh-TW": {
        title: "SpaceX 的天龍號首次載太空人升空",
        description:
          "兩名太空人前往國際太空站，這是民間公司第一次載人進入軌道，也是美國本土自 2011 年以來首次。",
      },
      en: {
        title: "Crew Dragon carries astronauts for the first time",
        description:
          "SpaceX flew two NASA astronauts to the space station, the first crew sent to orbit by a private company and the first from US soil since 2011.",
      },
    },
  },
  {
    id: "change-6",
    date: "2024-06-01",
    source: `${WIKIPEDIA}/Chang%27e_6`,
    path: "/moon-landings?site=change-6",
    text: {
      "zh-TW": {
        title: "嫦娥六號降落月球背面，採集樣本",
        description:
          "它在 6 月 25 日帶回約 1.9 公斤的月壤，是人類第一次取得月球背面的樣本。著陸時北京已是 6 月 2 日。",
      },
      en: {
        title: "Chang'e 6 lands on the far side of the Moon to collect samples",
        description:
          "It brought back about 1.9 kg (4.3 lb) on June 25, the first samples ever returned from the far side. It was already June 2 in Beijing when it landed.",
      },
    },
  },
  {
    id: "venus-transit-2012",
    date: "2012-06-05",
    source: `${WIKIPEDIA}/2012_transit_of_Venus`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "本世紀最後一次金星凌日開始",
        description:
          "金星像一個小黑點從太陽前面通過，過程超過六小時。在台灣看到時是 6 月 6 日。下一次要等到 2117 年 12 月。",
      },
      en: {
        title: "The last transit of Venus this century begins",
        description:
          "Venus crossed the face of the Sun as a small black dot for more than six hours, into June 6. The next one is in December 2117.",
      },
    },
  },
  {
    id: "hayabusa-returns",
    date: "2010-06-13",
    source: `${WIKIPEDIA}/Hayabusa`,
    text: {
      "zh-TW": {
        title: "隼鳥號首次把小行星的樣本帶回地球",
        description:
          "日本的隼鳥號飛行七年後回到地球，本體在大氣層中燒毀，裝有糸川小行星微粒的返回艙降落在澳洲。",
      },
      en: {
        title: "Hayabusa brings home the first asteroid samples",
        description:
          "After seven years the Japanese probe burned up in the atmosphere, while its capsule landed in Australia with grains from the asteroid Itokawa.",
      },
    },
  },
  {
    id: "tereshkova",
    date: "1963-06-16",
    source: `${WIKIPEDIA}/Vostok_6`,
    text: {
      "zh-TW": {
        title: "泰勒斯可娃成為第一位女性太空人",
        description: "她搭乘東方 6 號，獨自在太空將近三天，繞了地球 48 圈。",
      },
      en: {
        title: "Valentina Tereshkova becomes the first woman in space",
        description: "Flying alone in Vostok 6, she orbited Earth 48 times in nearly three days.",
      },
    },
  },
  {
    id: "sally-ride",
    date: "1983-06-18",
    source: `${NASA}/mission/sts-7/`,
    text: {
      "zh-TW": {
        title: "萊德成為第一位上太空的美國女性",
        description: "她搭乘挑戰者號太空梭執行六天的任務，比泰勒斯可娃晚了 20 年。",
      },
      en: {
        title: "Sally Ride becomes the first American woman in space",
        description:
          "She flew a six-day mission on the shuttle Challenger, twenty years after Valentina Tereshkova.",
      },
    },
  },
  {
    id: "formosat-7",
    date: "2019-06-25",
    source: `${WIKIPEDIA}/COSMIC-2`,
    text: {
      "zh-TW": {
        title: "福衛七號搭獵鷹重型火箭升空",
        description:
          "接替福衛三號的六顆氣象衛星，由台灣與美國合作，從佛羅里達州發射。它們繞著低緯度飛行，加強觀測熱帶地區，對颱風預報特別有用。",
      },
      en: {
        title: "FORMOSAT-7 launches on a Falcon Heavy",
        description:
          "A joint Taiwan–US mission of six weather satellites to follow FORMOSAT-3, launched from Florida. They fly over low latitudes, adding observations of the tropics that help typhoon forecasts.",
      },
    },
  },
  {
    id: "soyuz-11",
    date: "1971-06-29",
    source: `${WIKIPEDIA}/Soyuz_11`,
    text: {
      "zh-TW": {
        title: "聯合 11 號返航時失壓，三人罹難",
        description:
          "多勃羅沃利斯基、沃爾科夫與帕察耶夫離開禮炮 1 號太空站後，座艙失去氣壓。太空船著陸時，三人已經罹難。當地時間是 6 月 30 日。",
      },
      en: {
        title: "The crew of Soyuz 11 dies returning to Earth",
        description:
          "Georgy Dobrovolsky, Vladislav Volkov and Viktor Patsayev had just left the Salyut 1 station when their cabin lost pressure. It was June 30 where they landed.",
      },
    },
  },
  {
    id: "tunguska",
    date: "1908-06-30",
    source: `${WIKIPEDIA}/Tunguska_event`,
    text: {
      "zh-TW": {
        title: "通古斯上空爆炸，大片森林倒下",
        description:
          "一般認為是一顆小行星或彗星在西伯利亞上空解體，震波推倒約 2,150 平方公里的樹木。",
      },
      en: {
        title: "An explosion over Tunguska flattens the forest",
        description:
          "Probably an asteroid or comet breaking up above Siberia, it knocked down trees across about 2,150 square km (830 square miles).",
      },
    },
  },
  {
    id: "cassini-saturn",
    date: "2004-07-01",
    source: `${WIKIPEDIA}/Cassini%E2%80%93Huygens`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "卡西尼號成為第一艘繞行土星的太空船",
        description:
          "它在 1997 年發射，抵達後環繞土星觀測了 13 年。進入軌道時，美國還是 6 月 30 日晚上。",
      },
      en: {
        title: "Cassini becomes the first spacecraft to orbit Saturn",
        description:
          "Launched in 1997, it went on to study the planet and its moons for 13 years. It was still June 30 in the United States when it arrived.",
      },
    },
  },
  {
    id: "pathfinder",
    date: "1997-07-04",
    source: `${NASA_SCIENCE}/mission/mars-pathfinder/`,
    path: "/mars-landings?site=pathfinder",
    text: {
      "zh-TW": {
        title: "火星拓荒者號帶著第一輛火星車著陸",
        description: "重約 10 公斤的旅居者號，是第一輛在地球與月球以外行駛的探測車。",
      },
      en: {
        title: "Mars Pathfinder lands with the first Mars rover",
        description:
          "Sojourner, weighing about 10 kg (23 lb), was the first rover to drive anywhere beyond Earth and the Moon.",
      },
    },
  },
  {
    id: "last-shuttle",
    date: "2011-07-08",
    source: `${NASA}/mission/sts-135/`,
    path: "/iss",
    text: {
      "zh-TW": {
        title: "亞特蘭提斯號升空，太空梭最後一次任務",
        description: "四名太空人把物資送到國際太空站，7 月 21 日降落。三十年的太空梭計畫到此結束。",
      },
      en: {
        title: "Atlantis lifts off on the last space shuttle mission",
        description:
          "Four astronauts took supplies to the International Space Station. Their landing on July 21 ended thirty years of shuttle flights.",
      },
    },
  },
  {
    id: "new-horizons-pluto",
    date: "2015-07-14",
    source: `${NASA}/news-release/nasas-three-billion-mile-journey-to-pluto-reaches-historic-encounter/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "新視野號飛掠冥王星",
        description: "它從冥王星表面上方約 1 萬 2,500 公里處飛過，是第一艘造訪冥王星的太空船。",
      },
      en: {
        title: "New Horizons flies past Pluto",
        description:
          "It passed about 12,500 km (7,800 miles) above the surface, the first spacecraft ever to visit.",
      },
    },
  },
  {
    id: "mariner-4-mars",
    date: "1965-07-15",
    source: `${NASA_SCIENCE}/mission/mariner-4/`,
    path: "/mars",
    text: {
      "zh-TW": {
        title: "水手 4 號飛掠火星，拍下第一批近照",
        description:
          "這是第一次成功飛掠火星，也是人類第一次近距離拍攝另一顆行星。當時美國還是 7 月 14 日。",
      },
      en: {
        title: "Mariner 4 takes the first close-up pictures of Mars",
        description:
          "It was the first successful flight past Mars, and the first time another planet was photographed up close. It was still July 14 in the United States.",
      },
    },
  },
  {
    id: "shoemaker-levy-9",
    date: "1994-07-16",
    source: `${WIKIPEDIA}/Comet_Shoemaker%E2%80%93Levy_9`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "蘇梅克－李維九號彗星開始撞擊木星",
        description:
          "彗星早已碎成二十多塊，一塊接一塊撞上木星，直到 7 月 22 日。這是人類第一次直接看到太陽系天體相撞。",
      },
      en: {
        title: "Comet Shoemaker–Levy 9 begins hitting Jupiter",
        description:
          "More than 20 fragments struck one after another until July 22. No one had ever watched two bodies in the solar system collide before.",
      },
    },
  },
  {
    id: "apollo-soyuz",
    date: "1975-07-17",
    source: `${WIKIPEDIA}/Apollo%E2%80%93Soyuz`,
    text: {
      "zh-TW": {
        title: "美國與蘇聯的太空船在軌道上對接",
        description:
          "阿波羅太空船與聯合 19 號對接，兩國的指揮官史塔福德與列昂諾夫在艙門口握手。這是第一次國際合作的載人任務。",
      },
      en: {
        title: "American and Soviet spacecraft dock in orbit",
        description:
          "Commanders Thomas Stafford and Alexei Leonov shook hands through the open hatch between Apollo and Soyuz. It was the first crewed mission flown by two countries.",
      },
    },
  },
  {
    id: "apollo-11-landing",
    date: "1969-07-20",
    source: `${WIKIPEDIA}/Apollo_11`,
    path: "/moon-landings?site=apollo-11",
    text: {
      "zh-TW": {
        title: "阿波羅 11 號降落月球，人類首次登月",
        description:
          "世界時 20:17，阿姆斯壯與艾德林駕駛登月小艇老鷹號降落在寧靜海，柯林斯留在軌道上。六個多小時後，阿姆斯壯踏上月面。",
      },
      en: {
        title: "Apollo 11 lands the first people on the Moon",
        description:
          "At 20:17 UTC, Neil Armstrong and Buzz Aldrin set the lunar module Eagle down in the Sea of Tranquility while Michael Collins stayed in orbit. Armstrong stepped out more than six hours later.",
      },
    },
  },
  {
    id: "viking-1",
    date: "1976-07-20",
    source: `${NASA_SCIENCE}/mission/viking-1/`,
    path: "/mars-landings?site=viking-1",
    text: {
      "zh-TW": {
        title: "維京 1 號降落火星，開始長期工作",
        description:
          "這是第一次成功的火星登陸任務，距離阿波羅 11 號登月剛好七年。它在火星上運作了六年多。",
      },
      en: {
        title: "Viking 1 lands on Mars and gets to work",
        description:
          "It was the first fully successful Mars lander, arriving seven years to the day after Apollo 11 reached the Moon, and it kept going for more than six years.",
      },
    },
  },
  {
    id: "first-step",
    date: "1969-07-21",
    source: `${WIKIPEDIA}/Apollo_11`,
    path: "/moon-landings?site=apollo-11",
    text: {
      "zh-TW": {
        title: "阿姆斯壯踏上月球",
        description:
          "時間是世界時 02:56，台灣已是上午，美國則是 7 月 20 日晚上。艾德林隨後出艙，兩人在月面活動了約兩個半小時。",
      },
      en: {
        title: "Neil Armstrong walks on the Moon",
        description:
          "He stepped onto the surface at 02:56 UTC, still the evening of July 20 in the United States. Buzz Aldrin joined him, and they stayed outside for about two and a half hours.",
      },
    },
  },
  {
    id: "eclipse-2009",
    date: "2009-07-22",
    source: `${WIKIPEDIA}/Solar_eclipse_of_July_22,_2009`,
    path: "/eclipses",
    text: {
      "zh-TW": {
        title: "本世紀最長的日全食，掃過印度到太平洋",
        description:
          "全食最長達 6 分 39 秒，要到 2132 年才會有更長的。台北看到的是日偏食，太陽被遮住約八成。",
      },
      en: {
        title: "The longest total solar eclipse of the century",
        description:
          "Totality lasted up to 6 minutes 39 seconds along a path from India across China to the Pacific. No eclipse will beat it until 2132.",
      },
    },
  },
  {
    id: "lunar-rover",
    date: "1971-07-31",
    source: `${WIKIPEDIA}/Lunar_Roving_Vehicle`,
    path: "/moon-landings?site=apollo-15",
    text: {
      "zh-TW": {
        title: "太空人首次在月球上開車",
        description: "阿波羅 15 號的史考特與艾爾文駕駛電動月球車，探索的範圍比先前走路時大得多。",
      },
      en: {
        title: "Astronauts drive on the Moon for the first time",
        description:
          "David Scott and James Irwin of Apollo 15 used a battery-powered rover to explore much farther than earlier crews could on foot.",
      },
    },
  },
  {
    id: "curiosity",
    date: "2012-08-06",
    source: `${NASA_SCIENCE}/mission/msl-curiosity/`,
    path: "/mars-landings?site=curiosity",
    text: {
      "zh-TW": {
        title: "好奇號降落在火星的蓋爾隕石坑",
        description:
          "它要調查火星過去是否適合微生物生存。著陸時，加州的控制中心還是 8 月 5 日晚上。",
      },
      en: {
        title: "Curiosity lands in Gale crater on Mars",
        description:
          "The rover's job is to find out whether Mars could once have supported microbes. It was still the evening of August 5 at mission control in California.",
      },
    },
  },
  {
    id: "eclipse-2026",
    date: "2026-08-12",
    source: `${WIKIPEDIA}/Solar_eclipse_of_August_12,_2026`,
    path: "/eclipses/total-solar-eclipse-2026-08-12",
    text: {
      "zh-TW": {
        title: "日全食通過格陵蘭、冰島與西班牙",
        description:
          "全食最長 2 分 18 秒。這是 1905 年以來，西班牙本土第一次看到日全食，不到一年後又會再有一次。",
      },
      en: {
        title: "A total solar eclipse crosses Greenland, Iceland and Spain",
        description:
          "Totality lasted up to 2 minutes 18 seconds. It was the first seen from mainland Spain since 1905, with another due there less than a year later.",
      },
    },
  },
  {
    id: "neutron-star-merger",
    date: "2017-08-17",
    source: `${WIKIPEDIA}/GW170817`,
    text: {
      "zh-TW": {
        title: "首次同時收到中子星相撞的重力波與光",
        description:
          "兩顆中子星在約 1 億 3,000 萬光年外合併。偵測到重力波之後，全球約 70 座天文臺也看到了它發出的光。",
      },
      en: {
        title: "Two neutron stars collide, seen in gravitational waves and light",
        description:
          "The merger took place about 130 million light-years away. After the waves were detected, some 70 observatories also saw its light, a first for astronomy.",
      },
    },
  },
  {
    id: "helium-discovered",
    date: "1868-08-18",
    source: `${WIKIPEDIA}/Solar_eclipse_of_August_18,_1868`,
    path: "/eclipses",
    text: {
      "zh-TW": {
        title: "天文學家在日全食時看見氦的光譜線",
        description:
          "法國天文學家讓森在印度觀測日全食，在太陽的光譜裡看到一條來歷不明的黃線，後來才知道它來自一種新元素，也就是氦。",
      },
      en: {
        title: "A total solar eclipse leads to the discovery of helium",
        description:
          "Watching from India, Pierre Janssen saw a yellow line in the Sun's spectrum that matched nothing known. It came from a new element, helium.",
      },
    },
  },
  {
    id: "belka-strelka",
    date: "1960-08-19",
    source: `${WIKIPEDIA}/Korabl-Sputnik_2`,
    text: {
      "zh-TW": {
        title: "太空犬貝爾卡與史翠卡升空",
        description: "兩隻狗隔天平安返回，是第一批進入軌道後活著回到地球的動物。",
      },
      en: {
        title: "The dogs Belka and Strelka go into orbit",
        description:
          "They came back safely the next day, the first animals to return alive from orbit.",
      },
    },
  },
  {
    id: "chandrayaan-3",
    date: "2023-08-23",
    source: `${WIKIPEDIA}/Chandrayaan-3`,
    path: "/moon-landings?site=chandrayaan-3",
    text: {
      "zh-TW": {
        title: "月船三號降落在月球南極附近",
        description: "印度成為第四個在月球軟著陸的國家，著陸地點在南緯約 69 度。",
      },
      en: {
        title: "Chandrayaan-3 lands near the Moon's south pole",
        description:
          "India became the fourth country to land softly on the Moon. The site is at about 69 degrees south.",
      },
    },
  },
  {
    id: "pluto-reclassified",
    date: "2006-08-24",
    source: `${WIKIPEDIA}/IAU_definition_of_planet`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "冥王星改列矮行星，太陽系剩八顆行星",
        description:
          "國際天文學聯合會在布拉格表決行星的定義。冥王星的軌道附近還有許多其他天體，不符合其中一項條件。",
      },
      en: {
        title: "Pluto is reclassified, leaving eight planets",
        description:
          "Astronomers meeting in Prague voted on a definition of a planet. Pluto shares its zone with many other objects, so it became a dwarf planet instead.",
      },
    },
  },
  {
    id: "proxima-b",
    date: "2016-08-24",
    source: "https://www.eso.org/public/news/eso1629/",
    path: "/exoplanets?planet=proxima-cen-b",
    text: {
      "zh-TW": {
        title: "離太陽最近的恆星旁，發現一顆行星",
        description: "比鄰星 b 離我們只有四光年多，質量和地球相近，位在可能有液態水的範圍內。",
      },
      en: {
        title: "A planet is announced around the nearest star to the Sun",
        description:
          "Proxima Centauri b is just over four light-years away, has a mass close to Earth's and orbits where liquid water might exist.",
      },
    },
  },
  {
    id: "formosat-5",
    date: "2017-08-24",
    source: "https://www.eoportal.org/satellite-missions/formosat-5",
    text: {
      "zh-TW": {
        title: "福衛五號升空，台灣首顆自主研製的遙測衛星",
        description:
          "福衛五號從美國加州搭乘獵鷹 9 號升空，用來拍攝地面影像。發射時台灣是 8 月 25 日凌晨 2:51。",
      },
      en: {
        title: "FORMOSAT-5, Taiwan's first home-grown imaging satellite, launches",
        description:
          "It flew from California on a Falcon 9 to photograph Earth's surface. In Taiwan it was 2:51 a.m. on August 25.",
      },
    },
  },
  {
    id: "voyager-2-neptune",
    date: "1989-08-25",
    source: `${NASA_SCIENCE}/mission/voyager/voyager-2/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家二號飛掠海王星",
        description:
          "它從雲頂上方約 4,800 公里處飛過，是唯一造訪過海王星的太空船。從 1977 年發射算起，花了 12 年。",
      },
      en: {
        title: "Voyager 2 flies past Neptune",
        description:
          "It skimmed about 4,800 km (2,980 miles) above the clouds, twelve years after launch. No other spacecraft has visited.",
      },
    },
  },
  {
    id: "voyager-1-interstellar",
    date: "2012-08-25",
    source: `${NASA_SCIENCE}/mission/voyager/voyager-1/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家一號進入星際空間",
        description: "它越過太陽風影響範圍的邊界，成為第一個進入星際空間的人造物體。",
      },
      en: {
        title: "Voyager 1 enters interstellar space",
        description:
          "It crossed the outer edge of the Sun's wind, the first human-made object to do so.",
      },
    },
  },
  {
    id: "roman-launch",
    date: "2026-08-30",
    source: `${WIKIPEDIA}/Nancy_Grace_Roman_Space_Telescope`,
    text: {
      "zh-TW": {
        title: "羅曼太空望遠鏡升空",
        description:
          "它的主鏡和哈伯一樣是 2.4 公尺，一次能拍的範圍卻大了約 100 倍，用來研究暗能量與系外行星。",
      },
      en: {
        title: "The Roman Space Telescope launches",
        description:
          "Its mirror is the same size as Hubble's, but each picture covers an area about 100 times larger. It is built to study dark energy and exoplanets.",
      },
    },
  },
  {
    id: "carrington-event",
    date: "1859-09-01",
    source: `${WIKIPEDIA}/Carrington_Event`,
    path: "/aurora",
    text: {
      "zh-TW": {
        title: "卡靈頓看見太陽閃焰，強烈磁暴隨後而來",
        description:
          "英國天文學家卡靈頓觀察黑子時看到一陣強光。不到一天，史上紀錄最強的地磁風暴就抵達地球，許多電報設備受損。",
      },
      en: {
        title: "Richard Carrington sees a flare on the Sun",
        description:
          "Less than a day later, the most intense geomagnetic storm on record reached Earth and damaged telegraph equipment.",
      },
    },
  },
  {
    id: "voyager-1-launch",
    date: "1977-09-05",
    source: `${NASA_SCIENCE}/mission/voyager/voyager-1/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家一號發射升空",
        description:
          "它比航海家二號晚 16 天出發，但走的路線較短，先抵達木星與土星。現在它是離地球最遠的人造物體。",
      },
      en: {
        title: "Voyager 1 launches",
        description:
          "It left 16 days after Voyager 2 but took a shorter route and reached Jupiter and Saturn first. It is now the most distant human-made object.",
      },
    },
  },
  {
    id: "luna-2",
    date: "1959-09-13",
    source: `${WIKIPEDIA}/Luna_2`,
    path: "/moon-landings",
    text: {
      "zh-TW": {
        title: "月球 2 號撞上月球，首次抵達其他天體",
        description: "蘇聯的月球 2 號是第一個碰到其他天體的人造物體。撞擊時莫斯科已是 9 月 14 日。",
      },
      en: {
        title: "Luna 2 becomes the first object to reach another world",
        description:
          "The Soviet probe hit the Moon at 21:02 UTC, making it the first human-made object to touch another celestial body. It was already September 14 in Moscow.",
      },
    },
  },
  {
    id: "first-gravitational-waves",
    date: "2015-09-14",
    source: `${WIKIPEDIA}/First_observation_of_gravitational_waves`,
    path: "/black-hole",
    text: {
      "zh-TW": {
        title: "人類首次直接偵測到重力波",
        description:
          "美國的 LIGO 收到兩個黑洞合併時產生的時空漣漪，事件發生在十多億年前。結果在隔年 2 月 11 日公布。",
      },
      en: {
        title: "Gravitational waves are detected for the first time",
        description:
          "LIGO in the United States picked up ripples from two black holes that merged more than a billion years ago. The result was announced the following February 11.",
      },
    },
  },
  {
    id: "cassini-finale",
    date: "2017-09-15",
    source: `${NASA}/news-release/nasas-cassini-spacecraft-ends-its-historic-exploration-of-saturn/`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "卡西尼號衝入土星大氣層，結束任務",
        description:
          "燃料即將用盡，任務團隊讓它在土星的大氣層中燒毀，以免日後撞上可能有生命的衛星。",
      },
      en: {
        title: "Cassini plunges into Saturn",
        description:
          "With its fuel nearly gone, the team let it burn up in the planet's atmosphere so that it could never contaminate a moon that might support life.",
      },
    },
  },
  {
    id: "neptune-discovered",
    date: "1846-09-23",
    source: `${WIKIPEDIA}/Discovery_of_Neptune`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "伽勒依照計算結果，找到了海王星",
        description:
          "法國的勒維耶從天王星軌道的偏差算出它的位置，伽勒在柏林觀測不到一小時就找到，誤差不到 1 度。當地是 9 月 24 日午夜剛過。",
      },
      en: {
        title: "Neptune is found where the mathematics said it would be",
        description:
          "Urbain Le Verrier worked out its position from Uranus's orbit. In Berlin, Johann Galle found it in under an hour, less than 1 degree away. By local time it was just after midnight on September 24.",
      },
    },
  },
  {
    id: "mangalyaan",
    date: "2014-09-24",
    source: `${WIKIPEDIA}/Mars_Orbiter_Mission`,
    path: "/mars",
    text: {
      "zh-TW": {
        title: "印度的火星軌道探測器進入火星軌道",
        description: "印度第一次嘗試就成功，是第一個抵達火星軌道的亞洲國家。",
      },
      en: {
        title: "India's Mars Orbiter Mission reaches Mars",
        description:
          "India succeeded at its first attempt and became the first Asian country to put a spacecraft in orbit around Mars.",
      },
    },
  },
  {
    id: "dart-impact",
    date: "2022-09-26",
    source: `${WIKIPEDIA}/Double_Asteroid_Redirection_Test`,
    text: {
      "zh-TW": {
        title: "DART 撞擊小行星，測試能否讓它改道",
        description:
          "NASA 的太空船撞上直徑約 160 公尺的迪莫弗斯。它繞行另一顆小行星的時間因此縮短了 32 分鐘，證明這種方法有用。",
      },
      en: {
        title: "DART hits an asteroid to see if it can be moved",
        description:
          "NASA's spacecraft struck Dimorphos, about 160 meters (530 feet) wide. Its orbit around a larger asteroid became 32 minutes shorter, so the method works.",
      },
    },
  },
  {
    id: "alouette-1",
    date: "1962-09-29",
    source: "https://www.asc-csa.gc.ca/eng/satellites/alouette.asp",
    text: {
      "zh-TW": {
        title: "加拿大第一顆衛星百靈鳥 1 號升空",
        description: "這是第一顆由美國與蘇聯以外的國家自製的衛星，用來研究電離層，運作了十年。",
      },
      en: {
        title: "Canada's first satellite, Alouette 1, launches",
        description:
          "It was the first satellite built by a country other than the United States or the Soviet Union, and it studied the ionosphere for ten years.",
      },
    },
  },
  {
    id: "nasa-opens",
    date: "1958-10-01",
    source: `${WIKIPEDIA}/NASA`,
    text: {
      "zh-TW": {
        title: "美國航太總署 NASA 開始運作",
        description:
          "NASA 接手原有的航空研究機構與約 8,000 名員工，距離史普尼克 1 號升空還不到一年。",
      },
      en: {
        title: "NASA opens its doors",
        description:
          "It took over an existing aeronautics agency and its 8,000 staff, less than a year after Sputnik 1.",
      },
    },
  },
  {
    id: "sputnik-1",
    date: "1957-10-04",
    source: `${WIKIPEDIA}/Sputnik_1`,
    text: {
      "zh-TW": {
        title: "第一顆人造衛星史普尼克 1 號升空",
        description:
          "這顆直徑 58 公分的金屬球，每 96 分鐘繞地球一圈，發送了約三週的無線電訊號。太空時代由此開始。",
      },
      en: {
        title: "Sputnik 1 becomes the first artificial satellite",
        description:
          "The metal ball, 58 cm (23 inches) across, circled Earth every 96 minutes and sent out radio signals for three weeks. The space age had begun.",
      },
    },
  },
  {
    id: "51-pegasi-b",
    date: "1995-10-06",
    source: `${WIKIPEDIA}/51_Pegasi_b`,
    path: "/exoplanets?planet=51-peg-b",
    text: {
      "zh-TW": {
        title: "首次發現繞著類太陽恆星的系外行星",
        description: "瑞士的梅爾與奎洛茲宣布發現飛馬座 51b。兩人在 2019 年因此獲得諾貝爾物理學獎。",
      },
      en: {
        title: "The first planet around a Sun-like star is announced",
        description:
          "Michel Mayor and Didier Queloz of Geneva had found 51 Pegasi b. The discovery earned them the 2019 Nobel Prize in Physics.",
      },
    },
  },
  {
    id: "luna-3",
    date: "1959-10-07",
    source: `${WIKIPEDIA}/Luna_3`,
    path: "/moon-landings",
    text: {
      "zh-TW": {
        title: "月球 3 號拍下月球背面的第一張照片",
        description:
          "蘇聯的月球 3 號在 40 分鐘內拍了 29 張，涵蓋月球背面約七成的範圍。人類這才知道月球背面的樣子。",
      },
      en: {
        title: "Luna 3 photographs the far side of the Moon",
        description:
          "In 40 minutes the Soviet probe took 29 pictures covering about 70% of a landscape no one had ever seen.",
      },
    },
  },
  {
    id: "starship-catch",
    date: "2024-10-13",
    source: `${WIKIPEDIA}/Starship_flight_test_5`,
    path: "/launches",
    text: {
      "zh-TW": {
        title: "SpaceX 首次用發射塔接住火箭推進器",
        description: "星艦第五次試飛時，超重型推進器在發射約七分鐘後飛回，由發射塔的機械臂夾住。",
      },
      en: {
        title: "SpaceX catches a returning booster with its launch tower",
        description:
          "On the fifth Starship test flight, the Super Heavy booster flew back about seven minutes after liftoff and was grabbed by the tower's mechanical arms.",
      },
    },
  },
  {
    id: "shenzhou-5",
    date: "2003-10-15",
    source: `${WIKIPEDIA}/Shenzhou_5`,
    text: {
      "zh-TW": {
        title: "楊利偉升空，中國首次載人太空飛行",
        description:
          "神舟五號在 21 小時裡繞地球 14 圈。中國成為繼蘇聯與美國之後，第三個自行把人送上太空的國家。",
      },
      en: {
        title: "Yang Liwei flies China's first crewed mission",
        description:
          "Shenzhou 5 circled Earth 14 times in 21 hours. China became the third country to send a person into space on its own.",
      },
    },
  },
  {
    id: "oumuamua",
    date: "2017-10-19",
    source: `${NASA_SCIENCE}/solar-system/comets/oumuamua/`,
    text: {
      "zh-TW": {
        title: "發現第一個來自太陽系外的天體",
        description: "夏威夷的望遠鏡發現斥候星（ʻOumuamua）時，它已經繞過太陽，正要離開太陽系。",
      },
      en: {
        title: "The first visitor from another star system is discovered",
        description:
          "By the time a telescope in Hawaii spotted ʻOumuamua, it had already rounded the Sun and was on its way out.",
      },
    },
  },
  {
    id: "mmx-launch",
    date: "2026-10-19",
    source: `${WIKIPEDIA}/Martian_Moons_eXploration`,
    path: "/mars",
    text: {
      "zh-TW": {
        title: "日本發射火星衛星探測器 MMX",
        description:
          "它的目標是從火衛一採集樣本，預定 2031 年帶回地球。發射時日本已是 10 月 20 日清晨。",
      },
      en: {
        title: "Japan launches MMX to the moons of Mars",
        description:
          "It aims to collect a sample from Phobos and bring it back in 2031. It was already early morning on October 20 in Japan.",
      },
    },
  },
  {
    id: "venera-9",
    date: "1975-10-22",
    source: `${WIKIPEDIA}/Venera_9`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "金星 9 號傳回另一顆行星地面的照片",
        description:
          "蘇聯的登陸艇在金星表面工作了 53 分鐘，拍到散落的岩塊。這是第一張在其他行星表面拍攝的影像。",
      },
      en: {
        title: "Venera 9 sends the first picture from the surface of another planet",
        description:
          "The Soviet lander lasted 53 minutes on Venus and showed a plain scattered with rocks.",
      },
    },
  },
  {
    id: "first-photo-from-space",
    date: "1946-10-24",
    source: `${WIKIPEDIA}/V-2_No._13`,
    text: {
      "zh-TW": {
        title: "V-2 火箭首次從太空拍下地球",
        description: "火箭從美國新墨西哥州發射，飛到約 105 公里高，機上的電影攝影機沿途拍攝。",
      },
      en: {
        title: "A V-2 rocket takes the first photograph of Earth from space",
        description:
          "Launched in New Mexico, it climbed to about 105 km (65 miles) with a film camera on board.",
      },
    },
  },
  {
    id: "expedition-1",
    date: "2000-11-02",
    source: `${WIKIPEDIA}/Expedition_1`,
    path: "/iss",
    text: {
      "zh-TW": {
        title: "第一批太空人進駐國際太空站",
        description:
          "美國的薛普德與俄羅斯的吉德津科、克里卡列夫抵達，住了 136 天。從這天起，太空站一直有人。",
      },
      en: {
        title: "The first crew moves into the International Space Station",
        description:
          "Bill Shepherd, Yuri Gidzenko and Sergei Krikalev stayed for 136 days. There have been people on board ever since.",
      },
    },
  },
  {
    id: "laika",
    date: "1957-11-03",
    source: `${WIKIPEDIA}/Sputnik_2`,
    text: {
      "zh-TW": {
        title: "太空犬萊卡搭史普尼克 2 號進入軌道",
        description:
          "萊卡是第一隻繞行地球的動物。當時還沒有讓太空船返回的方法，牠在升空幾小時後因艙內過熱死亡，這件事到 2002 年才公開。",
      },
      en: {
        title: "The dog Laika orbits Earth on Sputnik 2",
        description:
          "She was the first animal in orbit. There was no way to bring her back, and she died of overheating within hours, a fact not made public until 2002.",
      },
    },
  },
  {
    id: "philae",
    date: "2014-11-12",
    source: `${WIKIPEDIA}/Philae_(spacecraft)`,
    text: {
      "zh-TW": {
        title: "菲萊號首次降落在彗星上",
        description:
          "歐洲的羅塞塔號飛行十年後，把菲萊號送到楚留莫夫－格拉希門克彗星。它彈跳了兩次才停下，電池用了兩天多。",
      },
      en: {
        title: "Philae makes the first landing on a comet",
        description:
          "Europe's Rosetta had carried it for ten years to comet 67P. Philae bounced twice before coming to rest and ran on its battery for just over two days.",
      },
    },
  },
  {
    id: "mariner-9-mars",
    date: "1971-11-14",
    source: `${NASA_SCIENCE}/mission/mariner-9/`,
    path: "/mars",
    text: {
      "zh-TW": {
        title: "水手 9 號進入火星軌道",
        description:
          "它是第一艘繞行其他行星的太空船。等全球沙塵暴平息後，它繪製火星地圖，拍到巨大的火山與乾涸的河谷。當時美國東部還是 11 月 13 日晚上。",
      },
      en: {
        title: "Mariner 9 goes into orbit around Mars",
        description:
          "It was the first spacecraft to orbit another planet. Once a global dust storm had cleared, it mapped giant volcanoes and dried-up river valleys. It was still the evening of November 13 on the US East Coast.",
      },
    },
  },
  {
    id: "lunokhod-1",
    date: "1970-11-17",
    source: `${WIKIPEDIA}/Lunokhod_1`,
    path: "/moon-landings?site=luna-17",
    text: {
      "zh-TW": {
        title: "月球車 1 號開始在月面行駛",
        description:
          "這輛蘇聯的無人車，是第一輛在地球以外行駛的車。原定工作三個月，最後運作了十個多月，走了 10.5 公里。",
      },
      en: {
        title: "Lunokhod 1 rolls onto the Moon",
        description:
          "The Soviet robot was the first rover to drive on another world. Built to last three months, it ran for more than ten and covered 10.5 km (6.5 miles).",
      },
    },
  },
  {
    id: "voyager-1-light-day",
    date: "2026-11-18",
    source: `${NASA}/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "航海家一號離地球達到一光日",
        description:
          "光也要走整整一天，才到得了約 259 億公里外的航海家一號。它是第一個飛到這麼遠的太空船。",
      },
      en: {
        title: "Voyager 1 reaches one light-day from Earth",
        description:
          "At about 25.9 billion km (16.1 billion miles), even light needs a full day to get there. No other spacecraft has gone so far.",
      },
    },
  },
  {
    id: "bepicolombo-mercury",
    date: "2026-11-21",
    source: `${WIKIPEDIA}/BepiColombo`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "貝皮可倫坡號進入水星軌道",
        description:
          "歐洲與日本合作的這項任務飛了八年。它是第二項繞行水星的任務，兩艘軌道器在 12 月 9 日分開。",
      },
      en: {
        title: "BepiColombo goes into orbit around Mercury",
        description:
          "The European and Japanese mission had been traveling for eight years. It is only the second to orbit Mercury, and its two orbiters separated on December 9.",
      },
    },
  },
  {
    id: "asterix",
    date: "1965-11-26",
    source: `${WIKIPEDIA}/Asterix_(satellite)`,
    text: {
      "zh-TW": {
        title: "法國第一顆人造衛星 Astérix 升空",
        description: "法國成為繼蘇聯與美國之後，第三個用自己的火箭發射衛星的國家。",
      },
      en: {
        title: "France launches Astérix, its first satellite",
        description:
          "France became the third country, after the Soviet Union and the United States, to put a satellite into orbit on its own rocket.",
      },
    },
  },
  {
    id: "first-pulsar",
    date: "1967-11-28",
    source: `${WIKIPEDIA}/PSR_B1919%2B21`,
    text: {
      "zh-TW": {
        title: "貝爾發現第一顆脈衝星",
        description:
          "劍橋大學研究生貝爾注意到每 1.3 秒重複一次的電波，規律得讓團隊一度戲稱為「小綠人」。它其實是快速自轉的中子星。",
      },
      en: {
        title: "Jocelyn Bell discovers the first pulsar",
        description:
          "The Cambridge graduate student noticed radio pulses every 1.3 seconds, so regular that the team jokingly called them little green men. They came from a spinning neutron star.",
      },
    },
  },
  {
    id: "formosat-8a",
    date: "2025-11-28",
    source: `${WIKIPEDIA}/Formosat-8`,
    text: {
      "zh-TW": {
        title: "福衛八號首顆衛星「齊柏林」升空",
        description:
          "衛星以紀錄片導演齊柏林命名，從美國加州發射。福衛八號預計共有八顆衛星。發射時台灣是 11 月 29 日。",
      },
      en: {
        title: "The first FORMOSAT-8 satellite launches",
        description:
          "Taiwan named it after Chi Po-lin, who filmed the island from the air. Eight satellites are planned. It was November 29 in Taiwan when it left California.",
      },
    },
  },
  {
    id: "hodges-meteorite",
    date: "1954-11-30",
    source: `${WIKIPEDIA}/Hodges_meteorite`,
    text: {
      "zh-TW": {
        title: "隕石穿過屋頂，打中一名美國婦人",
        description:
          "阿拉巴馬州的安．霍奇斯在家中被隕石碎塊擊中，身上留下大片瘀青。她是第一位有紀錄可查、被隕石打中而生還的人。",
      },
      en: {
        title: "A meteorite crashes through a roof and hits a woman",
        description:
          "Ann Hodges was at home in Alabama when it bounced off her radio and struck her. Badly bruised, she is the first person documented to have been hit and survived.",
      },
    },
  },
  {
    id: "pioneer-10-jupiter",
    date: "1973-12-04",
    source: `${NASA_SCIENCE}/mission/pioneer-10/`,
    path: "/probes",
    text: {
      "zh-TW": {
        title: "先鋒十號首次飛掠木星",
        description:
          "它在世界時 02:26 離木星最近，是第一艘穿越小行星帶、抵達木星的太空船。當時美國還是 12 月 3 日。",
      },
      en: {
        title: "Pioneer 10 makes the first visit to Jupiter",
        description:
          "It came closest at 02:26 UTC, while it was still December 3 in the United States. It was also the first spacecraft to cross the asteroid belt.",
      },
    },
  },
  {
    id: "hayabusa2-returns",
    date: "2020-12-05",
    source: `${WIKIPEDIA}/Hayabusa2`,
    text: {
      "zh-TW": {
        title: "隼鳥 2 號把龍宮小行星的樣本送回地球",
        description:
          "返回艙降落在澳洲，裡面有約 5.4 公克的樣本。當地與日本都已是 12 月 6 日。隼鳥 2 號則繼續飛往下一個目標。",
      },
      en: {
        title: "Hayabusa2 delivers samples of the asteroid Ryugu",
        description:
          "The capsule came down in Australia with about 5.4 grams (0.2 oz) of material, on December 6 local time. The Japanese probe itself flew on to a new target.",
      },
    },
  },
  {
    id: "blue-marble",
    date: "1972-12-07",
    source: `${WIKIPEDIA}/The_Blue_Marble`,
    text: {
      "zh-TW": {
        title: "阿波羅 17 號拍下「藍色彈珠」",
        description: "太空人在前往月球的路上，從約 2 萬 9,400 公里外拍下幾乎整面受光的地球。",
      },
      en: {
        title: "Apollo 17 takes the Blue Marble photograph",
        description:
          "On their way to the Moon, the crew pictured an almost fully lit Earth from about 29,400 km (18,300 miles) away.",
      },
    },
  },
  {
    id: "galileo-jupiter",
    date: "1995-12-07",
    source: `${NASA_SCIENCE}/mission/galileo/`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "伽利略號抵達木星",
        description:
          "它是第一艘繞行木星的太空船。它放出的探測器在同一天衝進木星大氣層，也是史上第一次。",
      },
      en: {
        title: "Galileo arrives at Jupiter",
        description:
          "It was the first spacecraft to orbit the planet. A probe it had released entered Jupiter's atmosphere the same day, another first.",
      },
    },
  },
  {
    id: "last-moon-departure",
    date: "1972-12-14",
    source: `${WIKIPEDIA}/Apollo_17`,
    path: "/moon-landings?site=apollo-17",
    text: {
      "zh-TW": {
        title: "阿波羅 17 號離開月球，此後無人登月",
        description:
          "塞爾南與施密特在月面待了三天，世界時 22:54 起飛。從那之後，還沒有人再踏上月球。",
      },
      en: {
        title: "Apollo 17 leaves the Moon",
        description:
          "Gene Cernan and Harrison Schmitt lifted off at 22:54 UTC after three days on the surface. No one has walked there since.",
      },
    },
  },
  {
    id: "venera-7",
    date: "1970-12-15",
    source: `${WIKIPEDIA}/Venera_7`,
    path: "/planets",
    text: {
      "zh-TW": {
        title: "金星 7 號首次在其他行星上軟著陸",
        description: "蘇聯的登陸艇在金星高溫高壓的表面上，傳回第一筆從其他行星地面發出的資料。",
      },
      en: {
        title: "Venera 7 makes the first soft landing on another planet",
        description:
          "From the crushing heat of Venus, the Soviet lander sent back the first data ever transmitted from the surface of another planet.",
      },
    },
  },
  {
    id: "first-booster-landing",
    date: "2015-12-22",
    source: `${WIKIPEDIA}/Falcon_9_flight_20`,
    path: "/launches",
    text: {
      "zh-TW": {
        title: "獵鷹 9 號送衛星入軌後，首次飛回降落",
        description:
          "SpaceX 的第一節火箭直立降落在佛羅里達州，離發射不到十分鐘。當地還是 12 月 21 日晚上。",
      },
      en: {
        title: "A Falcon 9 booster flies back and lands for the first time",
        description:
          "After sending satellites toward orbit, SpaceX's first stage returned to stand upright in Florida less than ten minutes after liftoff. It was still the evening of December 21 there.",
      },
    },
  },
  {
    id: "apollo-8-earthrise",
    date: "1968-12-24",
    source: `${NASA}/mission/apollo-8/`,
    path: "/moon",
    text: {
      "zh-TW": {
        title: "阿波羅 8 號繞行月球，拍下「地出」",
        description:
          "鮑曼、洛弗爾與安德斯是第一批抵達月球軌道的人。安德斯拍到地球從月球地平線上升起的照片。",
      },
      en: {
        title: "Apollo 8 orbits the Moon and photographs Earthrise",
        description:
          "Frank Borman, Jim Lovell and Bill Anders were the first people to reach the Moon. Anders took the picture of Earth rising above its horizon.",
      },
    },
  },
  {
    id: "parker-closest",
    date: "2024-12-24",
    source: `${NASA_SCIENCE}/science-research/heliophysics/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/`,
    text: {
      "zh-TW": {
        title: "派克號飛到離太陽最近的地方",
        description:
          "它從太陽表面上方約 610 萬公里處掠過，時速約 69 萬公里。太空船飛得這麼近、這麼快，都是第一次。",
      },
      en: {
        title: "The Parker Solar Probe makes its closest pass to the Sun",
        description:
          "It flew 6.1 million km (3.8 million miles) above the surface at about 690,000 km/h (430,000 mph), closer and faster than any spacecraft before it.",
      },
    },
  },
  {
    id: "halley-returns",
    date: "1758-12-25",
    source: `${WIKIPEDIA}/Halley%27s_Comet`,
    text: {
      "zh-TW": {
        title: "哈雷彗星如預測回歸，由農夫先看到",
        description:
          "哈雷推算這顆彗星會在 1758 年再次出現。他過世 16 年後，德國的農夫兼業餘天文家帕利奇在這晚看見了它。",
      },
      en: {
        title: "Halley's Comet returns as predicted",
        description:
          "Edmond Halley had worked out that it would be back in 1758. Sixteen years after his death, the German farmer and amateur astronomer Johann Palitzsch was the first to see it.",
      },
    },
  },
  {
    id: "webb-launch",
    date: "2021-12-25",
    source: `${NASA_SCIENCE}/mission/webb/`,
    text: {
      "zh-TW": {
        title: "韋伯太空望遠鏡升空",
        description:
          "亞利安 5 號火箭從法屬圭亞那發射，把它送往離地球約 150 萬公里的位置，用紅外線觀察早期的宇宙。",
      },
      en: {
        title: "The James Webb Space Telescope launches",
        description:
          "An Ariane 5 rocket from French Guiana sent it to a spot about 1.5 million km (930,000 miles) from Earth, where it studies the early universe in infrared light.",
      },
    },
  },
];
