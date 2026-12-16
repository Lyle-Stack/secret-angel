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

## 做事方式

- 介面文字用繁體中文，用語對照 CONTEXT。介面優先用 HeroUI v3 元件，寫之前先用 HeroUI MCP 查文件。
- Convex 的用法以 `node_modules/convex/docs/` 為準。
- 計分、揭曉、配對先寫測試再寫程式。
- 部署到正式環境前，先說明目標環境並取得同意。活動進行中更要確認。
- 改變決策時更新 `docs/DECISIONS.md`，技術選擇寫進 `docs/adr/`。
