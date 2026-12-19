# 資料模型

> 實作 `convex/schema.ts` 的依據。規則的意義在 [SPEC.md](SPEC.md)，選擇的理由在 [adr/](adr/)。

## 資料表

```ts
// 各欄位的 v.optional 代表「可以沒有」，不是「還沒決定」。
admins: {
  role: v.union(v.literal("super"), v.literal("event")),
  name: v.string(),
  nameKey: v.string(),              // 正規化後的名稱，登入比對用
  pinSalt: v.string(),
  pinHash: v.string(),              // HMAC-SHA256(PIN_PEPPER, salt + pin)
  disabledAt: v.optional(v.number()),
}
  .index("by_name_key", ["nameKey"])

events: {
  code: v.string(),                 // /e/<code>，7 碼
  name: v.string(),
  description: v.string(),
  status: v.union("draft", "active", "reveal", "finished"),   // 各為 v.literal
  maxGuessesPerTarget: v.optional(v.number()),  // 沒有 = 不限制（等於輪數）
  pairingVersion: v.number(),       // 每次儲存配對加一，用來擋住過期的儲存
  championId: v.optional(v.id("players")),     // 只在那個人仍是並列第一時有效
  closedAt: v.optional(v.number()), // 只在 finished。有值 = 組員什麼都讀不到
}
  .index("by_code", ["code"])

eventAdmins: { eventId: v.id("events"), adminId: v.id("admins") }
  .index("by_event", ["eventId", "adminId"])
  .index("by_admin", ["adminId"])

players: {
  eventId: v.id("events"),
  name: v.string(),
  nameKey: v.string(),
  displayName: v.optional(v.string()),      // 沒有 = 顯示 name
  displayKey: v.optional(v.string()),
  avatarId: v.optional(v.id("_storage")),
  linkCode: v.string(),             // /j/<code>，7 碼
  pinCipher: v.string(),            // AES-GCM，iv + 密文，base64
  hasLeft: v.boolean(),             // 預設 false
  isOrganizer: v.optional(v.boolean()),     // 也是這場活動的管理員
  countsInScore: v.boolean(),       // 預設 true；只有 hasLeft 時才可為 false
}
  .index("by_event", ["eventId"])
  .index("by_link_code", ["linkCode"])
  .index("by_name_key", ["nameKey"])        // 這兩個用來擋管理員和組員同名
  .index("by_display_key", ["displayKey"])

missions: {
  eventId: v.id("events"),
  title: v.string(), body: v.string(),
  imageId: v.optional(v.id("_storage")),
}
  .index("by_event", ["eventId"])
  .index("by_image", ["imageId"])

missionSets: {                      // 任務卡庫的一組，任何人都讀得到
  name: v.string(), description: v.string(),
  cardCount: v.number(),            // 有幾張卡，列表不用把卡讀出來
  ownerAdminId: v.optional(v.id("admins")),    // 兩個最多有一個：
  ownerPlayerId: v.optional(v.id("players")),  // 當管理員的組員沒有後台帳號
}

missionSetCards: {                  // 從活動的任務卡複製來的
  setId: v.id("missionSets"),
  title: v.string(), body: v.string(),
  imageId: v.optional(v.id("_storage")),       // 和複本是同一個檔案
}
  .index("by_set", ["setId"])
  .index("by_image", ["imageId"])

assignments: {                      // 每位小天使、每條軌道一列，匯入時就建立
  eventId: v.id("events"),
  track: v.number(),                // v1 固定為 1
  angelId: v.id("players"),
  wardId: v.optional(v.id("players")),
  missionId: v.optional(v.id("missions")),
}
  .index("by_event_track", ["eventId", "track"])
  .index("by_angel", ["angelId", "track"])
  .index("by_mission", ["missionId"])

adventureLogs: {                    // 第一次儲存時才建立
  eventId: v.id("events"),
  assignmentId: v.id("assignments"),
  photoId: v.optional(v.id("_storage")),
  text: v.string(),
  updatedAt: v.number(),
  isHidden: v.boolean(),
}
  .index("by_event", ["eventId"])
  .index("by_assignment", ["assignmentId"])

rounds: {
  eventId: v.id("events"),
  number: v.number(),               // 1–4，依開始時間連續編號
  startsAt: v.number(),             // epoch ms，整點
  endsAt: v.number(),               // 不含這一刻
  pointsCorrect: v.number(),        // A
  pointsRecognised: v.number(),     // B，≥ C
  pointsDecoy: v.number(),          // C
}
  .index("by_event", ["eventId", "number"])

guesses: {
  eventId: v.id("events"),
  roundId: v.id("rounds"),
  guesserId: v.id("players"),
  targetId: v.id("players"),
  reason: v.string(),
  updatedAt: v.number(),
  isHidden: v.boolean(),
}
  .index("by_event", ["eventId"])
  .index("by_round_guesser", ["roundId", "guesserId"])
  .index("by_guesser", ["guesserId"])
  .index("by_target", ["targetId"])

reveals: {                          // 按「開始揭曉」時建立，返回 Active 時刪除
  eventId: v.id("events"),
  guessOrder: v.array(v.object({ roundId: v.id("rounds"), guessIds: v.array(v.id("guesses")) })),
  truthOrder: v.array(v.id("players")),
  stage: v.number(),                // 0…N−1 各輪，N 真相，N+1 總覽
  shown: v.number(),
  view: v.union(v.literal("single"), v.literal("all")),
  everRevealed: v.boolean(),        // shown 第一次大於 0 時設為 true，不再改回
}
  .index("by_event", ["eventId"])

sessions: {
  tokenHash: v.string(),            // SHA-256；原始 token 只在瀏覽器
  adminId: v.optional(v.id("admins")),
  playerId: v.optional(v.id("players")),
}
  .index("by_token", ["tokenHash"])
  .index("by_admin", ["adminId"])
  .index("by_player", ["playerId"])

loginGuards: { key: v.string(), fails: v.number(), lockedUntil: v.number() }
  .index("by_key", ["key"])
```

