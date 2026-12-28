export default {
  meta: {
    title: "天文小工具：把月相與天象免費嵌入你的網站",
    description:
      "把今天的月相或接下來的天象放到你的網站，免費，不用註冊。選城市與亮暗，複製一段 iframe 程式碼貼上就能用。",
  },
  title: "網站小工具",
  intro:
    "把今天的月相或接下來的天象放到你的網站，免費，不用註冊。選好內容與樣式，複製程式碼貼上就完成。",
  // 小工具的名稱，用在小工具的標題與 iframe 的 title
  names: { moon: "今天的月相", events: "接下來的天象" },
  content: { label: "內容", moon: "月相", events: "天象" },
  theme: { label: "亮暗", auto: "跟隨裝置", light: "亮色", dark: "暗色" },
  preview: "預覽",
  code: {
    title: "程式碼",
    note: "貼在網頁裡想顯示小工具的地方。",
    name: "HTML",
    wordpress:
      "用 WordPress 的話，在文章或頁面新增「自訂 HTML」區塊，再把程式碼貼進去。WordPress.com 的部分方案不支援 iframe，發布後請確認有顯示。",
    size: "寬度會跟著版面調整，200 到 600 像素都放得下。想再寬一點，可以改 max-width。",
    blocked:
      "貼上後沒有出現的話，可能是你的網站不允許嵌入其他網站的內容，請加入這個網域：{{host}}。",
  },
  terms: {
    title: "使用須知",
    updates: "每 10 分鐘更新一次，日期以你選的城市當地時間計算。",
    privacy: "不含追蹤程式與 cookie，也不會執行 JavaScript。",
    commercial: "個人和商業網站都可以用。",
    credit: "請保留連回本站的連結。",
  },
  // 小工具本身的文字
  embed: {
    lit: "照亮 {{percent}}%",
  },
};
