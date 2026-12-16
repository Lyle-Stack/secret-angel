# 0001 用 Vite SPA，網頁放 GitHub Pages，後端用 Convex

狀態：採用，2026-12-16。同日把網頁從 Convex 靜態網站改到 GitHub Pages

## 決定

前端是 Vite＋React 19＋TypeScript＋Tailwind 4 的單頁應用。後端、資料庫和檔案放在 Convex。網頁是純靜態檔，放 GitHub Pages。路由用 React Router 的 hash 模式。

## 理由

- 所有畫面都在登入後使用，不需要 SEO 或伺服器渲染。
- 揭曉需要 20–31 個畫面同時更新。Convex 的查詢本來就是即時訂閱，不必另外做推播。
- 專案會開源，GitHub Pages 免費、可以綁自己的網域，也不用另外開帳號。

## 考慮過

- **Next.js 16**：和你其他專案一致，但多一層幾乎用不到的伺服器。
- **Convex 靜態網站**（原本的決定）：一個指令部署全部，但網頁和後端綁在一起。
- **把 `index.html` 複製成 `404.html`**：網址比較短，但 `/j/…` 和 `/e/…` 會先回 404 狀態碼，通訊軟體可能不顯示預覽。
- **Netlify 或 Coolify**：都可行。前端只是靜態檔，之後要搬只需改部署方式。

## 後果

- 沒有自訂網域時，網址是 `https://<帳號>.github.io/<repo>/`，所以 Vite 的 `base` 要能設定。
- 前端只需要知道 Convex 的網址（`VITE_CONVEX_URL`）。它會出現在網頁程式裡，本來就是公開的，不是祕密。
- 網頁和後端分開部署。先部署後端，再部署網頁，而且後端要能相容上一版的網頁。
