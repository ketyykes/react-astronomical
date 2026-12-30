---
name: 觀天 Skywell
description: 從井底往上看的天空：安靜、聚焦、標示精準
colors:
  background: "oklch(0.985 0.006 230)"
  foreground: "oklch(0.23 0.045 262)"
  card: "oklch(1 0 0)"
  primary: "oklch(0.42 0.12 256)"
  primary-foreground: "oklch(0.985 0.006 230)"
  secondary: "oklch(0.945 0.018 232)"
  muted-foreground: "oklch(0.47 0.04 258)"
  border: "oklch(0.87 0.025 238)"
  input: "oklch(0.63 0.04 245)"
  ring: "oklch(0.55 0.13 256)"
  destructive: "oklch(0.55 0.21 27)"
  sky: "oklch(0.93 0.03 234)"
  constellation: "oklch(0.61 0.06 245)"
  planet: "oklch(0.55 0.19 35)"
  moon: "oklch(0.6 0.12 85)"
  background-dark: "oklch(0.17 0.035 262)"
  foreground-dark: "oklch(0.95 0.012 235)"
  card-dark: "oklch(0.215 0.042 262)"
  primary-dark: "oklch(0.84 0.13 82)"
  primary-foreground-dark: "oklch(0.2 0.04 262)"
  secondary-dark: "oklch(0.275 0.045 262)"
  muted-foreground-dark: "oklch(0.75 0.03 240)"
  border-dark: "oklch(0.36 0.045 260)"
  input-dark: "oklch(0.52 0.045 255)"
  ring-dark: "oklch(0.84 0.13 82)"
  destructive-dark: "oklch(0.704 0.191 22.216)"
  sky-dark: "oklch(0.13 0.04 265)"
  star-dark: "oklch(0.97 0.01 230)"
  constellation-dark: "oklch(0.5 0.07 250)"
  planet-dark: "oklch(0.78 0.15 50)"
  moon-dark: "oklch(0.93 0.06 95)"
  daylight: "oklch(0.53 0.115 248)"
  umbra: "oklch(0.52 0.135 38)"
  background-night: "rgb(14 0 0)"
  foreground-night: "rgb(255 0 0)"
  card-night: "rgb(26 0 0)"
  secondary-night: "rgb(46 0 0)"
  muted-foreground-night: "rgb(215 0 0)"
  border-night: "rgb(120 0 0)"
  input-night: "rgb(195 0 0)"
  sky-night: "rgb(4 0 0)"
  constellation-night: "rgb(190 0 0)"
typography:
  display:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.25
  headline:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.333
  title:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.556
  lead:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "B612, B612 Fallback, PingFang TC, Microsoft JhengHei, Noto Sans TC, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.429
rounded:
  none: "0px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
components:
  nav-trigger:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  nav-trigger-open:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
  select:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 40px 0 12px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-ghost:
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "44px"
---

# Design System: 觀天 Skywell

## Overview

**Creative North Star: "井底看天"**

坐在井底，抬頭只看得到一小塊天空，但那一塊看得很清楚。每一頁都像那個井口：四周安靜，中間只放一個答案或一張圖，讓人先看見今晚的天空，再決定要不要往下讀。

目前這個意象是用印刷星圖集的手法做出來的：淡藍白的紙、深藍的墨、細線分隔、精準的標示，暗色主題則是觀測夜空。這是現況，不是不能動的規定。之後的設計可以更有「從井裡往上看」的情境感，但夜視紅光模式與「有來源、不誇大」必須留下。

**Key Characteristics:**

- 一頁一個主角：先是一句答案或一張圖，其他內容退到後面
- 平面、細線、留白，不靠陰影與漸層做層次
- 顏色有固定意義：圖上的主角、會發光的天體、參考線各有自己的顏色
- 三種主題地位相同：亮色、暗色、夜視

## Colors

低彩度的藍為底，只用一個強調色；圖上的顏色取自星圖圖例。權杖定義在 `packages/ui/src/styles/globals.css`；這裡結尾是 `-dark` 與 `-night` 的，是同一個權杖在暗色與夜視主題的值。

### Primary

- **墨藍** (oklch(0.42 0.12 256))：亮色主題的強調色，用在目前所在位置的底線、實心按鈕、滑桿把手，以及圖上選取或最好的那一個。
- **燈火黃** (oklch(0.84 0.13 82))：暗色主題的強調色，用途相同；同時是暗色主題的焦點框。

### Neutral

