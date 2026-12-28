# Proposal: add-home-experiments

## Why

首頁除了星圖以外都是文字與表格，黑洞、蟲洞這些最吸引人的內容只能從導覽最後一項進入，多數訪客不會發現。

## What Changes

- 首頁在「接下來的天象」之後，加入宇宙實驗室的四個實驗，各有圖、名稱與連結
- 首頁與實驗室頁共用同一份實驗清單，之後新增實驗時兩處會一起更新

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tonight-sky`: 首頁加入實驗入口

## Impact

- 程式碼：首頁、實驗室頁、共用元件 `components/experiments.tsx`
- 相依套件：無新增
- 不影響：首頁既有內容與順序、實驗室頁的外觀
