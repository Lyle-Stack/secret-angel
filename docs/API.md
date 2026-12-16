# 路由、函式與錯誤

> 畫面內容看 [SPEC.md](SPEC.md) 第 12 節，這裡說明每個畫面接哪些函式。

## 路由

實際網址在前面加上 `/#`，例如 `/#/j/<碼>`，原因見 [ADR 0001](adr/0001-vite-spa-on-convex.md)。文件中一律省略 `/#`。

| 路徑 | 畫面 | 需要 |
| --- | --- | --- |
| `/` | 「請使用主辦人給你的連結」 | — |
| `/e/:code` | 8 登入；登入後依狀態顯示 9、12 或 13 | 組員 |
| `/e/:code/guess` | 10 猜測 | 組員 |
| `/e/:code/me` | 11 個人設定 | 組員 |
| `/e/:code/home` | 9 主頁（Reveal 之後唯讀） | 組員 |
| `/j/:code` | 8 個人連結登入，成功後轉到 `/e/:code` | — |
| `/admin` | 1 登入或 2 總覽 | 管理員 |
| `/admin/:eventId/players` | 3 | 管理員 |
| `/admin/:eventId/pairing` | 4 | 管理員 |
| `/admin/:eventId/missions` | 5 | 管理員 |
| `/admin/:eventId/rounds` | 6 | 管理員 |
| `/admin/:eventId/reveal` | 7 | 管理員 |
| `/stage/:eventId` | 12 或 13 的投影版，沒有任何控制項 | 管理員 |

`/j/` 和 `/e/` 的代碼先用格式檢查（剛好 7 碼、都在字母表內），不符就直接顯示連結無效，不查資料庫。

投影頁和後台共用同一個瀏覽器的登入狀態。若投影用另一台電腦，就在那台登入後台，結束後登出。

## 共用規則

- 除了登入和連結查詢，每個公開函式都有 `token` 引數，並由共用的包裝函式換成身分。handler 只能從包裝後的 `ctx` 取得「我是誰」，**不接受用戶端傳來的玩家 ID 當身分**。
- 四種包裝：`playerQuery`、`playerMutation`、`adminQuery`、`adminMutation`。後兩種需帶 `eventId` 並檢查權限；`superMutation` 再多檢查角色。
- 所有公開函式都寫 `args` 和 `returns` 驗證。
- 時間判斷只在 mutation 裡做。query 不使用 `Date.now()`。
- 登入失敗要**回傳結果，不能丟出錯誤**。丟出錯誤會讓整筆交易復原，錯誤次數就不會被記住，登入鎖定形同虛設。

## 函式

### `auth`

| 函式 | 說明 |
| --- | --- |
| `auth.lookup({ kind, code })` query | 活動名稱和說明，或 `null` |
| `auth.loginByName({ eventCode, name, pin })` | 組員，活動連結 |
| `auth.loginByLink({ linkCode, pin })` | 組員，個人連結。同時回傳活動代碼 |
| `auth.loginAdmin({ name, pin })` | 管理員 |
| `auth.logout({ token })` | 刪除該 session |
| `auth.clock()` mutation | 伺服器時間，用戶端算出時差後顯示倒數 |

登入回傳：

```ts
| { ok: true, token, eventCode? }
| { ok: false, reason: "wrong", remaining: number }
| { ok: false, reason: "locked", retryAfterMs: number }
| { ok: false, reason: "busy", retryAfterMs: number }   // 來源限流
```

### `player`（組員）

