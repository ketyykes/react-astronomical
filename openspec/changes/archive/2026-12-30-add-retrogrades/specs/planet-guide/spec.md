# Specification Delta: planet-guide

## ADDED Requirements

### Requirement: 行星逆行

系統 SHALL 在行星頁以一句話說明水星是否正在逆行，或下一次逆行的起訖日期，並列出水星接下來四次與其他行星目前或下一次的逆行。日期 MUST 是所選城市的當地日期。系統 MUST 說明逆行是視角造成的錯覺，並附來源。

#### Scenario: 下一次水星逆行

- **WHEN** 2026-12-30 以台北開啟行星頁
- **THEN** 說明下一次是 2027 年 2 月 10 日到 3 月 3 日

#### Scenario: 正在逆行

- **WHEN** 2027-02-20 開啟行星頁
- **THEN** 說明水星正在逆行，以及結束的日期
