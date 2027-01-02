export default {
  title: "離開市區，星星多多少",
  answer:
    "同一片天空，在市中心大約只看得到 {{city}} 顆星；到了光害很少的深山，大約看得到 {{mountain}} 顆，銀河也會出現。",
  still: "同一片天空，由左到右是市區、市郊、小鎮和深山。",
  stars: "大約 {{stars}} 顆星",
  faintest: "最暗看得到 {{faintest}} 等星",
  levels: {
    city: { name: "市區", milkyWay: "看不到銀河，只有月亮、行星和比較亮的星。" },
    suburb: { name: "市郊", milkyWay: "整片天空是淺灰色，幾乎看不到銀河。" },
    town: { name: "小鎮", milkyWay: "頭頂的銀河很淡，靠近地平線就看不到。" },
    mountain: { name: "深山", milkyWay: "銀河很清楚，看得出明暗的變化。" },
  },
  near: "接近{{place}}",
  play: "播放",
  pause: "暫停",
  slider: "光害由多到少",
  note: "以 7 月初的新月、晚上 10 點半從台灣中部朝南看為例。四種地方是<bortle>波特爾光害分級</bortle>第 9、7、5、3 級的例子，名稱由本站取，和分級表不完全相同。星數由<catalog>恆星星表</catalog>計算，只算當時在地平線上的星，也算進大氣讓星變暗的程度；這是晴朗、眼力好又適應黑暗時的數字，多數人看到的比較少。樓房、山和天空的亮度是示意，沒有畫月亮和行星；銀河取自 <nasa>NASA 的恆星地圖</nasa>，調得比肉眼看到的亮，顏色也比較明顯。",
};
