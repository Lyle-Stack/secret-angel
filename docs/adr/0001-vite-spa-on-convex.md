# 0001 用 Vite SPA，整個部署在 Convex

狀態：採用，2026-12-16。同日和 GitHub Pages 比較過，維持這個決定

## 決定

前端是 Vite＋React 19＋TypeScript＋Tailwind 4 的單頁應用。後端、資料庫、檔案和網頁都放在 Convex，網頁用官方套件 `@convex-dev/static-hosting`。路由用 React Router。

## 理由

- 所有畫面都在登入後使用，不需要 SEO 或伺服器渲染。
- 揭曉需要 20–31 個畫面同時更新。Convex 的查詢本來就是即時訂閱，不必另外做推播。
- 一個指令部署網頁和後端，兩邊版本一致。
- 部署在自己的電腦執行，HeroUI Pro 的授權不必放進公開 repo 的 CI。
- 直接開啟 `/j/<碼>` 會得到 `index.html` 和正常的 200，從 LINE 點開沒有問題。

## 套件的狀況（2026-12-16 查證）

- 由 Convex 官方維護，2026-02 推出，目前 0.2.2。仍是 0.x，所以固定版本，升級前先看它的 MIGRATION。
- 檔案存在 Convex 的檔案空間，和照片共用免費額度：容量 1 GB、每月流量 1 GB。
- 上傳只能透過已登入的 Convex CLI，沒有公開的上傳入口。
- 本機實測：`/`、`/j/<碼>`、`/admin` 都回 200 和首頁，不存在的 `/assets/…` 回 404。
- 檔名的雜湊要含有數字才會被長期快取，所以 `vite.config.ts` 指定十六進位雜湊。否則每次打開都要重新確認檔案。
- 本機沒有壓縮傳輸，第一次打開約 0.8 MB。雲端是否會壓縮還沒有確認。

## 考慮過

- **GitHub Pages**：免費而且可以綁自己的網域。但網頁和後端要分開部署，CI 需要 HeroUI Pro 的 token，直接開啟 `/j/<碼>` 也會先回 404。
- **Next.js 16**：多一層幾乎用不到的伺服器。
- **Netlify 或 Coolify**：都可行。前端只是靜態檔，之後要搬只需改部署方式。

## 後果

- 網址是 `https://<deployment>.convex.site`。**綁自己的網域需要 Convex 的付費方案（Professional）。**
- 前端只需要知道 Convex 的網址（`VITE_CONVEX_URL`）。它會出現在網頁程式裡，本來就是公開的，不是祕密。
- 網頁掛在根目錄，所以 `convex/http.ts` 若有自訂端點，會在 `/api` 底下。
