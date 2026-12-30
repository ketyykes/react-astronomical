## Why

盤點清單第 19、20 項剩下的部分：公開 API 與 MCP 沒有系外行星與登陸地點，網站上卻有；瀏覽器字級放大到 24px 時，320px 寬的手機有二十多頁要左右捲動；首頁的「太空地圖」是選單裡沒有的分類名稱。

## What Changes

- 公開 API 與 MCP 加上 `exoplanets` 與 `landing-sites`
- 字級放大時，版面、表格與按鈕會換行，不必左右捲動
- 首頁的「太空地圖」改成和選單相同的「太陽系內外」，太陽系的連結名稱和該頁一致

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `public-api`：系外行星與登陸地點
- `site-shell`：字級放大

## Impact

- `apps/web/src/lib/agent/resources/`、開發者頁的說明
- `apps/web/src/index.css` 與約 30 個元件的排版樣式
