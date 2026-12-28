# wormhole-lab Specification

## Purpose

定義蟲洞互動畫面的光線路徑計算、操作方式、替代內容與說明文字，並定義實驗室索引頁，讓訪客分得清已證實的物理與仍是假設的部分。

## Requirements

### Requirement: 光線路徑計算

系統 SHALL 依 Ellis 蟲洞度規計算光線路徑，判定每個視線方向最後抵達哪一側的天空及其偏折角度。

#### Scenario: 蟲洞口的視角大小

- **WHEN** 觀察者距喉部 5 倍喉部半徑
- **THEN** 視線與蟲洞中心夾角小於約 11.3 度時抵達另一側，大於時留在本側

#### Scenario: 背向蟲洞的光線幾乎不偏折

- **WHEN** 視線背對蟲洞中心
- **THEN** 光線留在本側，偏折角為 0

#### Scenario: 位於喉部時兩側各半

- **WHEN** 觀察者位於喉部
- **THEN** 前半球視線抵達另一側，後半球留在本側

### Requirement: 蟲洞互動畫面

系統 SHALL 在 `/wormhole` 提供即時畫面，訪客可拖曳環顧、以滑桿調整與蟲洞的距離並穿越到另一端。畫面 MUST 能只用鍵盤操作，並在頁面不可見或離開視窗時停止繪製。

#### Scenario: 調整距離

- **WHEN** 訪客移動距離滑桿
- **THEN** 畫面與文字說明更新，`aria-valuetext` 說明距離與所在側

#### Scenario: 穿越蟲洞

- **WHEN** 訪客按下「穿越蟲洞」
- **THEN** 視角連續移動到另一端；偏好減少動態時直接跳到另一端

#### Scenario: 不支援 WebGL 2

- **WHEN** 瀏覽器無法建立 WebGL 2 環境
- **THEN** 顯示靜態圖與說明，頁面其餘內容正常

#### Scenario: 不執行 JavaScript

- **WHEN** 直接請求頁面 HTML
- **THEN** 含靜態圖、蟲洞的定義與完整說明文字

### Requirement: 已知與假設的區分

系統 SHALL 以問答說明蟲洞是什麼、是否存在、能否穿越，並明確標示目前沒有任何觀測證據，以及畫面使用的模型需要奇異物質。

#### Scenario: 直接回答是否存在

- **WHEN** 讀取「蟲洞真的存在嗎」的答案
- **THEN** 第一句說明目前沒有任何觀測證據

### Requirement: 實驗室索引

系統 SHALL 在 `/lab` 列出所有互動實驗，每項 MUST 有名稱、一句說明與連結。

#### Scenario: 列出實驗

- **WHEN** 訪客開啟 `/lab`
- **THEN** 頁面有連到 `/black-hole`、`/wormhole` 與 `/time-dilation` 的項目，各有一句說明

#### Scenario: 導覽標示

- **WHEN** 訪客開啟 `/wormhole` 或 `/black-hole`
- **THEN** 主導覽的「宇宙實驗室」標示為目前單元
