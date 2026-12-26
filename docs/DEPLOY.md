# 自己部署一份

照順序做就好。每一步都寫了做完應該看到什麼，不一樣就先看[卡住的時候](#卡住的時候)。

**需要的東西**：[Bun](https://bun.sh)、[Node.js 24](https://nodejs.org)、Git，和一個 [Convex](https://www.convex.dev) 帳號（免費方案就夠）。網頁、後端、資料庫和照片都放在 Convex，不需要其他主機，也不需要自己的網域。指令在 macOS、Linux 和 Windows 都一樣。

這裡只講部署。備份、金鑰遺失、活動當天要做什麼，見 [RUNBOOK](RUNBOOK.md)。

| 步驟 | 做完會有 |
| --- | --- |
| [1. 在自己的電腦執行](#1-在自己的電腦執行) | 自己的電腦上可以打開 |
| [2. 部署到正式環境](#2-部署到正式環境) | 一個所有人都能打開的網址 |
| [3. 確認部署成功](#3-確認部署成功) | 確定它真的能用 |
| [4. 用自己的短網址](#4-用自己的短網址)（選做） | 比較短的連結 |
| [5. 測試區](#5-測試區)（選做） | 改程式之後，先用手機試的地方 |
| [6. 更新和退回](#6-更新和退回) | 換成新版，或退回上一版 |

## 1. 在自己的電腦執行

```bash
git clone https://github.com/Lyle-Stack/secret-angel.git
cd secret-angel
bun install
bunx convex dev          # 登入，選「新專案」。第一次會因為還沒有金鑰而停下來，這是正常的
bun run setup:keys       # 產生兩把金鑰，直接存進 Convex，不會顯示，也不會寫進檔案
bunx convex dev          # 再執行一次。看到 Convex functions ready! 之後，讓它一直開著
```

另外開一個終端機：

```bash
bun run setup:admin      # 輸入名稱和 4 碼密碼，建立第一位最高管理員
bun run dev              # 打開畫面上的網址，後台在 /admin
```

`bunx convex dev` 會把網址寫進 `.env.local`。這個檔案不會被 commit。
不想註冊也可以先試：先設定環境變數 `CONVEX_AGENT_MODE=anonymous`，再執行同樣的指令，後端就只在自己的電腦上。

### 用本機還是雲端

| 環境 | 用在哪裡 | 特性 |
| --- | --- | --- |
| 本機 | 平常寫程式 | 最快，不佔用量。只有自己的電腦連得到，而且要開著 `bunx convex dev` |
| 雲端開發環境（**測試區**） | 用手機測試、給別人試玩、彩排 | 有真正的 `https://….convex.site` 網址 |
| 正式環境 | 真正的活動 | 只有 `bun run deploy` 和帶 `--prod` 的指令會更新它 |

```bash
bunx convex deployment select dev       # 換到雲端開發環境
bunx convex deployment select local     # 換回本機
```

三個環境的資料和環境變數**互不相通**，每個都要各自設定 `PIN_KEY` 和 `PIN_PEPPER`，各自建立管理員。

### 產生測試活動

只在開發環境做，**正式環境絕對不要設定 `ALLOW_DEV_SEED`**：

```bash
bunx convex env set ALLOW_DEV_SEED yes
bunx convex run dev:seed                          # 19 人、2 輪，回傳所有代碼和密碼
bunx convex run dev:seed '{"isOver":true}'        # 輪次已結束、內容都填好，可以直接揭曉
```

## 2. 部署到正式環境

依序執行：

```bash
bun run check && bun run typecheck && bun run test
bun run setup:keys --prod      # 1. 先設定正式環境的金鑰，否則部署會失敗
bun run deploy                 # 2. 建置網頁、部署後端、上傳網頁。最後一行是正式網址
bun run setup:admin --prod     # 3. 建立正式環境的最高管理員
```

4. **備份金鑰**：Convex Dashboard → 選 Production → Settings → Environment Variables，把 `PIN_KEY` 和 `PIN_PEPPER` 存進密碼管理工具。遺失的話，所有密碼都要重設。

部署是從自己的電腦執行，不經過 GitHub，所以 GitHub 上不需要放任何密鑰。

## 3. 確認部署成功

- [ ] 打開 `https://<部署名稱>.convex.site`，看得到首頁和任務庫。
- [ ] 打開 `/admin` 登入，建立一場小活動，匯入 3 個假名字，用手機打開其中一人的連結登入。最後刪除這場活動。
- [ ] 執行 `bunx convex env list --prod --names-only`，有 `PIN_KEY` 和 `PIN_PEPPER`，**沒有** `ALLOW_DEV_SEED`。
- [ ] 把網址貼到 LINE，看得到標題和圖片，見[檢查分享預覽](#檢查分享預覽)。

`convex.site` 這個網址在正式環境也是免費的，可以直接使用。覺得太長，就接著做下一步。

## 4. 用自己的短網址

後台複製出來的連結可以用短網址開頭，例如 `https://go.example.com/angel?j=…`。短網址服務把人轉到 `https://<部署名稱>.convex.site/?j=…`，首頁看到參數就打開對應的頁面。

| 連結 | 打開的頁面 |
| --- | --- |
| `?j=<代碼>` | 個人連結 `/j/<代碼>` |
| `?e=<代碼>` | 活動連結 `/e/<代碼>` |
| `?admin=1` | 後台 `/admin` |

任何短網址服務都可以用，條件是它會**保留 `?` 後面的參數**。路徑不用保留，所以一個短網址就夠所有人用。

1. 建立一個短網址，目標填 `https://<部署名稱>.convex.site/`。沒有短網址服務的話，用下面的 Cloudflare 做法。
2. 打開 `<短網址>?admin=1`，應該會到後台的登入頁。到了首頁（輸入姓名的那一頁），就是參數沒有被保留。
3. 在專案資料夾建立 `.env.production.local`（不會被 commit）：

   ```
   VITE_LINK_URL=https://go.example.com/angel
   ```

4. `bun run deploy`。這個設定是在建置時寫進網頁的，改了就要再部署一次。
5. 登入後台複製一份文案，用手機打開裡面的連結試一次，再發給大家。

打開之後，網址列顯示的是 `convex.site`。登入狀態也在那裡，所以之後才加短網址，或是更換短網址，已經登入的人都不受影響。測試區不會用到這個設定。

### 用 Cloudflare 做短網址（免費）

網域要先在 Cloudflare 管理。

1. Cloudflare Dashboard → 選你的網域 → **Rules → Overview → Create rule → Redirect Rule**，選 **Wildcard pattern**：

   | 欄位 | 填什麼 |
   | --- | --- |
   | Request URL | `https://go.example.com/*` |
   | Target URL | `https://<部署名稱>.convex.site/${1}` |
   | Status code | `302` |

   `${1}` 就是 `*` 的內容，參數也包含在裡面，**一定要有**。
2. 如果畫面提示要新增 DNS 紀錄就照做。沒有提示的話，到 **DNS → Records** 確認有 `go` 這一筆，而且是 **Proxied**（橘色的雲）。都沒有就新增一筆：類型 `A`，名稱 `go`，內容 `192.0.2.1`，Proxied。這個位址只是佔位，不會真的連過去。
3. `VITE_LINK_URL` 填 `https://go.example.com`，接著做上面的第 4、5 步。

### 想讓網址列也顯示自己的網域

這時要用 Cloudflare Worker 把網頁轉送過去，取代上面的轉址規則。一樣免費，遊戲的即時資料仍然由瀏覽器直接連到 Convex。**要在把連結發給組員之前做好**，登入狀態跟著網址走，換了每個人都要重新登入。

1. Cloudflare Dashboard → **Workers & Pages** → 建立一個 Worker（選最簡單的 Hello World 範本）→ 部署。
2. 按 **Edit code**，整份換成下面這段，第一行改成你的正式網址，再部署一次：

   ```js
   const SITE = "https://<部署名稱>.convex.site";

   export default {
     fetch(request) {
       const { pathname, search } = new URL(request.url);
       return fetch(new Request(SITE + pathname + search, request));
     },
   };
   ```

3. 這個 Worker 的 **Settings → Domains & Routes → Add → Custom Domain**，輸入你的網域。DNS 紀錄和 HTTPS 憑證會自動建立。這個名稱已經有 DNS 紀錄的話，要先刪掉舊的。
4. `VITE_LINK_URL` 填這個網域，再執行一次 `bun run deploy`。

Worker 免費方案每天有 10 萬次請求，打開一次網頁大約用 10 到 20 次。Convex 也有內建的自訂網域，但需要付費的 Convex Pro。

### 檢查分享預覽

把網址貼到 LINE 或 Facebook，應該看到「神秘小天使」和天使的圖。用短網址也一樣，預覽採用的是轉址後的網頁。預覽會被快取，改過圖片後 Facebook 要用[分享偵錯工具](https://developers.facebook.com/tools/debug/)重新抓取，LINE 則在網址後面加上 `?v=2` 就會當成新的網址。

所有頁面共用同一組標題和圖片，設定在 `index.html`，圖片是 `public/og.png`（1200×630，裁成 4:3 很完整，裁成 1:1 只會少一點翅膀尖端）。

要換圖片的顏色：`bun run dev`，打開 `/scripts/og-image.html`，網址後面加 `?color=blue` 或 `?color=red`，在圖上按右鍵另存成 `public/og.png`。其他顏色在 `scripts/og-image.ts` 最上面調整，天使本身是純文字，在 `src/assets/angel.txt`，404 頁面用的也是它。

## 5. 測試區

雲端的開發環境：有真正的網址，可以用手機試，資料和正式環境分開。只想用現成的版本就不需要。

第一次：

1. `bunx convex deployment select dev`，換到雲端開發環境。
2. `bun run setup:keys`，設定這個環境自己的金鑰。
3. 建立 `.env.test-area`（不會被 commit），內容只有一行 `CONVEX_DEPLOYMENT=dev:<名稱>`，名稱在 `.env.local` 裡。
4. `bun run deploy:test`，放上後端和網頁。網址是 `https://<名稱>.convex.site`。
5. `bun run setup:admin`，建立這個環境自己的管理員。
6. `bunx convex deployment select local`，換回本機繼續寫程式。

之後每次更新只要 `bun run deploy:test`。它把最新的 commit（後端和網頁）放到測試區，網址不變，資料保留。它只接受 `dev:` 開頭的環境，而且有還沒 commit 的修改時會停下來。
對測試區執行其他指令時加上 `--env-file .env.test-area`，例如 `bunx convex run dev:seed --env-file .env.test-area`。

## 6. 更新和退回

每次更新都照這個順序：

1. 沒有活動正在進行。進行中盡量不要更新，**揭曉當天絕對不要**。
2. `bun run check && bun run typecheck && bun run test`，全部通過。
3. 有測試區的話，先 `bun run deploy:test`，用手機走一遍改過的地方。
4. [備份資料](RUNBOOK.md#備份和還原)。資料表（`convex/schema.ts`）有改動時一定要做。
5. `bun run deploy`。它會直接更新正在使用的網站，資料不受影響。
6. 重新整理網頁，登入後台看一場現有的活動。

**退回上一版**：`git switch --detach <上一版的 commit>`，`bun install`，再 `bun run deploy`。之後用 `git switch main` 回來。退回的只有程式，資料不變。新版如果多了資料欄位，舊版可能因為不認得而部署失敗，這時改用新的 commit 修正，不要硬退。

## 卡住的時候

| 看到什麼 | 原因和做法 |
| --- | --- |
| `PIN_KEY, PIN_PEPPER are declared as required` | 這個環境還沒有金鑰。`bun run setup:keys`，正式環境加 `--prod` |
| `setup:keys` 說金鑰已經存在 | 正常，它不會覆蓋。**不要加 `--force`**，原本的密碼會全部失效 |
| 網頁打得開，但是一直停在「載入中」 | `bunx convex dev` 沒有開著，或 `.env.local` 的網址是別的環境 |
| 部署成功，網頁卻沒有變 | 部署到別的環境了。看 `bun run deploy` 最後一行的網址，是不是你打開的那個 |
| `VITE_LINK_URL 要是 https:// 開頭的完整網址` | 改 `.env.production.local`。不用短網址就把那一行刪掉 |
| `React Compiler compiled nothing` | 建置設定壞了，見 [ADR 0012](adr/0012-react-compiler.md) |
| `deploy:test` 說還有沒 commit 的改動 | 先 commit。測試區只放已 commit 的版本 |
