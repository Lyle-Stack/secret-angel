# 操作手冊

## 第一次設定

需要 Bun 和 Node.js 24。以下指令在 macOS、Linux 和 Windows 都一樣。

```bash
bun install
bunx convex dev          # 選「新專案」。第一次會因為還沒有金鑰而停下來，這是正常的
bun run setup:keys       # 產生兩把金鑰，直接存進 Convex，不會顯示，也不會寫進檔案
bunx convex dev          # 再執行一次，讓它一直開著
```

另外開一個終端機：

```bash
bun run setup:admin      # 輸入名稱和 4 碼密碼，建立第一位最高管理員
bun run dev              # 打開畫面上的網址，後台在 /admin
```

`bunx convex dev` 會把網址寫進 `.env.local`。這個檔案不會被 commit。
不想註冊 Convex 也可以先試：先設定環境變數 `CONVEX_AGENT_MODE=anonymous` 再執行，後端就只在自己的電腦上。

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

### 測試活動和上傳網頁

測試活動（只限開發環境，**正式環境絕對不要設定 `ALLOW_DEV_SEED`**）：

```bash
bunx convex env set ALLOW_DEV_SEED yes
bunx convex run dev:seed                          # 19 人、2 輪，回傳所有代碼和密碼
bunx convex run dev:seed '{"isOver":true}'        # 輪次已結束、內容都填好，可以直接揭曉
```

把網頁上傳到目前選的開發環境：`bunx @convex-dev/static-hosting upload --build`。**不要加 `--prod`**，那會更新正式網站。

### 更新測試區

```bash
bun run deploy:test
```

把最新的 commit（後端和網頁）放到測試區，網址不變，資料保留。第一次使用前，建立 `.env.test-area`（不會被 commit），內容只有一行 `CONVEX_DEPLOYMENT=dev:<名稱>`。

這個指令只接受 `dev:` 開頭的環境，而且有還沒 commit 的修改時會停下來。平常用的本機設定不受影響。
對測試區執行其他指令時加上 `--env-file .env.test-area`，例如 `bunx convex run dev:seed --env-file .env.test-area`。

### 金鑰和管理員

| 金鑰 | 用途 | 遺失或換掉的話 |
| --- | --- | --- |
| `PIN_KEY` | 加密組員的密碼，主辦人才能再查看 | 看不到原本的密碼，組員也無法登入，只能全部重設 |
| `PIN_PEPPER` | 保護管理員的密碼 | 所有管理員都無法登入，只能重設 |

- `bun run setup:keys` 發現已經有金鑰時會停下來，不會覆蓋。**不要加 `--force`。**
- 本機、測試區和正式環境各用不同的金鑰，各自建立管理員。
- 兩個指令後面都可以加 Convex 的選項，例如 `--prod`，或 `--env-file .env.test-area`。
- 管理員名稱不要用本名或暱稱，原因見 [SECURITY.md](SECURITY.md)。
- 最高管理員忘記密碼：到 Convex Dashboard 的 Functions，執行 `bootstrap:resetAdminPin`。

## 部署到正式環境

### 第一次

依序執行：

```bash
bun run check && bun run typecheck && bun run test
bun run setup:keys --prod      # 1. 先設定正式環境的金鑰，否則部署會失敗
bun run deploy                 # 2. 建置網頁、部署後端、上傳網頁。最後一行是正式網址
bun run setup:admin --prod     # 3. 建立正式環境的最高管理員
```

4. 備份金鑰：Convex Dashboard → 選 Production → Settings → Environment Variables，把 `PIN_KEY` 和 `PIN_PEPPER` 存進密碼管理工具。
5. 確認正式環境**沒有** `ALLOW_DEV_SEED`：`bunx convex env list --prod --names-only`。
6. 打開 `https://<部署名稱>.convex.site/admin` 登入，建立一場小活動走一遍，再刪除。

`convex.site` 這個網址在正式環境也是免費的，可以直接使用。覺得太長，就接著做下面的「用自己的短網址」。

### 之後更新

```bash
bun run deploy
```

它會直接更新正在使用的網站，資料不受影響。活動進行中盡量不要更新，揭曉當天絕對不要。
部署是從自己的電腦執行，不經過 GitHub，所以 GitHub 上不需要放任何密鑰。

## 用自己的短網址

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

## 活動前