| 函式 | 可用狀態 |
| --- | --- |
| `player.home()` query：活動、我、小主人、任務、紀錄、輪次、名單、我的猜測 | 全部（內容依[可見度表](DATA-MODEL.md#誰看得到什麼)） |
| `player.saveGuess({ roundId, targetId, reason })` | Active，在該輪時間內，而且自己沒有離開 |
| `player.saveLog({ text })` | Active |
| `player.setLogPhoto({ bytes \| null })` | Active |
| `player.saveDisplayName({ displayName })` | Active |
| `player.setAvatar({ bytes \| null })` | Active |

### `reveal`（組員和投影共用）

| 函式 | 說明 |
| --- | --- |
| `reveal.view({ eventId })` query | Reveal：目前階段、進度、目前一筆或清單、排行榜。組員和管理員拿到**完全相同**的內容 |
| `results.view({ eventId })` query | Finished：頒獎台、積分表、傳愛鏈、任務牆 |

### `admin`

| 函式 | 可用狀態 |
| --- | --- |
| `admin.events()`、`admin.event({ showAnswers })` query | 全部 |
| `admin.createEvent({ name, description })`（Super） | — |
| `admin.updateEvent(…)` | Finished 之前 |
| `admin.importPlayers({ rows })` | Draft |
| `admin.updatePlayer({ playerId, name?, displayName? })` | Reveal 之前 |
| `admin.resetPin({ playerId })` | 全部 |
| `admin.credentials()` mutation：解密並回傳姓名、連結代碼、密碼 | 全部 |
| `admin.removePlayer({ playerId })` | Draft；【完整版】Active：沒有任何猜測紀錄、剩下至少 3 人，並自動接好配對 |
| `admin.setLeft({ playerId, hasLeft, countsInScore })` | Active、Reveal、Finished。`countsInScore` 只在 Active 可改；不納入計分的人在 Active 之後不能改回沒離開 |
| `admin.saveMission(…)`、`setMissionImage(…)`、`removeMission(…)` | Reveal 之前 |
| `admin.savePairing({ expectedVersion, rows: [{ angelId, wardId, missionId }] })` | Draft（可不完整）、Active（每人都有小主人和任務卡，而且合法） |
| `admin.randomPairing({ expectedVersion, mode: "fill" \| "all" })` | Draft |
| `admin.dealMissions({ expectedVersion })` | Draft |
| `admin.saveRound(…)`、`removeRound(…)`、`setMaxGuesses(…)` | Reveal 之前 |
| `admin.start()`：回傳成功或缺漏清單 | Draft |
| `admin.beginReveal()` | Active，而且伺服器時間已到最後一輪的結束時間 |
| `admin.cancelReveal()`：返回 Active | Reveal，而且 `everRevealed = false` |
| `admin.revealMove({ from: { stage, shown }, move })` | Reveal。`move`：`next`、`back`、`all`、`stage` |
| `admin.revealPreview()` query：下一筆 | Reveal，要按顯示答案才訂閱 |
| `admin.setChampion({ playerId \| null })` | Reveal 的結算總覽 |
| `admin.finish()` | Reveal 的結算總覽 |
| 【完整版】`admin.setContentHidden({ kind, id, hidden })` | 全部 |
| 【完整版】`admin.saveEventAdmin(…)`、`assignEventAdmin(…)`、`deleteEvent(…)`（Super） | — |

`admin.event` 的每位組員帶有相關猜測筆數（猜過和被猜的合計），給關閉「納入計分」前的提醒使用。

草稿版也要有 `setContentHidden` 的內部函式版，讓開發者能在現場緊急隱藏內容。

### 內部函式

| 函式 | 用途 |
| --- | --- |
| `bootstrap.createSuperAdmin({ name, pin })` | 建立第一位管理員，只能從 CLI 或 Dashboard 執行 |
| `bootstrap.resetAdminPin({ name, pin })` | 管理員忘記密碼時 |
| `dev.seed({ players, rounds })` | 只在開發環境建立測試活動；正式環境直接拒絕 |

## 錯誤

可預期的拒絕用 `ConvexError({ code, ...資料 })`，前端把 `code` 對應成中文。其他錯誤顯示「發生問題，請再試一次」，並保留使用者輸入。

| code | 給使用者的話 |
| --- | --- |
| `signed-out` | 登入已失效，請重新登入 |
| `not-found` | 找不到這個頁面 |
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
| `in-use` | 正在使用中，不能刪除 |
| `too-fast` | 操作太頻繁，請 X 秒後再試 |
