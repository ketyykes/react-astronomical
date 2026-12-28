export default {
  meta: {
    title: "給開發者與 AI｜天文資料 API、Markdown 與 MCP",
    description:
      "免金鑰取得今晚天空、日月食、流星雨、月相、行星、太空站過境、火箭發射、深空探測器與火星的資料。附 JSON API、Markdown、MCP 與行事曆訂閱的範例，可以直接複製使用。",
  },
  title: "給開發者與 AI",
  intro:
    "本站的天文資料都可以讓你的程式或 AI 代理直接讀取。不需要金鑰，也不必註冊，複製下面的範例就能用。",
  copy: {
    idle: "複製",
    copied: "已複製",
    failed: "複製失敗",
  },
  api: {
    note: "適合寫程式的人。只能讀取，也可以在瀏覽器裡從其他網域請求。",
    request: "用 curl 取得今晚天空",
    response: "回應節錄",
  },
  endpoints: {
    title: "端點",
    openapi:
      "完整的欄位說明在 <openapi>OpenAPI 文件</openapi>，可以匯入 API 工具或用來產生程式碼。",
    parameters: "參數：",
    page: "網頁：",
    // 鍵值是 API 資源的代稱，每一種都要有
    descriptions: {
      tonight: "今晚的日落、天黑與日出時刻、月相，以及看得到的行星。",
      events:
        "接下來看得到的天象，依時間排列，包含日月食、流星雨、滿月、行星相合、火星衝、木星衝與土星衝。",
      eclipses: "下一次看得到的日食與月食，以及未來 10 年每一次日月食在該城市的可見情形。",
      "meteor-showers": "13 場主要流星雨的下一次極大、最佳觀賞時段、每小時顆數與月光影響。",
      moon: "月亮現在的相位、距離與月出月落，接下來的朔望與上下弦，以及一個月的月相月曆。",
      planets:
        "今晚七顆行星看得到的時段、方位、仰角、亮度與器材，以及未來 12 個月的行星衝、大距與相合和當地能否看到。",
      "solar-system":
        "八大行星在 1900 到 2100 年任何一天的日心黃經、與太陽和地球的距離，以及光走到地球的時間。",
      iss: "未來 7 天肉眼看得到的國際太空站過境，包含時刻、方位與仰角，以及太空站現在的位置。回應可能是 5 分鐘內的快取，位置請以 currentPosition.asOf 的時刻為準。",
      launches: "全球接下來的火箭發射，包含時間、火箭、任務與發射場。",
      probes: "航海家、先鋒與新視野號現在的距離、訊號時間與速度。",
      mars: "火星現在的距離與亮度，以及接下來的火星衝與出發窗口。",
      birthday:
        "某個生日那晚的星空：月相、看得到的行星與太陽所在的星座，還有在七顆行星上的年齡和生日星。一定要給 date。",
    },
  },
  parameters: {
    title: "參數",
    note: "除了 birthday 的 date，都可以省略。寫錯名稱或代碼時會回傳 400，不會改用預設值。",
    // 鍵值是 API 參數的名稱，每一種都要有
    descriptions: {
      city: "觀測城市，預設 taipei。可用的代碼有 {{cities}}。發射、探測器與火星的資料不分城市。",
      lang: "名稱與引用網頁的語言，可用 zh-TW（預設）或 en。",
      limit: "要列出幾項天象，1 到 20，預設 5。",
      month: "月曆的月份，格式是 YYYY-MM，從 1900-01 到 2100-12，預設為該城市的本月。",
      date: "格式是 YYYY-MM-DD，從 1900-01-01 開始。birthday 是生日，必填，最晚到該城市的今天；solar-system 是行星位置的日期，最晚到 2100-12-31，預設為該城市的今天。",
    },
  },
  format: {
    title: "回應格式",
    success:
      "成功時，<code>data</code> 是資料，<code>meta</code> 是產生時間、對應的網頁與資料來源。時刻一律是 ISO 8601 的世界時（UTC），和城市有關的資料附有 <code>data.city.timeZone</code>，可以用來換算當地時間。",
    error:
      "失敗時只有 <code>error</code>，包含錯誤代碼、說明與細節。參數有錯是 400，沒有這個端點是 404，計算失敗是 500。發射或太空站的外部來源暫時沒有資料時是 503，這不代表沒有發射或過境。",
    example: "400 錯誤",
  },
  markdown: {
    note: "適合讓 AI 閱讀整頁內容，或存成筆記。",
    description:
      "每個公開頁面都有 Markdown 版本。內容和網頁相同，去掉了導覽與圖形，開頭附上標題、網址與取得時間。",
    query: "用網址參數",
    header: "用 Accept 標頭",
  },
  mcp: {
    note: "適合 AI 助理與代理，讓它們在回答時自己查資料。",
    description:
      "MCP 伺服器提供與上面端點相同的資料，每個端點是一個唯讀工具。傳輸方式是 Streamable HTTP，不需要登入。",
    url: "連線網址",
    claudeCode: "Claude Code，在終端機執行",
    vsCode: "VS Code 的 GitHub Copilot，存成專案根目錄的 .mcp.json",
    claude:
      "在 Claude 網頁版，到<connectors>連接器頁面</connectors>按「+ Add」，選「Add custom connector」，貼上連線網址後按「Continue」，登入方式選「No sign-in」，再按「Add」。團隊與企業方案由管理員在組織設定新增。",
    others: "其他支援 Streamable HTTP 的用戶端，填入連線網址就能使用。",
    webMcp: "瀏覽器支援 WebMCP（仍在實驗階段）時，本站每一頁也會提供相同的工具。",
  },
  calendar: {
    title: "行事曆",
    note: "適合想在手機或電腦行事曆看到天象的人。",
    description:
      "在行事曆 App 選擇用網址訂閱，貼上下面的網址，就會列出該城市未來一年的日月食、流星雨、滿月、行星相合、火星衝、木星衝與土星衝，之後自動更新。網址裡的 city 與 lang 可以換成其他城市與語言。city 代碼和上方 API 相同，但寫錯時行事曆會改用台北，不像 API 會回傳 400。",
    url: "訂閱網址",
  },
  usage: {
    title: "使用與引用",
    cache:
      "成功的 API 回應可以快取 5 分鐘。這段時間內請重複使用同一份結果，不要每隔幾秒就重新請求。",
    cite: "引用資料時，請附上回應裡的 <code>meta.url</code>。那是顯示相同資料的網頁，讀者可以自己查證。",
  },
  sources: {
    title: "資料來源與限制",
    limits:
      "天象時刻由演算法計算，沒有考慮天氣、地形與大樓遮擋。火箭發射時程隨時可能更改，太空站調整軌道後過境時刻也會變，使用前請重新取得。火星出發窗口是理想估計，實際任務通常會差幾週。",
  },
};