限流用 `@convex-dev/rate-limiter` 元件，它有自己的資料表。

## Convex 不會幫你擋的事

Convex 沒有唯一鍵、外鍵或 CHECK。以下規則只靠 mutation 維持。mutation 是序列化交易，所以「先讀索引、確認沒有、再寫入」是安全的。

| 規則 | 由誰維持 |
| --- | --- |
| 活動代碼、個人連結代碼唯一 | 產生時查索引，碰撞就重抽 |
| 同場姓名與顯示名稱互不相同 | 匯入、改名、改顯示名稱共用同一個檢查函式。同一個人的姓名和顯示名稱可以相同 |
| 同場密碼不重複 | 匯入與重設時，解密同場全部密碼後抽一個沒用過的 |
| 後台登入名稱不和任何名單上的名字相同 | 主辦人匯入、主辦人改名、建立管理員時檢查。**組員自己改顯示名稱時不檢查**，否則組員能用「名稱已被使用」試出後台帳號 |
| 每輪每人一筆猜測 | `by_round_guesser` 查到就更新 |
| `countsInScore = false` 時一定 `hasLeft = true` | 兩個欄位只由 `admin.players.setLeft` 一起寫入；`hasLeft` 改回 `false` 時自動恢復 `countsInScore = true` |
| 離開的人不能猜，也不能被新選 | `player.saveGuess` 檢查。對象沒換時只改理由仍可以 |
| 配對合法 | 儲存時整份驗證；啟動和開始揭曉時再驗證一次。Active 中刪除組員時，同一交易接好配對 |
| 每位組員在軌道 1 有一列 `assignments` | 新增組員時一起建立，刪除時一起刪 |
| 輪次連續編號、不重疊、整點 | 儲存任何一輪時，把整場輪次一起檢查並重新編號。Active 中改時間若會改變各輪先後就拒絕 |
| 檔案跟著資料列走 | 換圖、移除、刪除時在同一交易刪掉舊檔 |
| 任務卡的配圖是共用的 | 分享到任務庫、從任務庫加入都不複製檔案，兩邊指向同一個。卡不再指向它之後，查 `missions` 和 `missionSetCards` 的 `by_image`，沒有別張卡在用才刪檔（`dropCardImage`）。**刪任務卡的配圖只能走這個函式** |
| `missionSets.cardCount` 等於它的卡數 | 分享和移除卡時在同一交易更新 |
| 任務組只有分享的人和 Super Admin 能改 | `ownerAdminId` 或 `ownerPlayerId` 比對登入的人。活動刪除後，當管理員的組員跟著消失，他分享的任務組留下來，只剩 Super Admin 能改 |

## 名稱正規化

`nameKey = NFKC(去除頭尾空白, 連續空白合併為一個) → 轉小寫`。NFKC 會把全形英數轉成半形。登入和重複檢查都用它。

## 誰看得到什麼

「伺服器會不會送出」的表，不是畫面上有沒有顯示。**每一格都要有對應的測試。**

### 組員自己的查詢

