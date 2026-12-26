# 0011 介面用 shadcn/ui（Base UI 版）和 ASCII 元件

狀態：採用，2026-12-16。取代 [0010](0010-heroui.md)

## 決定

只用一套元件：shadcn/ui 的 Base UI 版，放在 `src/components/ui/`。外觀是科技 HUD，來自複製進來的 asciicn 元件（`src/components/ascii/`、`src/lib/ascii/`）。兩者都是 MIT，出處寫在 `THIRD-PARTY-NOTICES.md`。不用任何付費套件。

| 用途 | 做法 |
| --- | --- |
| 表單 | `Form`、`Field`、`FieldError`。規則寫在 `Field` 的 `validate`，伺服器的拒絕用 `Form` 的 `errors` |
| 組員 4 碼密碼 | `InputOTP`，4 格 |
| 日期和整點 | 瀏覽器內建的日期欄位，加 24 小時的 `Pick` |
| 清單 | `ListTable`。要能拖拉時加 `onMove`（dnd-kit，支援滑鼠、觸控、鍵盤） |
| 分頁 | `PageTabs`，是真的連結 |
| 按鈕 | `Button`。實心 `default` 是一個區塊裡的主要動作，刪除用 `destructive`，其他都是 `ghost`：文字加方括號，用那一頁的顏色。沒有外框的樣式 |
| 登入後的頂列 | `TopBar`，左邊固定兩行：上一層的頁面，目前的頁面和狀態 |
| 確認、表單視窗 | `Confirm`、`FormModal` |
| 展開列 | 瀏覽器內建的 `<details>` |
| 上傳圖片 | 按鈕，沒有拖放 |
| 方框 | `Frame`。目前全部用 `heavy`。要換成別種框線必須有意思，而且不用圓角的 `round` |
| 圖示 | 直接用文字，例如 `⋮`、`×`、`⠿` |

## 顏色

顏色告訴人現在在哪裡：**綠色是玩，藍色是設定和管理，紅色是揭曉。**

| 畫面 | 顏色 |
| --- | --- |
| 組員：登入、主頁、猜測 | 綠 |
| 組員：設定 | 藍 |
| 組員：揭曉、結算 | 紅 |
| 後台：登入和所有頁面 | 藍 |
| 後台：揭曉分頁 | 紅 |
| 投影頁 | 紅 |

要換某一頁的顏色，用 `Hud` 包住它。沒有包就是綠色，藍色裡面可以再包紅色。顏色套用到整頁，所以視窗、選單和通知也會一起變。

一組顏色主要是 `src/styles.css` 裡的 `--base`（底色的色相）和 `--primary`（可以按的東西）。名稱沿用 shadcn：`muted` 和 `accent` 是**底色**，灰字是 `muted-foreground`。

## 理由

- 這是開源專案，別人要能直接安裝，所以不能用 HeroUI Pro。
- HeroUI 和 shadcn 的變數同名但意思不同，混用時畫面會錯，卻不會報錯。
- 體積小很多。第一次打開要下載的 JS 和 CSS（壓縮後）從 282 KB 降到 187 KB，揭曉畫面另外要下載的從 56 KB 降到 6 KB。

## 後果

- `src/components/ui/` 是自己的程式，可以直接改。新增元件時，用 `bunx shadcn add` 在別的資料夾產生 Base UI 版，再刪減後放進來，去掉圓角和圖示套件。
- 後台和投影頁的程式分開下載，組員的手機不會載到。`dnd-kit` 和下拉選單只能從後台引入。
- `motion` 只有複製進來的圖表會用到，目前沒有任何畫面引入它。排行榜的滑動用 `src/lib/glide.ts`。
