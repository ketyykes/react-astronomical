# Specification: wormhole-lab

## MODIFIED Requirements

### Requirement: 實驗室索引

系統 SHALL 在 `/lab` 列出所有互動實驗，每項 MUST 有名稱、一句說明與連結。

#### Scenario: 列出實驗

- **WHEN** 訪客開啟 `/lab`
- **THEN** 頁面有連到 `/black-hole`、`/wormhole` 與 `/time-dilation` 的項目，各有一句說明

#### Scenario: 導覽標示

- **WHEN** 訪客開啟 `/wormhole` 或 `/black-hole`
- **THEN** 主導覽的「宇宙實驗室」標示為目前單元
