# 路由、函式與錯誤

> 畫面內容看 [SPEC.md](SPEC.md) 第 12 節，這裡說明每個畫面接哪些函式。

## 路由

| 路徑 | 畫面 | 需要 |
| --- | --- | --- |
| `/` | 首頁：組員的登入框；登入過的瀏覽器改成「進入遊戲」（每場活動一個）和「後台」。另外有管理員登入和「登出」的按鈕，以及任務庫（讀 `/library.json`，可以搜尋和按標籤篩選，按一張卡看大圖和完整說明） | — |
| `/e/:code` | 8 登入；登入後依狀態顯示 9、12 或 13 | 組員 |
| `/e/:code/guess` | 10 猜測 | 組員 |
| `/e/:code/me` | 11 個人設定 | 組員 |
| `/e/:code/home` | 9 主頁，Reveal 之後唯讀 | 組員 |
| `/?j=`、`/?e=`、`/?admin=1` | 短網址用，轉到 `/j/:code`、`/e/:code`、`/admin` | — |
| `/j/:code` | 8 個人連結登入，成功後轉到 `/e/:code` | — |
| `/admin` | 1 登入或 2 總覽。活動管理員只有一場時轉到那場的 `/players`；從遊戲按「後台」過來時，轉到同一場 | 管理員 |
| `/admin/:eventId/players` | 3 | 管理員 |
| `/admin/:eventId/pairing` | 4 | 管理員 |
| `/admin/:eventId/missions` | 5 | 管理員 |
| `/admin/:eventId/rounds` | 6 | 管理員 |
| `/admin/:eventId/content` | 6 的內容審查 | 管理員 |
| `/admin/:eventId/reveal` | 7 | 管理員 |
| `/admin/accounts` | 2 的管理員列表 | Super Admin |
| `/stage/:eventId` | 12 或 13 的投影版，沒有任何控制項 | 管理員 |
| 其他 | 404 | — |

`/j/` 和 `/e/` 的代碼先用格式檢查（剛好 7 碼、都在字母表內），不符就直接顯示連結無效，不查資料庫。

投影頁和後台共用同一個瀏覽器的登入狀態。若投影用另一台電腦，就在那台登入後台，結束後到首頁登出。

## 共用規則

- 除了登入和連結查詢，每個公開函式都有 `token` 引數，並由共用的包裝函式換成身分。handler 只能從包裝後的 `ctx` 取得「我是誰」，**不接受用戶端傳來的玩家 ID 當身分**。
- 包裝有八種：`playerQuery`、`playerMutation`；`viewerQuery` 給揭曉頁，這場活動的組員和管理員都能用；`adminQuery`、`adminMutation` 需帶 `eventId` 並檢查權限；`accountQuery` 給不屬於單一活動的資料（活動清單）；`superQuery`、`superMutation` 再多檢查角色。活動關閉後，組員的包裝一律回 `event-closed`，登入狀態保留。組員和管理員的寫入都有限流。
- 所有公開函式都寫 `args` 和 `returns` 驗證。
- 時間判斷只在 mutation 裡做。query 不使用 `Date.now()`。
- 登入失敗要**回傳結果，不能丟出錯誤**。丟出錯誤會讓整筆交易復原，錯誤次數就不會被記住，登入鎖定形同虛設。

## 函式

### `auth`

| 函式 | 說明 |
| --- | --- |
| `auth.lookup({ kind, code })` query | 活動名稱、說明和 `isClosed`，或 `null` |
| `auth.loginByName({ eventCode, name, pin })` | 組員，活動連結 |
| `auth.loginByLink({ linkCode, pin })` | 組員，個人連結 |
| `auth.loginAtFront({ name, pin })` | 組員，首頁。由密碼決定是哪一場活動 |
| `auth.loginAdmin({ name, pin })` | 後台帳號，或名單上的活動管理員 |
| `auth.logout({ token })` | 刪除該 session |
| `auth.clock()` mutation | 伺服器時間，用戶端算出時差後顯示倒數 |

登入回傳：

```ts
| { ok: true, token, player? }                          // 管理員。player 只有名單上的管理員才有：{ eventCode, eventId, linkCode }，同一個 token 也能玩
| { ok: true, token, eventCode, linkCode }              // 組員。linkCode 是自己的，讓個人連結下次直接打開
| { ok: false, reason: "wrong", remaining: number }
| { ok: false, reason: "locked", retryAfterMs: number }
| { ok: false, reason: "busy", retryAfterMs: number }   // 來源限流
| { ok: false, reason: "bad-link" }                     // 連結的代碼不存在
| { ok: false, reason: "closed" }                       // 活動已關閉
| { ok: false, reason: "several" }                      // 不只一場活動有這個姓名和密碼，只有首頁和 /admin 會出現
```