| 資料 | Draft | Active | Reveal | Finished |
| --- | --- | --- | --- | --- |
| 活動名稱、說明、狀態 | ✅ | ✅ | ✅ | ✅ |
| 自己的姓名、頭像 | ✅ | ✅ | ✅ | ✅ |
| 同場組員名單：顯示名稱、頭像、是否已離開 | ❌ | ✅ | ❌ 改由揭曉查詢提供 | ❌ 改由回顧查詢提供 |
| 自己的小主人、任務、冒險紀錄 | ❌ | ✅ | ✅ | ✅ |
| 各輪時間、配分 | ❌ | ✅ | ✅ | ✅ |
| 自己的歷輪猜測（不含對錯） | ❌ | ✅ | ✅ | ✅ |
| **誰是我的小天使** | ❌ | ❌ | 揭曉到才有 | ✅ |
| **誰猜了我** | ❌ | ❌ | 揭曉到才有 | ✅ |
| 別人的猜測、任務、紀錄 | ❌ | ❌ | 揭曉到才有 | ✅ |
| 排行榜 | ❌ | ❌ | 只算已揭曉 | ✅ |
| 已隱藏的理由或紀錄 | — | — | 只有隱藏標記 | 只有隱藏標記 |
| 離開的組員身分（含自己的小主人、自己猜過的人） | — | ✅ 標示「已離開」 | 「已離開的夥伴」 | 「已離開的夥伴」 |
| 誰不納入計分 | ❌ | ❌ | ❌ | ❌ |
| 任何人的密碼、別人的個人連結 | ❌ | ❌ | ❌ | ❌ |

「離開的組員身分」在 Reveal 和 Finished 連玩家 ID 都不送出，因為 Active 時看過名單的人能用 ID 對回名字。本人的主頁例外，仍看得到自己的資料。

**活動關閉後**，上表每一格對組員都是 ❌：所有查詢一律拒絕，只說「活動已經關閉」。重新開放後恢復成 Finished 那一欄。

「揭曉到才有」的資料只從公開的揭曉查詢來，個人查詢永遠不回傳。

### 未登入

| 入口 | 送出 |
| --- | --- |
| `/e/<碼>` | 活動名稱、說明、是否已關閉 |
| `/j/<碼>` | 活動名稱、說明、是否已關閉。**不含這是誰的連結** |
| 代碼不存在 | 同一個「連結無效」 |
| `/`、`/cards/<任務組>` | 任務卡庫：每一組的名稱、說明、張數，每張卡的標題、說明、配圖。**不含誰分享的、來自哪場活動、誰拿到哪張** |

### 後台

管理員可讀自己管理的活動全部資料。避雷模式開啟時，伺服器不回傳：誰守護誰、任務卡指派給誰、猜測對象與理由、冒險紀錄、下一筆預覽，也不回傳能推算出這些的數字（例如某人被猜了幾次；已離開的人例外，見 [API](API.md#admin)）。密碼要另外呼叫才解密回傳。

內容審查的查詢（`admin.content.list`）含誰猜了誰和冒險紀錄，所以和答案一樣，要按「顯示答案」才訂閱。管理員帳號只有 Super Admin 讀得到，而且永遠不含密碼。

Event Admin 不在該活動的 `eventAdmins` 內，或 `isOrganizer` 的組員要看別場活動時，一律回「找不到活動」，不透露它存在。

## 容易漏掉的洩漏

- 名單依顯示名稱排序，不依建立時間或配對順序。
- 組員的錯誤訊息不提及配對。例如某人的小天使離開時，不能出現「你的小天使已離開」。
- 揭曉查詢回傳的總筆數可以公開，但不回傳後面還有誰。
- 分享到任務庫等於公開。活動進行中分享，組員能在首頁看到這場有哪些任務卡（看不到誰拿到哪張），所以分享前的視窗會先說明。
- 圖片網址知道的人就能打開，所以沒揭曉的圖片連網址都不能送出。隱藏一張已公開過的照片，不會讓先前拿到網址的人失效。

## 預留的擴充

| 以後想做 | 現在預留 | 到時要改 |
| --- | --- | --- |
| 一人多個小主人 | `track`、`assignments` 獨立成表 | 配對介面、揭曉的軌道維度 |
| 多張任務卡 | 任務卡和指派分開 | 主頁改成清單 |
| 更多人或更多輪 | 上限集中在一個常數檔 | 揭曉節奏、免費額度 |
| 新的計分規則 | 計分是純函式，配分在每輪資料裡 | 計分函式和測試例 |