- **圖紙白** (oklch(0.985 0.006 230))：亮色的頁面底色。
- **夜空** (oklch(0.17 0.035 262))：暗色的頁面底色。
- **墨色** (oklch(0.23 0.045 262))：亮色的內文，也是亮色星圖上的恆星。
- **註記灰藍** (oklch(0.47 0.04 258)，暗色 oklch(0.75 0.03 240))：說明、標籤與次要文字。
- **圖框線** (oklch(0.87 0.025 238)，暗色 oklch(0.36 0.045 260))：只用來分隔內容的細線。
- **控制線** (oklch(0.63 0.04 245)，暗色 oklch(0.52 0.045 255))：輸入框、選單與外框按鈕的邊框，以及內文連結的底線；和底色的對比至少 3:1，才看得出哪裡可以點。

### 圖例

- **行星橘紅** (oklch(0.55 0.19 35)，暗色 oklch(0.78 0.15 50))：圖上的主角，也就是讀者該看的那個點，例如行星、太空站、探測器、小行星與「你」。
- **月光黃** (oklch(0.6 0.12 85)，暗色 oklch(0.93 0.06 95))：太陽、月亮與其他會發光的天體。
- **星座線** (oklch(0.61 0.06 245)，暗色 oklch(0.5 0.07 250))：參考線與配角，例如星座連線、軌道與刻度。
- **天空** (oklch(0.93 0.03 234)，暗色 oklch(0.13 0.04 265))：星圖的底色。
- **天色的深淺**：時間帶與整年的圖把星座線或墨色混入底色，由黑夜、曙暮光到白天愈來愈亮；黃金時刻與藍調時刻靠顏色區分，前者混入月光黃，後者在亮色混入墨藍、暗色混入星座線。夜視只剩明暗，每一段的順序都要由暗到亮。
- **白晝** (oklch(0.53 0.115 248)) 與 **本影紅銅** (oklch(0.52 0.135 38))：只用在日食與月食的模擬畫面。

### Named Rules

**The 只剩紅色 Rule.** 夜視模式下，畫面上任何一個像素的綠色與藍色都必須是 0：先換成 `-night` 的紅色，再蓋上一層相乘的純紅圖層，圖片與畫布也不例外。用 `<dialog>` 的 `showModal` 或 popover 開啟的內容會疊在圖層之上而漏光，使用前要另外處理。頁面同時以 `theme-color` 宣告夜視的底色，支援的瀏覽器會把網址列也變暗。

**The 不靠顏色 Rule.** 任何狀態或分類都要另外有文字、形狀、粗細或位置可以分辨，因為夜視模式只有一種顏色。

## Typography

**Display / Body / Label Fonts:** 拉丁字母與數字用 B612（400 與 700），中文用系統黑體（PingFang TC、Microsoft JhengHei、Noto Sans TC）。B612 是為駕駛艙儀表設計的字型，數字清楚，適合以時刻與角度為主的內容。

### Hierarchy

- **Display**（700、手機 2.25rem、640px 以上 3rem、行高 1.25）：每頁一個 h1，直接寫出答案或主題。
- **Headline**（700、1.5rem）：內容區塊的標題，以及首頁、行星與星座頁開頭的一句話結論。
- **Title**（700、1.125rem）：常見問題的題目與清單項目。
- **Lead**（400、1.125rem、行高 1.625）：標題下方的第一段，直接回答問題；宇宙實驗室的頁面用 1.25rem。
- **Body**（400、1rem、行高 1.625）：內文。
- **Label**（400、0.875rem）：說明、導覽與資料標籤。0.75rem 只用在圖上標示與頁首的小按鈕。
- 頁面主角是數字時可以放大：發射倒數、火星時鐘、火星距離與航海家一號的距離都隨視窗寬度放大，最大 6rem 到 8.5rem。

### Named Rules

**The 斷行 Rule.** 標題使用 `text-balance`，段落使用 `text-pretty`，避免最後一行只剩一兩個字。

## Layout

- 內容最寬 72rem 並置中，左右留白 16px，640px 以上 24px。
- 內容區塊以上方細線開始，間隔 48 到 64px。1024px 以上分兩欄（5fr 與 7fr）：左欄是標題與說明，捲動時留在畫面上；右欄是內容。
- 斷點：640px、768px、1024px。1024px 以上顯示分類選單，較窄時改為漢堡選單。
- 320px 寬不可以出現水平捲動。
- 嵌入小工具（`/embed/*`）有自己的樣式表：顏色相同，字型用系統字型、字級較小，不適用這裡的字級。

## Elevation & Depth

