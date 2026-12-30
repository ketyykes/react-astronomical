// 認星座的入門：四季的大三角與值得看的星雲星團，星座列表與各星座頁共用
export default {
  patterns: {
    title: "先從大三角開始認",
    note: "時刻與方向以{{city}}{{night}}為準，月份以晚上 9 點為準，沒有算進雲量。大三角由亮星組成，秋季四邊形的星比較暗。",
    stars: "組成的星",
    tonight: "{{time}} 最適合看，在{{direction}}方，仰角約 {{altitude}} 度。",
    tonightOverhead: "{{time}} 最適合看，幾乎在頭頂。",
    later: "{{night}}看不到，下一個適合的月份是 {{month}}。",
    hidden: "在{{city}}看不到完整的圖形。",
    names: {
      "winter-triangle": "冬季大三角",
      "spring-triangle": "春季大三角",
      "summer-triangle": "夏季大三角",
      "autumn-square": "秋季四邊形",
    },
    about:
      "它們不是星座，而是用幾個星座的亮星連成的<nasa>星群</nasa>。季節以北半球為準，南半球相反。春季大三角有兩種說法，也有人用獅子座的軒轅十四代替五帝座一。",
  },
  objects: {
    title: "{{name}}裡值得看的天體",
    note: "星雲、星團與星系多半很暗，最好到沒有光害、沒有月光的地方看。望遠鏡裡多半是灰白色，不會像照片那麼鮮豔。",
    distance: "距離約 {{distance}} 光年。",
    source: "NASA 的介紹",
    view: {
      eye: "夠暗的地方肉眼就看得到。",
      binoculars: "建議用雙筒望遠鏡。",
      telescope: "要用天文望遠鏡。",
    },
    tonight: {
      title: "{{night}}有哪些星雲與星團可以看？",
      note: "{{night}}在{{city}}升到仰角 30 度以上的星雲、星團與星系，由容易到難，肉眼、雙筒望遠鏡與天文望遠鏡最多各列兩個。多半很暗，最好到沒有光害、沒有月光的地方看。",
      highest: "{{time}} 最高，在{{direction}}方，仰角約 {{altitude}} 度。",
      highestOverhead: "{{time}} 最高，幾乎在頭頂。",
    },
    items: {
      "andromeda-galaxy": {
        name: "仙女座星系（M31）",
        text: "肉眼看得到的最遠天體之一，在夠暗的地方像一小片霧。",
      },
      "orion-nebula": { name: "獵戶座大星雲（M42）", text: "在獵人腰帶的下方，恆星正在裡面誕生。" },
      pleiades: {
        name: "昴宿星團（M45，七姊妹）",
        text: "像一把很小的勺子，光害不重的市區有時也看得到。",
      },
      beehive: {
        name: "鬼宿星團（M44，蜂巢星團）",
        text: "肉眼看是一團模糊的光，雙筒望遠鏡裡散成大約二十顆星。",
      },
      "double-cluster": {
        name: "英仙座雙星團（NGC 869、884）",
        text: "兩個星團並排，雙筒望遠鏡能把它們分開。",
      },
      "ptolemy-cluster": {
        name: "托勒密星團（M7）",
        text: "就在天蠍的尾巴旁邊，雙筒望遠鏡看更漂亮。",
      },
      "omega-centauri": {
        name: "半人馬座 ω 星團（NGC 5139）",
        text: "全天最亮的球狀星團，看起來像一顆模糊的星。",
      },
      "carina-nebula": {
        name: "船底座星雲（NGC 3372）",
        text: "比獵戶座大星雲更大，在南半球很容易看到。",
      },
      "jewel-box": {
        name: "珠寶盒星團（NGC 4755）",
        text: "肉眼看像一顆星，雙筒望遠鏡能分出其中幾顆。",
      },
      "47-tucanae": {
        name: "杜鵑座 47（NGC 104）",
        text: "全天第二亮的球狀星團，在小麥哲倫雲旁邊。",
      },
      "tarantula-nebula": {
        name: "蜘蛛星雲（NGC 2070）",
        text: "在大麥哲倫雲裡，也就是另一個星系的星雲。",
      },
      "hercules-cluster": {
        name: "武仙座球狀星團（M13）",
        text: "北半球最亮的球狀星團之一，由十萬顆以上的恆星聚成一球。",
      },
      "lagoon-nebula": {
        name: "礁湖星雲（M8）",
        text: "在銀河最亮的一段旁邊，夠暗的地方肉眼勉強看得到。",
      },
      m22: {
        name: "人馬座球狀星團（M22）",
        text: "離人馬座的茶壺蓋不遠，是最早被發現的球狀星團之一。",
      },
      "wild-duck": { name: "野鴨星團（M11）", text: "雙筒望遠鏡裡是一小片三角形的光。" },
      m35: {
        name: "雙子座疏散星團（M35）",
        text: "在雙子的腳邊，非常暗的地方肉眼看得到一團模糊的光。",
      },
      "bodes-galaxy": {
        name: "波德星系（M81）",
        text: "雙筒望遠鏡裡是一小片微弱的光，旁邊還有另一個星系 M82。",
      },
      m4: { name: "天蠍座球狀星團（M4）", text: "就在紅色的心宿二旁邊，很好找。" },
      "dumbbell-nebula": { name: "啞鈴星雲（M27）", text: "類似太陽的恆星在生命末期拋出的氣體。" },
      "ring-nebula": {
        name: "環狀星雲（M57）",
        text: "也是恆星拋出的氣體，中型望遠鏡看得出是一個小圈。",
      },
      "whirlpool-galaxy": {
        name: "渦狀星系（M51）",
        text: "正對著我們的螺旋星系，在北斗七星的斗柄末端附近。",
      },
      "sombrero-galaxy": {
        name: "草帽星系（M104）",
        text: "從側面看的星系，中間有一道黑色的塵埃帶。",
      },
    },
  },
};
