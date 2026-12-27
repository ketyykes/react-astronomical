# Design: add-iss-passes

## Context

- `api.wheretheiss.at/v1/satellites/25544/tles` 免金鑰，回傳兩行軌道根數與其時間；探針確認可用。
- `satellite.js` 7.x（MIT）實作 SGP4，未壓縮約 686 KB，只在伺服器端使用。
- 首頁星圖元件接收 `SkyChart` 資料，目前放在首頁資料夾；本頁為第二個使用者，依就近原則移到共用層。
- 軌道根數的準確度隨時間衰減，低軌道衛星約一週後誤差會到分鐘等級。

## Goals

- 給出可以照著抬頭看的答案：幾點、從哪個方向、多高、多久
- 路徑畫在真實星空上，看得出經過哪些星

## Non-Goals

- 其他衛星（天宮、星鏈）與亮度預報
- 太空站此刻的位置、世界地圖與地面軌跡（另開 change）
- 推播提醒

## Decisions

### Decision: 伺服器端計算過境，跳躍掃描再細化

**Choice**: `iss-passes.server.ts` 依當下仰角跳躍掃描（離地平線越遠跳越大步），找到可見區段後以二分法求 10 度起訖與最高點；陽光照射以地球圓柱影判定，太陽方向取自 `satellite.js` 的 `sunPos`。起訖原因分為地平線、地球影子與曙暮光三種；最高點指可見區段內的最高點，可能與起點或終點相同；不到 30 秒的略過。結果以「城市＋軌道根數時間＋UTC 日期」快取在記憶體。

**Rationale**: 每城市約 3000 次 SGP4，本機暖機後約 4 毫秒；快取後同城市不重算。

**Alternatives considered**:

- 現成的過境 API：多需要金鑰，且無法驗證計算
- 前端計算：多載入一個套件，HTML 沒有答案

### Decision: 軌道根數沿用發射資料的快取模式

**Choice**: 抽出 `src/lib/cached-source.ts`（逾時、存活時間、失敗冷卻、舊資料），發射資料與軌道根數共用；軌道根數存活 6 小時、舊資料上限 7 天，根數時間取自根數本身，擷取時先核對行末檢查碼並試算一次位置，無法計算或時間不合理就視為失敗並沿用舊資料。

**Rationale**: 兩處規則相同，抽出後只測一次。

**Alternatives considered**:

- 各自實作：重複且容易不一致

### Decision: 星圖元件加入可選的路徑圖層

**Choice**: 共用星圖接受可選 `track`（一串座標與三個標記），以同一投影計算；起點、最高點、終點以當地時刻標示，行進方向用箭頭。

**Rationale**: 重用投影與標籤避讓。

**Alternatives considered**:

- 另做一張簡圖：失去「從哪顆星旁經過」的價值

### Decision: 選中的過境放在網址

**Choice**: `?pass=<最高點的 UTC 時刻，精確到分>`，預設為下一次；比對時容許前後 5 分鐘（根數更新會讓時刻移動數秒），仍找不到時退回下一次。

**Rationale**: 可分享、無 JavaScript 可用。

**Alternatives considered**:

- 以序號表示：清單隨時間改變，連結會指到別次過境

## Risks / Trade-offs

- [Risk] 太空站調整軌道後預報失準 → Mitigation: 標示軌道資料時間，並提醒出門前再看一次
- [Risk] 來源停止服務 → Mitigation: 來源網址集中一處，失效時連到 NASA Spot the Station
- [Risk] Workers CPU 時間 → Mitigation: 記憶體快取，並以粗掃加二分減少計算

## Open Questions

（無）

## Deferred Findings

- §2／§3（low，最終審查）：天體與路徑擁擠時，少數標籤仍可能離別的天體更近（`place-labels.ts` 的退路先比重疊面積）；例如東京 `?pass=2027-01-03T19:39Z` 的手機寬度。
- §3（low，最終審查）：常見問題元件的版面與其他頁重複，沿用 add-meteor-moon-calendar 的決定，以獨立重構處理。
- §3（low，最終審查）：端對端測試的 `launch-server.ts` 與 `NO_LAUNCHES_WEB_URL` 也提供太空站來源，名稱待更新。