元件沒有陰影。層次靠細線與底色的深淺：頁面底色、稍亮一階的 `card`、滑過時的 `secondary`。浮在頁面上的面板加 1px 邊框；側邊選單後方的頁面蓋上 50% 的黑色。

例外：主題選單仍是 shadcn 原本的淡陰影，尚未統一；圖上的文字有一圈底色描邊，可捲動區域的邊緣有淡出遮罩，兩者都是為了看清楚，不是裝飾。

## Shapes

方角。`--radius` 是 0.25rem，但介面用到的 `rounded-none` 與 `rounded-sm` 在預設字級下都是 0；圓形只用於天體、滑桿把手與標記點。主要圖形是圓：星圖的地平線、月面、行星，也是井口。

## Components

`packages/ui` 裡的 card、tooltip、empty 等元件目前沒有頁面使用，樣式是 shadcn 預設值，不代表本站的樣子。

### Navigation

安靜地標示位置。分類按鈕高 44px，文字是註記灰藍，滑過時換底色、文字變墨色；目前所在的分類固定是墨色，並加上 2px 強調色底線。展開的面板有兩欄，每頁一個粗體名稱與一句說明。鍵盤焦點是往內縮 2px 的實線框。

### Mobile Menu

1024px 以下由右側滑出，最上方是夜視按鈕，下面一次列出五類全部頁面，不用逐層展開。連結高 44px，兩欄；字級放大時自動變成一欄。

### Inputs

觀測城市選單高 44px、1px 邊框、方角、16px 文字。邊框用控制線。選單分成台灣與其他地方兩組，會記住選擇；網址裡的城市不在清單上時，下方以 Label 字級說明。

### Buttons

- **實心**：頁面唯一的主要動作，例如送出生日、一起跳、穿越蟲洞。強調色底、高 44px、16px 文字。
- **外框**：圖表與模擬的操作，例如播放、暫停與換日期；天色夠暗後的首頁與漢堡選單也用它切換夜視模式，文字前有眼睛圖示。1px 邊框、高 44px、16px 文字。
- **透明**：頁首的語言與主題按鈕，點擊範圍高 44px，文字 12px、圖示 16px。主題圖示在亮色是太陽、暗色是月亮、夜視是眼睛。
- 主題選單的選項至少 44px 高、16px 文字，夜視的說明用 Label 字級。
- **疊在畫面上**：蟲洞與黑洞的主要按鈕放在即時畫面的右上角，不必捲動就看得到；外框按鈕要加上實心底色。沒有即時畫面時不顯示。
- 按鈕與輸入框的焦點框都是 2px 的 `ring` 實線，往外移 2px；實心按鈕和焦點框同色，靠中間的空隙分辨。

### Range Slider（代表元件）

用在日月食、太陽系、黑洞、蟲洞與宇宙大小等需要拖曳的頁面。1px 的細線當軌道，24px 圓形把手是強調色、外圈 4px 頁面底色，點擊範圍高 44px；刻度畫在下方。

### Links

內文連結保留底線，底線用控制線，滑過時變成文字的顏色；焦點是 2px 實線框。

### Related Pages（接著看）

選單裡的頁面結尾有三個相關頁面的名稱與說明，對照表在 `navigation.ts`。首頁與實驗室另有自己的連結；專頁（例如某次日食）用前後項連結。只有選單裡下一層的頁面才有麵包屑。

### Enlarged Text（字級放大）

瀏覽器預設字級放大到 24px 時，320px 寬仍不可左右捲動整頁。只在字級放大才需要的排法寫成 `max-[20rem]:`：20rem 在一般字級是 320px，最窄的手機也不會套用。並排的改成上下排，標題的長字可以斷開，表格在自己的區塊裡捲動；時刻、日期與數字不可拆成兩行。

### Month List（按月收合）

很長的整年清單按月收合，只展開和答案有關的那個月。以 `details` 實作，標題列寫月份與則數，右側箭頭朝上表示已展開。返回時要還原展開的月份與捲動位置，列印時全部顯示。

### Content Section

全站的基本結構：上方細線、左標題右內容。常見問題與資料來源也用它，不用卡片。

### Sky Chart（代表元件）

圓形星圖，北在上、東在左。恆星依亮度分級，星座線是細線，行星用主角的橘紅並標上名稱。由伺服器輸出 SVG，跟著主題變色。流星雨專頁在圖上用八條向外的短線標出輻射點，顏色是主色，中間留空看得到底下的星；文字拿來當路標的亮星，圖上一定也標名稱。

日出日落頁用同一個圓畫太陽當天的路徑：強調色的粗線是當天，細線是白天最長與最短的兩天，小點每小時一個，月光黃的大圓點是太陽現在的位置。

