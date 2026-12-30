import type { FutureMissionId } from "@/lib/missions/future-missions";

export default {
  title: {
    moon: "接下來誰要去月球？",
    mars: "接下來誰要去火星？",
    probes: "接下來幾年的深空任務",
    launches: "未來幾年的重要任務",
  },
  note: "只列重點。時間是各單位公布的目標，太空任務常常延期。{{date}}查證。",
  source: "來源",
  more: {
    moon: "更多去月球的任務",
    mars: "更多去火星的任務",
    probes: "更多深空任務",
  },
  // 因為取消或時間不確定而沒有列出的
  omitted: {
    mars: "NASA 和歐洲原本要把毅力號收集的樣本帶回地球，這項<msr>計畫已經取消</msr>。",
    probes: "NASA 的兩個金星任務 DAVINCI 和 VERITAS，官方頁面沒有寫發射日期，所以沒有列出。",
  },
  missions: {
    "griffin-1": {
      name: "Griffin-1",
      when: "2027年初",
      text: "美國的商業登陸器，載月球車和貨物到南極附近。",
    },
    "im-3": {
      name: "IM-3",
      when: "2027年初",
      text: "美國 Intuitive Machines 的登陸器，到月球正面的 Reiner Gamma，那裡有亮色的漩渦狀花紋。",
    },
    "blue-moon-mk1": {
      name: "藍月登陸器首次飛行",
      when: "2027年初",
      text: "Blue Origin 第一次登月，不載人，為之後的載人登月艙鋪路。",
    },
    "change-7": {
      name: "嫦娥七號",
      when: "2027年",
      text: "中國，到月球南極找水冰。原訂 2026 年 8 月，官方說不滿足發射條件而延後。",
    },
    "blue-ghost-2": {
      name: "藍鬼二號",
      when: "2027年",
      text: "美國 Firefly 第二次登月，目標是月球背面。",
    },
    "lanyue-1": {
      name: "攬月一號",
      when: "2027年",
      text: "中國載人登陸器的無人試驗，會登陸月面再起飛。",
    },
    "artemis-iii": {
      name: "阿提米絲三號",
      when: "最早 2027年6月",
      text: "NASA 和歐洲，四名太空人在地球軌道上練習和登月艙對接，這次不登月。",
    },
    "artemis-iv": {
      name: "阿提米絲四號",
      when: "2028年初",
      text: "NASA，1972 年以後第一次載人登月，目標是南極附近。",
    },
    "artemis-v": {
      name: "阿提米絲五號",
      when: "2028年底前",
      text: "NASA 第二次載人登月，開始建造月球基地。",
    },
    "chandrayaan-4": {
      name: "月船四號",
      when: "2028年",
      text: "印度，第一次把月球樣本帶回地球。",
    },
    lupex: {
      name: "LUPEX",
      when: "2028年度以後",
      text: "日本的火箭和探測車、印度的登陸器，到極區鑽探找水。日本的年度從 4 月開始。",
    },
    "change-8": {
      name: "嫦娥八號",
      when: "2029年前後",
      text: "中國，和嫦娥七號搭配，試驗用月球的材料製造東西。",
    },
    "china-crewed-lunar": {
      name: "中國首次載人登月",
      when: "2030年前",
      text: "兩枚火箭分別送出登陸器和太空船，在月球軌道會合後，兩人登月。",
    },
    "tianwen-3": {
      name: "天問三號",
      when: "2028年前後",
      text: "中國，採集火星樣本，2031 年前後送回地球。",
    },
    "rosalind-franklin": {
      name: "羅莎琳．富蘭克林號",
      when: "最早 2028年底",
      text: "歐洲第一輛火星車，往地下鑽，找生命的痕跡。",
    },
    "sr-1-freedom": {
      name: "SR-1 自由號",
      when: "2028年底",
      text: "NASA，在太空中測試核反應爐供電的太空船，帶三架小直升機去火星。2026 年才宣布，時程很趕。",
    },
    bepicolombo: {
      name: "貝皮可倫坡號",
      when: "2027年4月",
      text: "歐洲和日本，2026 年 11 月已進入水星軌道，2027 年 4 月開始科學觀測。",
    },
    plato: {
      name: "柏拉圖號",
      when: "2027年4月",
      text: "歐洲，用 26 台相機找類似地球的系外行星。",
    },
    "neo-surveyor": {
      name: "近地天體巡天望遠鏡",
      when: "最早 2027年9月",
      text: "NASA，用紅外線找可能威脅地球的小行星。",
    },
    dragonfly: {
      name: "蜻蜓號",
      when: "最早 2028年7月",
      text: "NASA，飛到土星的衛星泰坦，用旋翼在各地起降，2034 年底抵達。",
    },
    "comet-interceptor": {
      name: "彗星攔截者",
      when: "2028 或 2029年",
      text: "歐洲和日本，先在太空等，等到合適的彗星再出發。",
    },
    juice: {
      name: "木星冰月探測器",
      when: "2029年1月",
      text: "歐洲，最後一次飛掠地球加速，2031 年 7 月抵達木星。",
    },
    psyche: {
      name: "靈神星號",
      when: "2029年8月",
      text: "NASA，抵達富含金屬的小行星靈神星。",
    },
    "europa-clipper": {
      name: "歐羅巴快船",
      when: "2030年4月",
      text: "NASA，抵達木星，調查木衛二冰層下的海洋。",
    },
    "haven-1": {
      name: "避風港一號",
      when: "2027年",
      text: "美國 Vast 公司，預計是第一座商業太空站。",
    },
    lucy: {
      name: "露西號",
      when: "2027年8月12日",
      text: "NASA，飛掠木星軌道上的小行星 Eurybates，是第一次造訪特洛伊小行星；9 月 15 日再飛掠下一顆。日期是台灣時間。",
    },
    ramses: {
      name: "Ramses",
      when: "2028年4月",
      text: "歐洲和日本，在小行星阿波菲斯 2029 年掠過地球前趕到，陪它一起飛。",
    },
    "osiris-apex": {
      name: "OSIRIS-APEX",
      when: "2029年6月",
      text: "NASA，抵達剛掠過地球的阿波菲斯，看它有什麼改變。",
    },
    viper: {
      name: "VIPER",
      when: "2027年底",
      text: "NASA 的月球車，由藍月登陸器送到南極，尋找水冰。計畫一度取消，後來恢復。",
    },
  } satisfies Record<FutureMissionId, { name: string; when: string; text: string }>,
};
