# Specification: site-shell

## ADDED Requirements

### Requirement: 主導覽

系統 SHALL 在頁首提供主導覽，連到各個主要單元，並以 `aria-current="page"` 標示目前單元。小螢幕 MUST 仍能取用所有項目，且連結維持目前語系與觀測城市。

#### Scenario: 標示目前單元

- **WHEN** 訪客開啟 `/eclipses` 或其下任一專頁
- **THEN** 導覽中的「日月食」標示為目前單元

#### Scenario: 小螢幕導覽

- **WHEN** 以 360px 寬的視窗開啟頁面
- **THEN** 導覽項目都可操作，頁面不產生水平捲動

#### Scenario: 保留觀測城市

- **WHEN** 訪客在 `/?city=tokyo` 點選「日月食」
- **THEN** 網址為 `/eclipses?city=tokyo`