### Polar Map（極區地圖）

極光頁的地圖以極點為中心，機率由淺到深，天黑的地方另有底色。每個地點都有圓點，所選的加上外圈；名稱只寫所選的地點與放得下的幾個，畫在圓點上面，不可互相遮住或蓋住圓點；所選的旁邊放不下時移到斜上方或斜下方，以短線連到圓點。

### Month Bars（每月長條）

極光頁比較 12 個月的天黑時數與雲量：每個月一條，數字寫在下方，月份寫在上方。最適合的月份用強調色並加粗，區塊的說明要寫出標示的意思，其他用星座線的顏色。用在數量少、又需要讀出數字的比較，不加格線與座標軸。

### Season Bars（一年時間帶）

行星頁畫接下來一年看得到的期間：橫軸是十二個月，每顆行星一列、兩條粗線，上面是午夜前（強調色），下面是午夜後（星座線的顏色），靠上下位置就分得出來。窄螢幕隔一個月寫一次月份；確切的日期另外列在圖的下方。

### Moon Calendar（月相月曆）

七欄的月曆，每一格由上到下是日期、農曆（只有中文）與月面；新月、弦月與滿月另外寫名稱與時刻，節日以粗體取代農曆。整格都是連到那一天的連結，320px 寬時仍有 40px 寬；選擇的日期以墨色底反白，不另外加框或顏色。

頁面下方的月面圖是影像，不隨主題變色，名稱固定用白字黑邊：月海粗體、寫在黑影上，隕石坑用小圓圈、名稱寫在旁邊。沒照到太陽的部分保留三成多的亮度，名稱仍對得到地形。

年份頁並排最大與最小的滿月，依實際看到的比例畫出，差多少寫在下方。

### Time Slider（時間滑桿）

任何時刻的星空用一條滑桿選一整天裡的時刻，由當地正午到隔天正午，黑夜落在中間。上方是目前的時刻與播放鍵，下方的時間帶畫出天色由亮到暗，和首頁的時間帶用同一組顏色；每 6 小時標一次時刻。時間帶只是輔助，天色夠不夠暗另外以文字寫在結論裡。星圖、結論、「最亮的是哪幾顆？」與「朝哪邊看」跟著滑桿一起改變，網址等停手後才更新。偏好減少動態時，播放改成每秒前進半小時，不連續轉動。

### 望遠鏡視野

行星專頁的圖是望遠鏡的圓形視野，上面是頭頂那一側。大小與位置都照計算的結果畫：木星和四顆大衛星同一個比例，土星依環的傾角畫出前後，水星和金星的視野固定，不同日期才能比較大小；天王星和海王星太小，改畫周圍的恆星。圖的下方一定用一句話寫出圖上的內容、時刻與比例。行星用它自己的色調，不用星圖上標示行星的橘紅，因為這裡畫的是它看起來的樣子。

### Skyline（天際線）

看日出日落的地點，畫出站在那裡平視的天際線：天空是星圖的底色，山與海是一整塊剪影，太陽依實際大小畫成月光黃的圓。剪影在亮色是墨色混入底色（86%），暗色與夜視是文字色混入底色（22%），比夜空亮。被山擋住的路徑在剪影上畫虛線；時刻寫在太陽旁邊，山名寫在剪影裡並以短線連到山頂；山名會碰到時刻、虛線或其他山名時換一側或往下移，放不下就不標。列表的縮圖以太陽為中心，不加文字，只是裝飾。

懸日頁用同一套剪影畫街道盡頭的示意圖：兩排建築物往中間變矮，夕陽在盡頭，前後幾天會被擋住的位置畫虛線圓。它不是某條街道的實景，圖說只說明原理。

## Do's and Don'ts

### Do:

- **Do** 讓每一頁的 h1 直接回答問題，或直接說出這頁是什麼。
- **Do** 在亮色、暗色與夜視三種主題都看過，才算完成。
- **Do** 用 1px 的 `border` 細線分隔內容。
- **Do** 讓新的導覽與表單控制項至少 44px 高。
- **Do** 給每個可操作的元件 2px 的鍵盤焦點框。

### Don't:

- **Don't** 移除夜視紅光模式，或加入會在夜視模式漏出其他顏色的內容。
- **Don't** 寫沒有來源的數字、誇張的標題或編造的評價。
- **Don't** 把行星橘紅、月光黃與星座線的顏色拿去當介面裝飾，它們只出現在圖與圖例。
- **Don't** 用陰影或漸層來做層次。
- **Don't** 只用顏色表示狀態。