- [ ] 建立活動、匯入名單。主辦人自己也在名單裡（要玩的話）。
- [ ] 建任務卡，隨機配對，隨機發卡。避雷模式下確認「還沒配對 0 人、未發卡 0 人」。
- [ ] 設定兩輪的時間和配分。
- [ ] 啟動。**啟動後不能再加人**，先確認名單齊全。
- [ ] 把每個人的連結和密碼**私訊**給本人，不要貼在群組。
- [ ] 請大家在第一輪開始前先登入一次。

## 活動中

| 狀況 | 處理 |
| --- | --- |
| 忘記密碼 | 名單頁查看，或重新產生後再私訊 |
| 連結打不開或無法上傳照片 | 改用 Safari 或 Chrome 開啟 |
| 有人錯過截止 | 在下一輪開始前延長該輪時間。兩輪時間相連時，先把下一輪往後移 |
| 有人離開 | 名單頁打開「已離開」。很早就離開、不想讓那幾票影響分數，再關掉「納入計分」。不用重新配對 |
| 有人只缺席一輪 | 打開「已離開」，回來時關掉 |
| 想提早揭曉 | 刪除還沒有猜測的未來輪次，再把最後一輪改到已過去的整點時段，例如 20:30 時把 20:00–21:00 改成 19:00–20:00。會和前一輪重疊時，先把前一輪往前移 |
| 登入被鎖住 | 等畫面上的倒數結束。首頁和後台最久會鎖 1 小時。名單上的人請改用自己的專屬連結；最高管理員用已經登入的裝置 |
| 名單有重名 | 改成王大明A、王大明B，並告訴本人用哪個名字登入 |

## 揭曉當天

前一天：
- [ ] 確認之後不再部署。
- [ ] 投影電腦和控制用的裝置先登入後台。登入永久有效，當天就不怕帳號被人故意鎖住。
- [ ] 用測試活動完整按過一次揭曉（做法見下方「快速彩排」）。
- [ ] 檢查每輪完成度，催還沒猜的人。

開始前 30 分鐘：
- [ ] 從控制台打開投影頁並全螢幕。
- [ ] 關閉電腦休眠和通知。
- [ ] 控制台放在另一個螢幕或手機上，不要投影出去。
- [ ] 檢查有沒有要隱藏的內容（後台的「內容審查」頁）、有沒有人離開，以及那些人要不要納入計分。按「開始揭曉」後就不能改計分。
- [ ] 確認網路，準備手機熱點。

流程：
1. 最後一輪結束後，按「開始揭曉」。按錯的話，在揭曉第一筆之前都可以返回。
2. 逐筆揭曉各輪。時間不夠就用「本輪一鍵全開」。
3. 終極真相建議逐位揭曉，這是高潮。
4. 並列第一時現場投票，指定總冠軍。
5. 公布，請大家在手機上回顧。

活動結束後：
- 大家看完了，到「揭曉」頁按「關閉活動」。參加者從此看不到名字、留言和照片，需要時可以重新開放。
- 確定不再需要，就從活動總覽刪除。照片也會一起刪掉，無法復原。

節奏參考：19 人、2 輪最多 57 步。每步 15 秒約 14 分鐘，每步 30 秒約 29 分鐘。

### 快速彩排

最快的做法是在測試區建立一個 `isOver` 的測試活動（見「測試活動和上傳網頁」），登入後台就能按「開始揭曉」。

想連猜測一起練習，或要在正式環境彩排時，用下面的做法。輪次以整點計算，但不用真的等。以 20:30 為例：

1. 建立 3 人以上的測試活動，第 1 輪設 20:00–21:00，啟動，每人送出猜測。
2. 把第 1 輪改成 18:00–19:00。已送出的猜測會保留。
3. 新增第 2 輪 20:00–21:00，每人送出猜測，再改成 19:00–20:00。
4. 最後一輪已結束，可以按「開始揭曉」。

## 出狀況時

| 狀況 | 處理 |
| --- | --- |
| 投影停住 | 重新整理。進度存在伺服器，不會遺失 |
| 要隱藏某段文字或照片 | 後台的「內容審查」頁，打開那一筆的「隱藏」。關掉就恢復 |
| 活動管理員忘記密碼 | Super Admin 在「管理員」頁重設 |
| 按太快 | 「回到上一筆」，分數會正確還原 |
| 部署後壞掉 | 用 git 回到上一個版本再部署。資料表有改動時要先確認相容 |
| 網路中斷 | 手機熱點。重新連線後會自動同步 |
| Super Admin 忘記密碼 | 在 Dashboard 執行 `bootstrap.resetAdminPin` |
