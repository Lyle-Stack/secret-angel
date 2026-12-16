# 實作計畫

> 日期是你訂的目標：草稿版 **2026-12-19**，完整版 **2026-12-30**。
> 順序依「先做錯了最難改的」排列。每一步都有可以親自檢查的結果。

## 草稿版：從頭到尾跑完一場

完成的定義：在正式網址上，用 19 個帳號、2 輪，走完「匯入 → 配對 → 登入 → 猜測 → 揭曉 → 結算」，分數和 [SCORING.md](SCORING.md) 的算法一致。

### 第 1 步：骨架和規則

1. 建立 Vite＋React＋TypeScript、Tailwind、HeroUI、Convex、Vitest。把空白頁上傳到開發環境，確認網址打得開。
2. 資料表、常數檔（所有上限集中一處）、錯誤代碼。
3. 純函式和測試，**先不做任何畫面**：計分、揭曉投影、配對驗證與隨機、輪次檢查、名稱正規化、文字長度、隨機代碼。
4. 登入、登入鎖定、限流、四種包裝函式。
5. 開發用的 19 人種子資料。

檢查：`docs/fixtures/scoring-vectors.json` 全部通過；可以從 CLI 建立管理員；輸錯 5 次會鎖住。
同時驗證 [DECISIONS](DECISIONS.md) 的 Q1（來源 IP）、Q2（手機上傳圖片）和 Q5（加密函式）。

**進度（2026-12-16）**：1–5 完成，上面的檢查和 Q5 已在本機的 Convex 後端通過，網頁也實際上傳並打開過。還差雲端開發環境，有了才能測 Q1 和 Q2。

### 第 2 步：籌備和遊戲中

1. 後台：登入、建立活動、匯入名單、複製文案、重設密碼。
2. 任務卡（含配圖）、隨機配對、隨機發卡、下拉調整、避雷模式。
3. 輪次、配分、完成進度、「已離開」開關。
4. 啟動檢查。
5. 組員：兩種登入、主頁、冒險紀錄、猜測、個人設定。

檢查：用兩支手機，一支用個人連結、一支用活動連結登入，各送出一筆猜測和照片。

**進度（2026-12-16）**：1–5 完成。已在本機用桌機和手機大小的瀏覽器視窗走完整個流程，包含主辦人從建立活動到啟動，以及組員的兩種登入、猜測、照片、個人設定。**還沒用真的手機測**，那需要雲端開發環境。

### 第 3 步：揭曉和彩排

1. 開始揭曉、返回、控制台的四個按鈕。
2. 揭曉頁：階段 A、階段 B、排行榜。投影版和手機版。
3. 結算：指定冠軍、頒獎台、積分表、傳愛鏈、任務牆。
4. 離開的人在揭曉、回顧和主頁的遮蔽，以及「納入計分」開關。
5. 照 [RUNBOOK](RUNBOOK.md) 完整彩排一次。

檢查：上方「完成的定義」。

### 草稿版刻意簡化的部分

| 項目 | 草稿版 | 完整版 |
| --- | --- | --- |
| 調整配對 | 下拉選單 | 加拖拉 |
| 後台帳號 | 只有 Super Admin | Event Admin 管理與指派 |
| 隱藏內容 | 內部函式 | 開關介面 |
| Active 中刪除組員 | 不提供，用「已離開」 | 依規格提供 |
| 刪除活動 | 不提供 | 提供 |
| 任務牆 | 全部列出 | 篩選、照片放大 |
| 視覺 | HeroUI 預設主題 | 調整主題與動態效果 |

資料表、權限檢查和計分**不簡化**，所以完整版只是加介面，不需要搬移資料。

### 如果來不及

依序延後：照片放大與動態效果 → 傳愛鏈 → 任務卡配圖 → 個人頭像。
**不可以延後**：伺服器端防劇透、計分測試、揭曉的上一筆與返回、完整彩排。

## 完整版

依對第一場活動的幫助排序：

1. 隱藏內容介面、Active 中刪除組員並自動接好配對。
2. 揭曉頁的視覺與動態效果、投影時螢幕不休眠。
3. 拖拉配對。
4. Event Admin 管理與指派。
5. 刪除活動。
6. 任務牆篩選、新版本提示。
7. 自動化的端對端測試，以及手機實機檢查。

完成的定義：SPEC 中每個【完整版】項目都可用；[TEST-PLAN](TEST-PLAN.md) 全部通過。

## 第一場活動的時間安排

草稿版上線後，活動就可以開始。進行中仍可繼續部署完整版，但：

- 揭曉前 24 小時停止部署。
- 最後一次部署後要重新彩排一次揭曉。

## 目錄

```
convex/
  schema.ts  convex.config.ts  functions.ts     ← 共用的包裝
  auth.ts  player.ts  reveal.ts  results.ts     ← 後兩個是第 3 步
  admin/     events  players  missions  pairing  rounds
  bootstrap.ts  dev.ts
  lib/       密碼、登入狀態、圖片、限流等共用程式
shared/                                         ← 前後端共用的純函式
  scoring  reveal  pairing  dealing  guessing  roster  rounds  start  text  time  ids  limits  errors
src/
  routes/admin/  routes/player/  routes/stage.tsx（第 3 步）
  components/  lib/  styles.css
```

`shared/` 不可以 import React 或 Convex。

## 版本

和既有專案一致；那邊沒有的用 2026-12-16 的 npm 最新版。不要中途升級。

| 套件 | 版本 |
| --- | --- |
| convex | 1.51.2 |
| convex-helpers | 0.1.140 |
| @convex-dev/rate-limiter | 0.5.0 |
| @convex-dev/static-hosting | 0.2.2 |
| convex-test | 0.0.76 |
| react、react-dom | 19.3.1 |
| vite | 8.4.4 |
| vitest | 5.1.2 |
| tailwindcss | 4.3.5 |
| @heroui/react、@heroui/styles | 3.2.8 |
| @heroui-pro/react | 1.0.1 |
| react-aria、react-aria-components、react-stately | 3.53.1、1.22.1、3.51.0 |
| react-router | 8.5.4 |
| @playwright/test | 1.66.0 |
| typescript | 7.0.2 |

套件管理用 Bun，和你其他專案一致。
