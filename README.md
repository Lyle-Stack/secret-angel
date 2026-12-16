# 神秘小天使

讓一群人玩「神秘小天使」的 Web App：籌備、任務、冒險紀錄、多輪猜測、現場揭曉、賽後回顧。

**目前狀態：規格裡的功能都完成了，從籌備到揭曉、結算、關閉活動可以走完一場。第一版視覺也做好了。** 還沒有用真的手機和投影機彩排，進度見 [PLAN.md](docs/PLAN.md)。

技術：Vite、React、TypeScript、Tailwind、shadcn/ui（Base UI），後端和網頁都在 Convex。

## 在自己的電腦執行

需要 Bun 和 Node 24。設定步驟見 [RUNBOOK](docs/RUNBOOK.md#第一次設定)。

```bash
bun run dev:convex   # 後端
bun run dev          # 網頁，開另一個終端機
bun run test         # 測試
```

所有套件都是免費的，不需要額外授權。

## 文件

先看前兩份，其他需要時再開。

| 文件 | 內容 |
| --- | --- |
| [SPEC](docs/SPEC.md) | 產品規格 v1.2：規則和 13 個畫面 |
| [DECISIONS](docs/DECISIONS.md) | 你決定了什麼、我補了什麼預設、還有什麼要驗證 |
| [PLAN](docs/PLAN.md) | 草稿版和完整版的步驟、範圍、版本 |
| [SCORING](docs/SCORING.md) | 計分公式、揭曉計算、範例 |
| [DATA-MODEL](docs/DATA-MODEL.md) | 資料表，以及誰在什麼時候看得到什麼 |
| [API](docs/API.md) | 路由、函式、錯誤訊息 |
| [SECURITY](docs/SECURITY.md) | 風險、限流、密碼、刪除資料 |
| [TEST-PLAN](docs/TEST-PLAN.md) | 測試範圍與實機檢查表 |
| [RUNBOOK](docs/RUNBOOK.md) | 設定、部署、活動當天的檢查清單 |
| [DESIGN-BRIEF](docs/DESIGN-BRIEF.md) | 給設計者：每個畫面的內容、文案和範例資料 |
| [LEVERAGE](docs/LEVERAGE.md) | 從既有專案沿用什麼 |
| [CONTEXT](docs/CONTEXT.md) | 用語對照 |
| [adr/](docs/adr/) | 11 份技術決策 |
| [archive/](docs/archive/baseline-spec-v1.0.md) | 原始規格 v1.0，已被 SPEC 取代 |

## 授權

[MIT](LICENSE)。複製或改寫自其他專案的部分見 [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES.md)。