### `player`（組員）

| 函式 | 可用狀態 |
| --- | --- |
| `player.home()` query：活動、我、小主人、任務、紀錄、輪次、名單、我的猜測 | 全部（內容依[可見度表](DATA-MODEL.md#誰看得到什麼)） |
| `player.openAdmin({ adminToken })`：給也是管理員的組員，回傳後台用的 token。瀏覽器已有的 `adminToken` 能管理這場時回傳 `null` | 全部 |
| `player.saveGuess({ roundId, targetId, reason })` | Active，在該輪時間內，而且自己沒有離開 |
| `player.saveLog({ text })` | Active |
| `player.setLogPhoto({ bytes \| null })` | Active |
| `player.saveDisplayName({ displayName })` | Active |
| `player.setAvatar({ bytes \| null })` | Active |

### `reveal`（組員和投影共用）

| 函式 | 說明 |
| --- | --- |
| `reveal.view({ eventId })` query | 回傳 `{ event, reveal, results }`。Reveal 時 `reveal` 是目前階段、進度、目前一筆或清單、排行榜；Finished 時 `results` 是頒獎台、積分表、傳愛鏈、任務牆；其他時候兩者都是 `null`。組員和管理員拿到**完全相同**的內容 |

### `admin`

依畫面分檔，下表省略開頭的 `admin.`，例如 `events.list` 就是 `admin.events.list`。

| 函式 | 可用狀態 |
| --- | --- |
| `events.list()`、`events.get({ showAnswers })` query | 全部 |
| `events.create({ name, description })`（Super） | — |
| `events.update({ name, description })` | Finished 之前 |
| `events.setClosed({ isClosed })`：關閉或重新開放 | Finished |
| `events.remove({ name })`（Super）：`name` 要和活動名稱相同 | 全部 |
| `players.importRows({ rows: [{ name, displayName? }] })` | Draft |
| `players.rename({ playerId, name })` | Reveal 之前 |
| `players.resetPin({ playerId })`：換新密碼，登出那個人的所有裝置，並解除那個人連結的鎖定 | 全部 |
| `players.credentials()` mutation：解密並回傳姓名、連結代碼、密碼。`PIN_KEY` 換過時，密碼是 `null`，要重設。`pinChangedAt` 和 `events.get` 的不同時，表示密碼已經換過，畫面會收起舊的 | 全部 |
| `players.remove({ playerId })` | Draft；Active 時要沒有任何猜測紀錄、剩下至少 3 人，並自動接好配對 |
| `players.setLeft({ playerId, hasLeft, countsInScore })` | Active、Reveal、Finished。`countsInScore` 只在 Active 可改；不納入計分的人在 Active 之後不能改回沒離開 |
| `missions.save({ missionId \| null, title, body })`、`missions.setImage({ missionId, bytes \| null })`、`missions.remove({ missionId })` | Reveal 之前 |
| `missions.addMany({ cards: [{ title, body, image? }] })`：一次新增幾張，回傳實際加入的張數。給「從任務庫加入」用。標題已經在這場活動裡的（或同一次呼叫裡重複的）會略過：不算錯誤，不存檔案，也不算進 10 張配圖、60 張上限和限流。每張的文字照 `save` 的規則檢查，`image` 是配圖的位元組，照 `setImage` 的規則檢查後存成這場活動自己的檔案。一次最多帶 10 張配圖（Convex 一個 mutation 最多存 10 個檔案），多的要分幾次呼叫。有一張不合格、超過 60 張或配圖超過 10 張，這一次呼叫就全部不加，也不留下任何檔案 | Reveal 之前 |
| `pairing.save({ expectedVersion, rows: [{ angelId, wardId, missionId }] })` | Draft（可不完整）、Active（每人都有小主人和任務卡，而且合法） |
| `pairing.randomize({ expectedVersion, mode: "fill" \| "all" })` | Draft |
| `pairing.deal({ expectedVersion })` | Draft |
| `rounds.save({ roundId \| null, startsAt, endsAt, 三個配分 })`、`rounds.remove({ roundId })`、`rounds.setMaxGuesses({ max \| null })` | Reveal 之前 |
| `events.start()`：回傳成功或缺漏清單 | Draft |
| `reveal.begin()` | Active，而且伺服器時間已到最後一輪的結束時間 |
| `reveal.cancel()`：返回 Active | Reveal，而且 `everRevealed = false` |
| `reveal.move({ from: { stage, shown }, move })` | Reveal。`move`：`next`、`back`、`all`、`stage`。`from` 是按下時看到的位置，所以連按兩下只會前進一步 |
| `reveal.control()` query：控制台的狀態，不含答案 | Reveal |
| `reveal.preview()` query：下一筆 | Reveal，要按顯示答案才訂閱 |
| `reveal.setChampion({ playerId \| null })` | Reveal 的結算總覽。`null`（取消指定）在 Reveal 的任何一步都可以 |
| `reveal.finish()` | Reveal 的結算總覽 |
| `content.list()` query：全部猜測理由和冒險紀錄，要按顯示答案才訂閱 | 全部 |
| `content.setHidden({ isHidden, target })`：`target` 是 `{ guessId }` 或 `{ logId }`，所有畫面立即生效 | 全部 |
| `accounts.me()` query：登入的人的名稱和角色。任何管理員都能呼叫，當管理員的組員回 `event`。「匯出 JSON」按鈕靠它決定要不要顯示 | — |
| `accounts.list()` query、`accounts.create({ name, eventIds })`、`accounts.resetPin({ adminId })`、`accounts.setDisabled({ adminId, isDisabled })`、`accounts.setEvents({ adminId, eventIds })`、`accounts.setOfEvent({ eventId, adminIds, playerIds })`（Super，`playerIds` 是也要當管理員的組員）。`list` 也列出 Super Admin，但其他函式都不能更改。新增和重設會回傳新密碼，之後不能再讀取。重設也會解除那個名稱在 `/admin` 的鎖定 | — |

`events.get` 的 `hasOtherEvents` 表示這位管理員有沒有活動總覽可以回去：最高管理員一定有，活動管理員要負責兩場以上。

`events.get` 給已離開的組員帶上相關猜測筆數（猜過和被猜的合計），給關閉「納入計分」前的提醒使用。**只有已離開的人才有**，否則主辦人能從數字看出誰被猜了幾次。

### 任務庫（`public/library.json`）

任務庫**不在資料庫裡**，是 repo 裡的一個檔案，配圖是 `public/images/` 裡的檔案，都跟網站一起部署，任何人都讀得到。能 push 的人才能改，所以沒有相關的查詢或權限。

```json
{
  "tasks": [
    { "title": "標題", "body": "說明", "tags": ["標籤"], "image": "/images/note.webp" }
  ]
}
```

| 欄位 | 規則 |
| --- | --- |
| `title` | 必填，1 到 40 個字，前後不留空白。**不能重複**：程式用標題分辨任務 |
| `body` | 可省略，最多 1000 個字 |
| `tags` | 可省略，最多 3 個，每個 1 到 8 個字，不含空白，不重複 |
| `image` | 可省略或填 `null`。配圖在網站上的路徑，從根目錄寫起：`/images/檔名`，檔案放在 `public/images/`。檔名只用小寫英文、數字和 `-`，副檔名 `webp`、`jpg` 或 `jpeg`。**不接受別的網址**：頁面會直接顯示這個欄位指到的東西 |

- 規則寫在 `shared/library.ts` 的 `checkLibrary`。`shared/library.test.ts` 會檢查這個檔案，寫錯時測試不會過，並指出是第幾個任務、哪裡不對。
- `shared/library-images.test.ts` 檢查每一張配圖：檔案要存在（檔名大小寫也要一樣），內容要真的是 JPEG 或 WebP，不超過 150 KB，而且不帶拍攝資訊（EXIF、XMP、IPTC）。150 KB 比活動收配圖的上限 500 KB 小，因為首頁會把每一張都顯示出來；不收拍攝資訊，因為這些檔案是原樣公開的，裡面可能有地點和時間。
- commit 這個檔案、`public/images/` 裡的檔案，或這些檢查自己的程式時，`lefthook.yml` 會自動跑這兩個測試，加上認圖片格式和拍攝資訊的 `shared/images.test.ts`。
- 瀏覽器讀檔時用同一個函式檢查；讀不到或格式不對，首頁顯示「任務庫暫時無法顯示」。
- 搜尋和標籤篩選都在瀏覽器裡做，比對標題和標籤，全形半形、大小寫視為相同。
- 「從任務庫加入」把勾選的任務用 `missions.addMany` 複製進活動，之後和任務庫互不影響。標題和活動裡的任務卡相同的，視為已經加過，不能再選。伺服器也照同一條規則略過，所以另一個分頁或另一位管理員同時加同一批，也不會出現重複的任務卡。
- 配圖也是複製：瀏覽器先把勾選的配圖全部讀進來，再把位元組交給 `missions.addMany`，伺服器存成這場活動自己的檔案。有一張讀不到（或讀到的不是圖片），就什麼都不加，並說是哪一個任務。
- 一次呼叫最多帶 10 張配圖（`ADD_MAX_PICTURES`：Convex 一個 mutation 最多存 10 個檔案），合計不超過 3 MB（`ADD_MAX_BYTES`：一次呼叫的引數上限是 16 MiB）。超過時瀏覽器分成幾次呼叫，每一次各自「全部加入或全部不加」。後面的呼叫失敗時，前面加進去的任務卡會留著，訊息會說已經加入幾張，視窗裡標示成已加過，再按一次只送剩下的。加入進行中，這個視窗不能關閉；其他表單儲存中仍然可以關閉（`FormModal` 的 `isKeptWhileBusy` 只有這裡打開）。
- 「匯出 JSON」只有 Super Admin 看得到，在瀏覽器裡把這場活動的任務卡寫成同一個格式的檔案下載，不經過伺服器。只有文字，`image` 一律是 `null`。把內容貼進 `public/library.json` 的 `tasks`，commit 並部署後才會出現在任務庫。

### 內部函式

| 函式 | 用途 |
| --- | --- |
| `bootstrap.createSuperAdmin({ name, pin })` | 建立第一位管理員，只能從 CLI 或 Dashboard 執行 |
| `bootstrap.resetAdminPin({ name, pin })` | 管理員忘記密碼時 |
| `dev.seed({ players, rounds, isOver })` | 只在開發環境建立測試活動；正式環境直接拒絕。`isOver: true` 時輪次已結束、猜測和紀錄都填好，可以直接揭曉 |

## 錯誤

文字的正本在 `shared/errors.ts`。可預期的拒絕用 `ConvexError({ code, ...資料 })`，前端把 `code` 對應成中文。其他錯誤顯示「發生問題，請再試一次」，並保留使用者輸入。

| code | 給使用者的話 |
| --- | --- |
| `signed-out` | 登入已失效，請重新登入 |
| `not-found` | 找不到這個頁面 |
| `event-closed` | 活動已經關閉 |
| `wrong-state` | 活動狀態已改變，請重新整理 |
| `round-closed` | 這一輪已經截止 |
| `round-not-open` | 這一輪還沒開始 |
| `you-left` | 你已離開這場活動，不能再猜測 |
| `rounds-not-over` | 最後一輪還沒結束 |
| `already-revealed` | 已經揭曉過，不能返回 |
| `target-unavailable` | 不能選這位夥伴，請換一位 |
| `target-limit` | 已達猜測上限 |
| `name-taken` | 這個名稱已經有人使用 |
| `invalid-text` | 依欄位說明字數限制 |
| `bad-image` | 無法使用這張圖片，請換一張 |
| `stale` | 有人剛剛改過，已載入最新內容 |
| `pairing-invalid` | 附問題清單：沒有小主人、沒人守護、互相守護 |
| `pairing-impossible` | 剩下的人無法合法配對，請先解除部分配對 |
| `round-overlap` | 和第 X 輪的時間重疊 |
| `round-order` | 不能改變各輪的先後順序 |
| `round-count` | 至少要有 1 輪，最多 4 輪 |
| `round-hour` | 輪次要從整點開始，到整點結束 |
| `round-length` | 結束時間要晚於開始時間 |
| `points-invalid` | 配分要是正整數，而且「被認出」不能小於「搶分」 |
| `max-too-low` | 已經有人猜同一位夥伴超過這個次數，不能調低 |
| `no-missions` | 還沒有任務卡，請先新增 |
| `limit-reached` | 數量已達上限 |
| `in-use` | 正在使用中，不能刪除 |
| `has-guesses` | 這個人猜過別人或被猜過，不能刪除，請改用「已離開」 |
| `too-few-players` | 至少要留下 3 位組員 |
| `name-mismatch` | 輸入的名稱和活動名稱不同 |
| `too-fast` | 操作太頻繁，請 X 秒後再試 |
