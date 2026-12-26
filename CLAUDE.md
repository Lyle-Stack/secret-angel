# 神秘小天使

先讀 `docs/SPEC.md` 和 `docs/PLAN.md`。用語以 `docs/CONTEXT.md` 為準。規格和程式不一致時，先問使用者，不要自行選一邊。

## 不能違反

1. **揭曉前不洩漏答案。** 沒公開的資料連同圖片網址都不能離開伺服器。新增或修改查詢時，同時更新 `docs/DATA-MODEL.md` 的可見度表和對應測試。
2. **分數不儲存。** 一律由 `shared/` 的純函式從猜測、配對和位置算出。
3. **身分只從 session 取得。** 公開函式一律用 `convex/functions.ts` 的包裝版本，不接受用戶端傳來的身分。
4. **登入失敗回傳結果，不丟出錯誤。** 丟出會讓錯誤次數一起復原。
5. **query 不使用 `Date.now()`。** 時間判斷放在 mutation。
6. **亂數在 handler 內產生，** 不放在模組最外層。
7. 上限只寫在 `shared/limits.ts`。
8. `shared/` 不 import React 或 Convex。

## 這是公開的 repo

- **絕不 commit**：`.env.example` 以外的任何 env 檔、金鑰、token、密碼、對話紀錄、付費元件的原始碼或 skills。`.env.example` 只放名稱，不放值。
- `PIN_KEY` 和 `PIN_PEPPER` 只存在 Convex 的環境變數，不寫進任何檔案。
- 文件、註解和 commit 訊息都**不提其他專案的名稱**。複製程式時，清掉註解裡其他產品的名稱、PR 編號和內部討論。
- commit 前看過 `git status` 和 staged diff，用明確路徑加入檔案。小步 commit，壞了才退得回來。
- 建立 GitHub repo、push、部署到正式環境，都要先得到使用者同意。

## 套件

- 版本固定，和作者的既有專案一致，清單在 `docs/PLAN.md`。新增套件前先問有沒有必要。
- 套件管理用 Bun，格式和檢查用 oxfmt、oxlint（ultracite 預設），測試用 Vitest＋convex-test。
- **不用付費套件**，別人 clone 下來要能直接安裝和執行。
- 網頁部署到 Convex（`@convex-dev/static-hosting`），不用 GitHub Pages。

## 做事方式

- 介面文字用繁體中文，用語對照 CONTEXT。
- **介面先用 `src/components/` 現成的元件**：`ui/` 是 shadcn/ui 的 Base UI 版，`ascii/` 是複製來的 ASCII 元件。不再加第二套元件庫。對照表和顏色分區在 `docs/adr/0011-shadcn-base-ui.md`。
- 區塊用標題和格線分組，不要預設用 `Card`。顏色只改 `src/styles.css` 的變數，不在頁面寫死。沒有圓角。
- 任務庫的配圖照 README「任務庫的配圖怎麼做」：畫面寫在 `scripts/art/style.ts`，用 `bun run art:prompts` 產生提示詞給使用者貼進畫圖的 AI，拿到圖後用 `bun run art:finish` 處理。AI 給的原圖、參考用的他人作品都不 commit。改了 `STYLE` 要同步改 README。
- 組員的手機只載入需要的程式。新增套件時確認它進了哪一包，後台專用的不能進主檔。
- Convex 的用法以 `node_modules/convex/docs/` 為準。
- 計分、揭曉、配對先寫測試再寫程式。
- 建置會用 React Compiler（`docs/adr/0012-react-compiler.md`）。不要為了少重繪而加 `useMemo`、`useCallback`、`memo`，只有「身分」本身有作用時才用，例如 `useQueries` 的參數。render 時不讀時間、`ref` 或 `localStorage`，也不修改已經傳出去的物件。
- Convex 每次更新都回傳全新的物件，所以 effect、`key` 和比較都用 `_id` 或字串、數字，不用整個物件。
- 發布前照 `docs/REVIEW.md` 的八個部分自我審查。發現的問題列成一張表交給使用者，只有使用者能決定不處理。
- 部署到正式環境前，先說明目標環境並取得同意。活動進行中更要確認。
- 改變決策時更新 `docs/DECISIONS.md`，技術選擇寫進 `docs/adr/`。

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
