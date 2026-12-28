export default {
  meta: {
    title: "極光預報：Kp 指數、機率地圖與未來三晚",
    description:
      "現在的地磁活動、接下來三天每 3 小時的 Kp 指數、南北半球的極光機率地圖，以及黃刀鎮、費爾班克斯、冰島、特羅姆瑟等地未來三晚的天黑時段與月光，並附 27 天展望。整理自 NOAA 的資料。",
  },
  places: {
    yellowknife: "黃刀鎮",
    fairbanks: "費爾班克斯",
    reykjavik: "雷克雅維克",
    tromso: "特羅姆瑟",
    abisko: "阿比斯庫",
    rovaniemi: "羅瓦涅米",
    queenstown: "皇后鎮",
    hobart: "荷巴特",
  },
  // NOAA 的磁暴等級
  stormScales: {
    G1: "輕微磁暴",
    G2: "中等磁暴",
    G3: "強烈磁暴",
    G4: "嚴重磁暴",
    G5: "極端磁暴",
  },
};
