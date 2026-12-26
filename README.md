<p align="center">
<a href="public/og.png"><img src="public/og.png" width="100%" alt="由綠色字元組成、張開翅膀的天使"></a>
</p>

<h1 align="center">神秘小天使</h1>

<p align="center">
讓一群人玩「神秘小天使」的網頁遊戲：<br>
匯入名單、抽籤配對、偷偷完成任務、多輪猜測，最後在現場一筆一筆揭曉。
</p>

- **不用註冊**：組員打開專屬連結，輸入 4 碼密碼就能玩。沒帶連結時，在首頁輸入姓名和密碼也可以。
- **主辦人也能一起玩**：抽籤和發卡不會露出答案，會暴雷的地方預設都遮住。
- **為現場設計**：主辦人用手機控制，投影幕和每個人的手機同步更新。
- **免費開源**：用到的套件都是免費的，可以自己架一套。

> 下面所有圖片都是示範資料，人物、照片和密碼都是虛構的。圖片點下去可以看原圖。

## 目錄

1. [怎麼玩](#怎麼玩)
2. [三種身分，各自能做什麼](#三種身分各自能做什麼)
3. [最高管理員](#最高管理員)
4. [活動管理員](#活動管理員)
5. [組員](#組員)
6. [現場揭曉](#現場揭曉)
7. [結束之後](#結束之後)
8. [首頁和任務庫](#首頁和任務庫)
9. [所有可以設定的項目](#所有可以設定的項目)
10. [計分方式](#計分方式)
11. [自己架設](#自己架設)
12. [更多文件](#更多文件)
13. [授權](#授權)
14. [致謝](#致謝)

## 怎麼玩

每個人都是某個人的**小天使**，也是另一個人的**小主人**。小天使要在不被發現的情況下，完成任務、照顧小主人，同時猜猜看誰在偷偷照顧自己。

| 階段 | 主辦人 | 組員 |
| --- | --- | --- |
| **準備中** | 匯入名單、建立任務卡、配對、安排輪次 | 還不能玩 |
| **進行中** | 看進度、提醒還沒猜的人、審查內容 | 完成任務、寫冒險紀錄、每輪猜一次 |
| **揭曉中** | 控制揭曉的節奏 | 看投影幕，或用自己的手機看 |
| **已結束** | 大家看完後關閉活動 | 回顧分數、任務和照片 |

一場活動可以有 3 到 30 人、1 到 4 輪。

## 三種身分，各自能做什麼

| | 最高管理員 | 活動管理員 | 組員 |
| --- | :---: | :---: | :---: |
| 登入方式 | 後台：名稱＋密碼 | 後台：名稱＋密碼。在名單上的人也能和組員一樣登入 | 首頁：姓名＋密碼，或專屬連結＋密碼 |
| 看得到的活動 | 全部 | 被指派的 | 自己參加的那一場 |
| 建立、刪除活動 | ✅ | — | — |
| 新增、停用活動管理員，指派活動 | ✅ | — | — |
| 修改活動名稱和說明 | ✅ | ✅ | — |
| 名單、任務卡、配對、輪次 | ✅ | ✅ | — |
| 從任務庫加入任務卡 | ✅ | ✅ | — |
| 把任務卡匯出成任務庫的檔案 | ✅ | — | — |
| 看任務庫 | ✅ | ✅ | ✅ 不用登入 |
| 看每個人的連結和密碼，重設密碼 | ✅ | ✅ | — |
| 看答案（誰守護誰） | ✅ | ✅ | 揭曉時 |
| 隱藏理由、心得和照片 | ✅ | ✅ | — |
| 控制揭曉、關閉活動 | ✅ | ✅ | — |
| 看自己的小主人和任務 | — | — | ✅ |
| 寫冒險紀錄、猜小天使 | — | — | ✅ |
| 改自己的顯示名稱和頭像 | — | — | ✅ |

管理員也想玩的話，把自己加進名單。組員也可以直接設為那場活動的管理員，同一個姓名和密碼就能又玩又管理。

顏色也有意義：**綠色**是玩遊戲，**藍色**是設定和管理，**紅色**是揭曉。

## 最高管理員

管理整個網站：建立活動，並決定誰負責哪一場。

### 1. 登入後台

最高管理員和活動管理員都從 `/admin` 登入，也可以按首頁的「以管理員登入」。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-login-phone.webp"><img src="docs/images/super-login-phone.webp" width="190" alt="登入後台（手機）"></a></td>
<td align="center"><a href="docs/images/super-login-desktop.webp"><img src="docs/images/super-login-desktop.webp" width="560" alt="登入後台（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 輸入登入名稱和 4 碼密碼。連續輸錯 5 次會鎖住，先鎖 1 分鐘，再錯就越鎖越久，最長 1 小時。
- 在名單上的活動管理員，用自己的姓名和組員密碼登入，會直接進到自己那場活動。
- 方框下面的「回首頁」回到任何人都能看的首頁。
- 第一位最高管理員用指令建立，見[自己架設](#自己架設)。

</td>
</tr>
</table>

### 2. 看到全部活動

最高管理員看得到每一場活動，並用上方分頁切換「活動」和「管理員」。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-events-phone.webp"><img src="docs/images/super-events-phone.webp" width="190" alt="看到全部活動（手機）"></a></td>
<td align="center"><a href="docs/images/super-events-desktop.webp"><img src="docs/images/super-events-desktop.webp" width="560" alt="看到全部活動（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 每一列是活動名稱、狀態、人數、輪數和負責的活動管理員，按一下就進入那場活動。
- 右邊的 `⋮` 可以**指派管理員**或**刪除活動**。
- 刪除要輸入完整的活動名稱，名單、猜測、心得和照片會永久刪除，無法復原。

</td>
</tr>
</table>

### 3. 建立活動

只有最高管理員可以建立活動。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-create-event-phone.webp"><img src="docs/images/super-create-event-phone.webp" width="190" alt="建立活動（手機）"></a></td>
<td align="center"><a href="docs/images/super-create-event-desktop.webp"><img src="docs/images/super-create-event-desktop.webp" width="560" alt="建立活動（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**活動名稱**（最多 40 字）、**說明**（最多 500 字，組員的登入頁看得到）。
- 建立後直接進入活動。名稱和說明之後都能從右上角「編輯」修改。

</td>
</tr>
</table>

### 4. 管理員名單

看得到所有能登入後台的人、身分、能不能登入，以及各自負責哪些活動。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-accounts-phone.webp"><img src="docs/images/super-accounts-phone.webp" width="190" alt="管理員名單（手機）"></a></td>
<td align="center"><a href="docs/images/super-accounts-desktop.webp"><img src="docs/images/super-accounts-desktop.webp" width="560" alt="管理員名單（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 右邊的 `⋮` 可以**指派活動**、**重設密碼**、**停用**或**恢復使用**。
- 停用或重設密碼後，那個人的所有裝置會立刻登出。

</td>
</tr>
</table>

### 5. 新增活動管理員

把活動交給別人主辦，不需要給對方最高權限。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-create-account-phone.webp"><img src="docs/images/super-create-account-phone.webp" width="190" alt="新增活動管理員（手機）"></a></td>
<td align="center"><a href="docs/images/super-create-account-desktop.webp"><img src="docs/images/super-create-account-desktop.webp" width="560" alt="新增活動管理員（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**登入名稱**和**負責的活動**（可以多選，之後隨時能改）。
- 系統產生 4 碼密碼，只顯示這一次，請當場告訴本人。忘記了只能重設。
- 對方如果就在名單上，不用建立帳號，用下一步的做法就好。
- 活動管理員看得到所負責活動的全部內容，包含答案。

</td>
</tr>
</table>

### 6. 把組員設為活動管理員

活動列表右邊的 `⋮` →「指派管理員」，直接勾選名單上的人。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/super-assign-phone.webp"><img src="docs/images/super-assign-phone.webp" width="190" alt="把組員設為活動管理員（手機）"></a></td>
<td align="center"><a href="docs/images/super-assign-desktop.webp"><img src="docs/images/super-assign-desktop.webp" width="560" alt="把組員設為活動管理員（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 對方照常用自己的姓名和密碼登入，遊戲上方會多一個**後台**按鈕，按下去就進後台，不用另外的帳號，也不用再登入一次。
- 也可以從後台的登入頁登入，例如在投影用的電腦上，用的是同一個姓名和密碼。
- 後台上方也有**遊戲**按鈕，可以回到自己的組員頁面。左上角的「首頁」可以去選別場活動或登出。
- 只能管理這一場活動。取消勾選後立刻失效，不影響繼續玩。

</td>
</tr>
</table>

## 活動管理員

籌備並主持一場活動。順序是：匯入名單 → 任務卡 → 配對和發卡 → 輪次 → 啟動。

### 1. 只看到自己負責的活動

活動管理員登入後，列表只有被指派的活動。只負責一場時沒有列表，登入後直接進到那場活動。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-overview-phone.webp"><img src="docs/images/event-overview-phone.webp" width="190" alt="只看到自己負責的活動（手機）"></a></td>
<td align="center"><a href="docs/images/event-overview-desktop.webp"><img src="docs/images/event-overview-desktop.webp" width="560" alt="只看到自己負責的活動（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 沒有「建立活動」「刪除活動」和「管理員」分頁。進入活動後，能做的事和最高管理員幾乎一樣，只少了「匯出 JSON」。
- 每場活動有六個分頁：**名單、任務卡、配對、輪次、內容審查、揭曉**。
- 左上角第一行是上一層的頁面，按「首頁」或「後台」就能回去；第二行是現在的活動和狀態。

</td>
</tr>
</table>

### 2. 匯入名單

把名單貼上去，每行一個人，按一次就全部匯入。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-import-phone.webp"><img src="docs/images/event-import-phone.webp" width="190" alt="匯入名單（手機）"></a></td>
<td align="center"><a href="docs/images/event-import-desktop.webp"><img src="docs/images/event-import-desktop.webp" width="560" alt="匯入名單（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 格式是 `真實姓名`，或 `真實姓名, 顯示名稱`。可以分多次匯入，一場 3 到 30 人。
- 貼上時立刻檢查：重複的名字、空白或太長的名字會標成紅色，全部正確才能匯入。
- 每個人自動得到專屬連結、4 碼密碼，以及一張固定的隨機頭像。
- 主辦人也可以一起玩，把自己加進名單就好。

</td>
</tr>
</table>

### 3. 建立任務卡

小天使邀請小主人一起完成的事，任務裡的「夥伴」就是小主人。邀約時別說這是任務，平常也多約幾位別人，比較不會被猜到。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-missions-phone.webp"><img src="docs/images/event-missions-phone.webp" width="190" alt="建立任務卡（手機）"></a></td>
<td align="center"><a href="docs/images/event-missions-desktop.webp"><img src="docs/images/event-missions-desktop.webp" width="560" alt="建立任務卡（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**標題**（最多 40 字）、**說明**（最多 1,000 字）、**配圖**。最多 60 張。
- 建議至少和人數一樣多，每個人才會拿到不同的任務。
- 有人使用的任務卡可以修改，但不能刪除。
- 不想從頭寫的話，按「從任務庫加入」，見下一步。

</td>
</tr>
</table>

### 4. 從任務庫加入任務卡

任務庫是一份寫好的任務清單。搜尋或按標籤篩選，勾選要用的，加進這場活動。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-pick-phone.webp"><img src="docs/images/event-pick-phone.webp" width="190" alt="從任務庫加入任務卡（手機）"></a></td>
<td align="center"><a href="docs/images/event-pick-desktop.webp"><img src="docs/images/event-pick-desktop.webp" width="560" alt="從任務庫加入任務卡（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 加進來的是複本，有配圖的任務連配圖一起複製。之後可以在這場活動裡隨意修改、刪除或換配圖，不會影響任務庫。
- 已經在這場活動裡的任務（標題相同）會標示出來，不能重複加。
- 一場活動仍然最多 60 張，畫面上會寫還能加幾張。準備中和進行中都可以加。

</td>
</tr>
</table>

### 5. 把任務卡匯出成任務庫的檔案

只有最高管理員看得到「匯出 JSON」。寫好的任務卡要放進任務庫時使用。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-export-phone.webp"><img src="docs/images/event-export-phone.webp" width="190" alt="把任務卡匯出成任務庫的檔案（手機）"></a></td>
<td align="center"><a href="docs/images/event-export-desktop.webp"><img src="docs/images/event-export-desktop.webp" width="560" alt="把任務卡匯出成任務庫的檔案（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 勾選要匯出的任務卡。任務庫已經有同標題的，預設不勾。
- 選標籤：從用過的標籤裡選，或輸入新的。每個任務最多 3 個標籤，每個最多 8 個字。
- 下載的檔案還不是任務庫：要把裡面的任務貼進 `public/library.json`，commit 並部署，見[任務庫的檔案](#任務庫的檔案)。
- 配圖不會匯出。

</td>
</tr>
</table>

### 6. 隨機配對、隨機發卡

兩個按鈕就完成配對，而且主辦人不會看到答案。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-pairing-phone.webp"><img src="docs/images/event-pairing-phone.webp" width="190" alt="隨機配對、隨機發卡（手機）"></a></td>
<td align="center"><a href="docs/images/event-pairing-desktop.webp"><img src="docs/images/event-pairing-desktop.webp" width="560" alt="隨機配對、隨機發卡（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 每個人守護一個人，也被一個人守護。不會守護自己，也不會兩個人互相守護。
- 只顯示「還沒配對」「還沒發卡」的人數，所以主辦人自己也能放心玩。
- 「全部重抽」會把配對整個換掉（任務卡不變），按了還要再確認一次。

</td>
</tr>
</table>

### 7. 手動調整配對

需要時才按「顯示答案（會暴雷）」，看到誰守護誰。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-pairing-shown-phone.webp"><img src="docs/images/event-pairing-shown-phone.webp" width="190" alt="手動調整配對（手機）"></a></td>
<td align="center"><a href="docs/images/event-pairing-shown-desktop.webp"><img src="docs/images/event-pairing-shown-desktop.webp" width="560" alt="手動調整配對（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 拖拉左邊的把手可以換位置，也可以直接用選單選小主人和任務卡。鍵盤也能操作。
- 有問題的地方會標示：沒有小主人、沒人守護、互相守護、沒有任務卡。
- 按「儲存」才會生效。活動進行中也能調整。

</td>
</tr>
</table>

### 8. 安排輪次

一場最多 4 輪，時間到了自動開放、自動截止。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-rounds-phone.webp"><img src="docs/images/event-rounds-phone.webp" width="190" alt="安排輪次（手機）"></a></td>
<td align="center"><a href="docs/images/event-rounds-desktop.webp"><img src="docs/images/event-rounds-desktop.webp" width="560" alt="安排輪次（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：輪次數量，以及**同一個人最多猜幾次**（例如每輪都要猜不同的人）。
- 各輪時間不能重疊，畫面上的時間一律是台北時間。

</td>
</tr>
</table>

### 9. 設定時間和配分

每一輪可以有不同的時間和分數。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-round-form-phone.webp"><img src="docs/images/event-round-form-phone.webp" width="190" alt="設定時間和配分（手機）"></a></td>
<td align="center"><a href="docs/images/event-round-form-desktop.webp"><img src="docs/images/event-round-form-desktop.webp" width="560" alt="設定時間和配分（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**開始和結束時間**（整點），以及**猜中本人、被認出、搶分**三種分數。
- 預設是 2、3、2 分。後面幾輪可以調高，讓比賽更刺激。意思見[計分方式](#計分方式)。

</td>
</tr>
</table>

### 10. 啟動遊戲

按下「啟動遊戲」時，系統會檢查是否都準備好了。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-start-phone.webp"><img src="docs/images/event-start-phone.webp" width="190" alt="啟動遊戲（手機）"></a></td>
<td align="center"><a href="docs/images/event-start-desktop.webp"><img src="docs/images/event-start-desktop.webp" width="560" alt="啟動遊戲（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 還缺什麼會列出來，按一下就到那個分頁。
- 啟動之後組員才看得到小主人和任務。從這時起不能再加人，請先確認名單齊全。

</td>
</tr>
</table>

### 11. 把連結和密碼傳給大家

按「顯示連結和密碼」，就能複製每個人的邀請文案。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-players-phone.webp"><img src="docs/images/event-players-phone.webp" width="190" alt="把連結和密碼傳給大家（手機）"></a></td>
<td align="center"><a href="docs/images/event-players-desktop.webp"><img src="docs/images/event-players-desktop.webp" width="560" alt="把連結和密碼傳給大家（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 「複製文案」是一個人的，「複製全員文案」是全部人的，內容有專屬連結和密碼。
- 請用私訊傳給本人，不要貼在群組。
- `⋮` 可以**改名**、**重設密碼**（會登出那個人的裝置）或**刪除**。

</td>
</tr>
</table>

### 12. 有人中途離開

打開「已離開」就好，不用重新配對。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-left-phone.webp"><img src="docs/images/event-left-phone.webp" width="190" alt="有人中途離開（手機）"></a></td>
<td align="center"><a href="docs/images/event-left-desktop.webp"><img src="docs/images/event-left-desktop.webp" width="560" alt="有人中途離開（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 那個人不能再猜，別人也不能再選。揭曉時一律顯示「已離開的夥伴」，不會露出身分。
- **納入計分**預設開著，已經送出的猜測照算。關掉之後，和那個人有關的猜測都不計分，開關下面會先寫出影響幾筆。

</td>
</tr>
</table>

### 13. 追蹤進度

活動進行中，「輪次」分頁會列出每一輪誰猜了、誰還沒猜。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-progress-phone.webp"><img src="docs/images/event-progress-phone.webp" width="190" alt="追蹤進度（手機）"></a></td>
<td align="center"><a href="docs/images/event-progress-desktop.webp"><img src="docs/images/event-progress-desktop.webp" width="560" alt="追蹤進度（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 只看得到有沒有猜，看不到猜了誰，可以放心拿來提醒大家。
- 有人錯過時間的話，可以延長那一輪。

</td>
</tr>
</table>

### 14. 內容審查：猜測理由

大家寫的文字會在現場公開，揭曉前先看過一遍。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-content-phone.webp"><img src="docs/images/event-content-phone.webp" width="190" alt="內容審查：猜測理由（手機）"></a></td>
<td align="center"><a href="docs/images/event-content-desktop.webp"><img src="docs/images/event-content-desktop.webp" width="560" alt="內容審查：猜測理由（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 打開「隱藏」，那一則就會變成「此內容已由主辦人隱藏」，分數照算。
- 隨時可以恢復，揭曉中和結束後也能操作。
- 內容會暴雷，所以預設遮住。主辦人也要玩的話，可以請沒參加的人幫忙看。

</td>
</tr>
</table>

### 15. 內容審查：冒險紀錄

照片和心得也可以逐筆隱藏。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-content-logs-phone.webp"><img src="docs/images/event-content-logs-phone.webp" width="190" alt="內容審查：冒險紀錄（手機）"></a></td>
<td align="center"><a href="docs/images/event-content-logs-desktop.webp"><img src="docs/images/event-content-logs-desktop.webp" width="560" alt="內容審查：冒險紀錄（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 按縮圖可以放大看。隱藏時，照片和心得會一起遮住。

</td>
</tr>
</table>

## 組員

### 1. 用專屬連結登入

打開主辦人傳來的連結，輸入 4 碼密碼就好。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-link-login-phone.webp"><img src="docs/images/player-link-login-phone.webp" width="190" alt="用專屬連結登入（手機）"></a></td>
<td align="center"><a href="docs/images/player-link-login-desktop.webp"><img src="docs/images/player-link-login-desktop.webp" width="560" alt="用專屬連結登入（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 不用註冊，也不用安裝 App。登入一次之後，同一台裝置會一直記得。
- 畫面上不會顯示這是誰的連結，傳錯人也不會洩漏身分。
- 不是自己的連結時，按下面的「改用名字登入」。

</td>
</tr>
</table>

### 2. 用活動連結登入

找不到專屬連結時，用活動連結加上姓名和密碼也能登入。連活動連結都沒有，就用[首頁](#1-首頁)登入。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-name-login-phone.webp"><img src="docs/images/player-name-login-phone.webp" width="190" alt="用活動連結登入（手機）"></a></td>
<td align="center"><a href="docs/images/player-name-login-desktop.webp"><img src="docs/images/player-name-login-desktop.webp" width="560" alt="用活動連結登入（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 姓名要和名單上的一樣，或是自己設定的顯示名稱。

</td>
</tr>
</table>

### 3. 主頁：小主人和任務

登入後就看到要守護誰、要完成什麼任務。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-home-phone.webp"><img src="docs/images/player-home-phone.webp" width="190" alt="主頁：小主人和任務（手機）"></a></td>
<td align="center"><a href="docs/images/player-home-desktop.webp"><img src="docs/images/player-home-desktop.webp" width="560" alt="主頁：小主人和任務（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 看得到：小主人的頭像、顯示名稱和真實姓名，任務說明和配圖，這一輪還剩多少時間。
- 看不到：自己的小天使是誰、誰猜了自己、猜得對不對。這些要到揭曉才會公布。

</td>
</tr>
</table>

### 4. 寫冒險紀錄

完成任務後，上傳一張照片，寫下過程。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-log-phone.webp"><img src="docs/images/player-log-phone.webp" width="190" alt="寫冒險紀錄（手機）"></a></td>
<td align="center"><a href="docs/images/player-log-desktop.webp"><img src="docs/images/player-log-desktop.webp" width="560" alt="寫冒險紀錄（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**照片**一張、**心得**最多 500 字，開始揭曉前都能修改。
- 照片會先在手機上縮小再上傳，也會一併去除拍攝地點等資訊。

</td>
</tr>
</table>

### 5. 猜誰是我的小天使

每一輪選一個人，寫下理由。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-guess-phone.webp"><img src="docs/images/player-guess-phone.webp" width="190" alt="猜誰是我的小天使（手機）"></a></td>
<td align="center"><a href="docs/images/player-guess-desktop.webp"><img src="docs/images/player-guess-desktop.webp" width="560" alt="猜誰是我的小天使（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**猜的對象**和**理由**（2 到 300 字）。截止前可以一直改。
- 不能選的人會寫出原因，例如「已離開」「已達猜測上限」。
- 下面列出自己每一輪猜過誰。對錯到揭曉時才知道。

</td>
</tr>
</table>

### 6. 個人設定

換一個大家看到的名稱和頭像。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/player-settings-phone.webp"><img src="docs/images/player-settings-phone.webp" width="190" alt="個人設定（手機）"></a></td>
<td align="center"><a href="docs/images/player-settings-desktop.webp"><img src="docs/images/player-settings-desktop.webp" width="560" alt="個人設定（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可設定：**顯示名稱**（最多 20 字）、**頭像**（自動裁成正方形）。
- 沒有上傳頭像的人會有一張隨機圖案，從匯入起就固定，改名也不會變。
- 開始揭曉後，名稱和頭像就不能再改。

</td>
</tr>
</table>

## 現場揭曉

左邊是手機，右邊是同一時間的電腦或投影幕。投影幕和組員的手機會跟著主辦人同步更新。

### 1. 開始之前

最後一輪結束後，主辦人的「揭曉」分頁會出現「開始揭曉」。

<table>
<tr>
<th width="210">管理員的手機</th>
<th width="590">管理員的電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-ready-phone.webp"><img src="docs/images/reveal-ready-phone.webp" width="190" alt="開始之前（管理員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-ready-desktop.webp"><img src="docs/images/reveal-ready-desktop.webp" width="560" alt="開始之前（管理員的電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 先看過提醒事項，再打開投影頁，放到大螢幕上。
- 在揭曉第一筆之前，按錯了還可以返回。

</td>
</tr>
</table>

### 2. 主辦人的控制台

用手機或電腦都能控制，投影幕和每個人的手機會同時更新。

<table>
<tr>
<th width="210">管理員的手機</th>
<th width="590">管理員的電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-console-phone.webp"><img src="docs/images/reveal-console-phone.webp" width="190" alt="主辦人的控制台（管理員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-console-desktop.webp"><img src="docs/images/reveal-console-desktop.webp" width="560" alt="主辦人的控制台（管理員的電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 四個按鈕：**揭曉下一筆、回到上一筆、本輪一鍵全開、進入下一階段**。
- 「預覽下一筆」可以先偷看內容，所以這一頁不要投影出去。

</td>
</tr>
</table>

### 3. 第一階段：誰猜了誰

一筆一筆公布每個人的猜測和理由，但先不說對錯。

<table>
<tr>
<th width="210">組員的手機</th>
<th width="590">投影幕</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-guess-phone.webp"><img src="docs/images/reveal-guess-phone.webp" width="190" alt="第一階段：誰猜了誰（組員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-guess-projector.webp"><img src="docs/images/reveal-guess-projector.webp" width="560" alt="第一階段：誰猜了誰（投影幕）"></a></td>
</tr>
<tr>
<td colspan="2">

- 被猜的人先暫得「搶分」，排行榜即時變動。

</td>
</tr>
</table>

### 4. 一鍵全開

時間不夠時，可以把整輪一次列出來。

<table>
<tr>
<th width="210">組員的手機</th>
<th width="590">投影幕</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-round-phone.webp"><img src="docs/images/reveal-round-phone.webp" width="190" alt="一鍵全開（組員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-round-projector.webp"><img src="docs/images/reveal-round-projector.webp" width="560" alt="一鍵全開（投影幕）"></a></td>
</tr>
<tr>
<td colspan="2">

- 最後的分數和一筆一筆揭曉完全相同。

</td>
</tr>
</table>

### 5. 第二階段：終極真相

公布每個人真正的小天使，連同任務、照片和心得。

<table>
<tr>
<th width="210">組員的手機</th>
<th width="590">投影幕</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-truth-phone.webp"><img src="docs/images/reveal-truth-phone.webp" width="190" alt="第二階段：終極真相（組員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-truth-projector.webp"><img src="docs/images/reveal-truth-projector.webp" width="560" alt="第二階段：終極真相（投影幕）"></a></td>
</tr>
<tr>
<td colspan="2">

- 同時寫出每一輪猜中或猜錯，加分後名次立刻改變。

</td>
</tr>
</table>

### 6. 結算總覽

全部揭曉後，先停在這裡等主辦人公布。

<table>
<tr>
<th width="210">組員的手機</th>
<th width="590">投影幕</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-summary-phone.webp"><img src="docs/images/reveal-summary-phone.webp" width="190" alt="結算總覽（組員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-summary-projector.webp"><img src="docs/images/reveal-summary-projector.webp" width="560" alt="結算總覽（投影幕）"></a></td>
</tr>
<tr>
<td colspan="2">

- 有人並列第一時，由現場投票，主辦人再指定總冠軍。

</td>
</tr>
</table>

### 7. 公布最終排名

主辦人按下「公布最終排名並開放全場回顧」，活動就結束了。

<table>
<tr>
<th width="210">管理員的手機</th>
<th width="590">管理員的電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/reveal-finish-phone.webp"><img src="docs/images/reveal-finish-phone.webp" width="190" alt="公布最終排名（管理員的手機）"></a></td>
<td align="center"><a href="docs/images/reveal-finish-desktop.webp"><img src="docs/images/reveal-finish-desktop.webp" width="560" alt="公布最終排名（管理員的電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 公布後不能退回，所有人都能自由瀏覽全部內容。

</td>
</tr>
</table>

## 結束之後

### 1. 頒獎台

所有組員都看得到前三名和積分表。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/results-podium-phone.webp"><img src="docs/images/results-podium-phone.webp" width="190" alt="頒獎台（手機）"></a></td>
<td align="center"><a href="docs/images/results-podium-desktop.webp"><img src="docs/images/results-podium-desktop.webp" width="560" alt="頒獎台（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 同分時先比被幾個人點名，再比被點名幾次，還是一樣就並列。

</td>
</tr>
</table>

### 2. 每個人的細節

在積分表按一下名字，就會展開。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/results-scores-phone.webp"><img src="docs/images/results-scores-phone.webp" width="190" alt="每個人的細節（手機）"></a></td>
<td align="center"><a href="docs/images/results-scores-desktop.webp"><img src="docs/images/results-scores-desktop.webp" width="560" alt="每個人的細節（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 看得到分數怎麼來、誰猜了這個人、這個人猜了誰，以及真正的小天使。

</td>
</tr>
</table>

### 3. 傳愛鏈和冒險牆

傳愛鏈是誰守護誰，冒險牆是大家的任務、照片和心得。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/results-wall-phone.webp"><img src="docs/images/results-wall-phone.webp" width="190" alt="傳愛鏈和冒險牆（手機）"></a></td>
<td align="center"><a href="docs/images/results-wall-desktop.webp"><img src="docs/images/results-wall-desktop.webp" width="560" alt="傳愛鏈和冒險牆（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 可以用名字或任務名稱搜尋。

</td>
</tr>
</table>

### 4. 關閉活動

大家看完之後，主辦人可以按「關閉活動」。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/event-finished-phone.webp"><img src="docs/images/event-finished-phone.webp" width="190" alt="關閉活動（手機）"></a></td>
<td align="center"><a href="docs/images/event-finished-desktop.webp"><img src="docs/images/event-finished-desktop.webp" width="560" alt="關閉活動（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 關閉後組員立刻什麼都看不到，連結也不能登入。資料都還在，隨時可以重新開放。

</td>
</tr>
</table>

## 首頁和任務庫

任務卡不用每一場都重寫。**任務庫**是一份寫好的任務清單，顯示在首頁，任何人都能看；辦活動時直接從裡面挑。

### 1. 首頁

沒有連結的人打開網站，會看到這一頁。組員在上面登入；下面的任務庫任何人都能看，不用登入。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/front-phone.webp"><img src="docs/images/front-phone.webp" width="190" alt="首頁（手機）"></a></td>
<td align="center"><a href="docs/images/front-desktop.webp"><img src="docs/images/front-desktop.webp" width="560" alt="首頁（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 組員輸入姓名和主辦人給的 4 碼密碼，就會進到自己的活動，不用選是哪一場。
- 連續輸錯 5 次會鎖住，先鎖 1 分鐘，再錯就越鎖越久，最長 1 小時。這時專屬連結仍然能用。
- 管理員按「以管理員登入」。
- 下面是**任務庫**：每個任務一張卡，左邊是配圖，右邊是標題、標籤和說明的前兩行。沒有配圖的任務，圖的位置是一個暗色的符號。

</td>
</tr>
</table>

### 2. 看一個任務

按任務庫裡的任何一張卡，會打開一個視窗。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/front-open-phone.webp"><img src="docs/images/front-open-phone.webp" width="190" alt="看一個任務（手機）"></a></td>
<td align="center"><a href="docs/images/front-open-desktop.webp"><img src="docs/images/front-open-desktop.webp" width="560" alt="看一個任務（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 裡面是完整的說明；有配圖的任務，上面還有放大的配圖。
- 按右上角的 `×`、視窗外面或 Esc 關閉。

</td>
</tr>
</table>

### 3. 搜尋和標籤

任務多的時候，用搜尋框或標籤縮小範圍。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/front-filter-phone.webp"><img src="docs/images/front-filter-phone.webp" width="190" alt="搜尋和標籤（手機）"></a></td>
<td align="center"><a href="docs/images/front-filter-desktop.webp"><img src="docs/images/front-filter-desktop.webp" width="560" alt="搜尋和標籤（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 搜尋比對標題和標籤。可以打好幾個詞，用空格分開。
- 按一個標籤只看那一類，再按一次取消。標籤後面的數字是有幾個任務。
- 想用這些任務的話，登入後台，在活動的「任務卡」頁按「從任務庫加入」。

</td>
</tr>
</table>

### 4. 已經登入的人

已經登入的裝置打開首頁時，不用再登入一次，按「進入遊戲」就回到自己的活動。

<table>
<tr>
<th width="210">手機</th>
<th width="590">電腦</th>
</tr>
<tr>
<td align="center"><a href="docs/images/front-mine-phone.webp"><img src="docs/images/front-mine-phone.webp" width="190" alt="已經登入的人（手機）"></a></td>
<td align="center"><a href="docs/images/front-mine-desktop.webp"><img src="docs/images/front-mine-desktop.webp" width="560" alt="已經登入的人（電腦）"></a></td>
</tr>
<tr>
<td colspan="2">

- 只在**登入過的那個瀏覽器**出現：在 LINE 裡登入的，用別的瀏覽器開首頁看不到。
- 只顯示活動名稱，不顯示是誰。同一個瀏覽器登入過幾場活動，就有幾個框。
- 已結束的活動照樣顯示，可以回去看結果；已關閉或已刪除的不顯示。
- 登入了後台的裝置，會再多一個「後台」。
- 進到活動或後台之後，左上角的「首頁」隨時可以回到這裡。
- 要換人的話，按「用別的名字登入」。按「登出」會把這台裝置的遊戲和後台一起登出，回到首頁。

</td>
</tr>
</table>

### 任務庫的檔案

任務庫不在資料庫裡，是 repo 裡的一個檔案：`public/library.json`。要新增或修改任務，就改這個檔案，commit 之後重新部署。

```json
{
  "tasks": [
    {
      "title": "一朵花的祝福",
      "body": "邀請夥伴一起買一朵花，送給一位你們想感謝的人。\n任務成功條件：送出花，拍下紀念照。",
      "tags": ["送心意", "小花費"],
      "image": "/images/flower.webp"
    }
  ]
}
```

| 欄位 | 規則 |
| --- | --- |
| `title` | 必填，1 到 40 個字。不能和別的任務重複 |
| `body` | 說明，最多 1,000 個字，可以省略。換行寫成 `\n` |
| `tags` | 最多 3 個，每個最多 8 個字，不含空白，可以省略 |
| `image` | 配圖，沒有就填 `null` 或省略。寫法是 `/images/檔名`，檔案放在 `public/images/` |

- 配圖的檔名只用小寫英文、數字和 `-`，格式是 WebP 或 JPEG（副檔名 `webp`、`jpg`、`jpeg`），每張不超過 150 KB。不能填別的網站的網址。
- 建議做成 4:3、寬 800 px 左右的 WebP。用下面的 `art:finish` 做出來的就符合。卡片上的圖會裁成剛好填滿，點開的視窗才看得到整張。
- 配圖不能帶拍攝資訊（EXIF 等），裡面可能有拍攝地點。另存新檔時取消「保留中繼資料」，或用截圖。
- 寫錯沒關係：commit 時會自動檢查這個檔案和配圖，有錯就不讓 commit，並指出是哪一個任務、哪裡不對。也可以自己跑 `bun run test`。
- 不想手寫的話，在活動的「任務卡」頁把任務寫好，用「匯出 JSON」下載，再把內容貼進 `tasks`。匯出的只有文字，配圖要自己放進 `public/images/` 再填檔名。
- 這個檔案和配圖是公開的，也會留在 git 歷史裡。不要放真實姓名，配圖要是可以公開的。
- 改任務庫不會改到已經加進活動的任務卡：加進活動時，文字和配圖都是複製一份。

### 任務庫的配圖怎麼做

21 張配圖都是同一套做法：用提示詞請 AI 畫圖，再用腳本補上粗紙的顆粒。提示詞和腳本都在 `scripts/art/`，換一台電腦也能做出風格相近的新圖。

<table>
<tr>
<th width="400">AI 生成的樣子</th>
<th width="400">腳本處理之後</th>
</tr>
<tr>
<td align="center"><a href="docs/images/art-before.webp"><img src="docs/images/art-before.webp" width="380" alt="整張圖，處理前"></a></td>
<td align="center"><a href="docs/images/art-after.webp"><img src="docs/images/art-after.webp" width="380" alt="整張圖，處理後"></a></td>
</tr>
<tr>
<td align="center"><a href="docs/images/art-before-close.webp"><img src="docs/images/art-before-close.webp" width="380" alt="局部放大 3 倍，處理前"></a></td>
<td align="center"><a href="docs/images/art-after-close.webp"><img src="docs/images/art-after-close.webp" width="380" alt="局部放大 3 倍，處理後"></a></td>
</tr>
<tr>
<td colspan="2">

- 上排是「一首歌的故事」整張圖，下排是同一個地方放大 3 倍。
- AI 畫的色塊偏平滑，腳本加上深淺和冷暖不一的細點，邊緣也變得稍微粗糙，像印在粗紙上。

</td>
</tr>
</table>

要替新任務做配圖：

1. 在 `scripts/art/style.ts` 的 `SCENES` 加一段畫面描述，用任務的標題當名稱。寫法是：一個巨大的日常物品變成一個地方，兩個很小的人在裡面做這個任務。
2. 產生提示詞。預設只列出還沒有配圖的任務，每 4 個合成一張 2×2 的大圖，剩下的一個一個來：

   ```bash
   bun run art:prompts                 # 還沒有配圖的任務
   bun run art:prompts 一首歌的故事    # 指定任務
   bun run art:prompts --all           # 全部
   ```

3. 把提示詞貼進能畫圖的 AI，下載原尺寸的圖。這裡的圖是用 Gemini 網頁版做的，不需要 API 金鑰。
4. 看過每一格：人數對不對，有沒有文字、商標，或像某個品牌的圖案。不對就重畫。
5. 切開、加顆粒、縮成 800×600 的 WebP。檔名照左上、右上、左下、右下的順序寫：

   ```bash
   bun run art:finish 大圖.jpeg phone-free walk song cards
   bun run art:finish 單張.jpeg sports
   ```

6. 把 `/images/檔名.webp` 填進 `public/library.json` 的 `image`，再跑 `bun run test`。

同一段提示詞每次畫出來的圖都不一樣，所以新圖是「風格相近」，不會一模一樣。腳本這一步則是固定的：同一張圖、同一個檔名，顆粒都相同。AI 給的原圖不放進 repo。

<details>
<summary>看完整的提示詞</summary>

每張圖共用的風格：

```text
STYLE (identical in every picture)
A printed magazine illustration: a witty visual metaphor in which ONE enormous everyday object BECOMES a place, and two tiny people live in it.

1. TEXTURE is the most important thing. Everything, including every background, is covered in strong, visible, mottled grain: dry gouache and chalky colored pencil rubbed over rough handmade paper, like felt or risograph print. Every color area is broken up by thousands of tiny lighter and darker flecks of neighboring hues. Edges are slightly rough and fuzzy. No area is smooth, flat or cleanly digital.
2. CROP: extreme close-up of the object. It fills 60 to 80 percent of the picture and is cut off by at least two edges of the frame, so it feels monumental. Never a whole object floating in the middle of an empty background. Strong diagonal composition, seen from high above at a steep angle.
3. SCALE: the two people are very small, only about one seventh of the picture height, dwarfed by the object.
4. PEOPLE: slim adults with natural, realistic proportions and small heads, elegant and precise like figures in an architect's model, in clear storytelling poses. Seen from the side or from behind; faces so tiny that only a simple profile shows, never a blank empty face. Friend A: short black hair, pale yellow shirt, dark navy trousers, black shoes. Friend B: shoulder-length black hair, white blouse, coral-red skirt, black shoes. Two friends, not a couple.
5. LIGHT: low, strong sun. Each person casts a long, narrow, slanting shadow two to three times their height, in cool blue-gray with streaky pencil texture. The object casts a big, dark, cool shadow and shows clear light and dark sides with rich pencil shading.
6. COLOR: vivid coral red, denim blue, deep teal, pale mint green, sunny yellow, salmon and warm off-white. High contrast between a warm and a cool color in every picture. Fresh and luminous.
```

每個任務自己的畫面，例如「一首歌的故事」：

```text
Coral red background. An enormous vinyl record, cut off by two edges, is a deep teal pond, its grooves fine ripples of water. The silver tonearm of the record player reaches out over it like a pier. The two friends sit on the end of the pier, feet dangling above the ripples, listening.
```

不要出現的東西：

```text
DO NOT make it look like vector art, flat corporate illustration, stock illustration, isometric art, a 3D render or a product mockup. No ink outlines, no smooth gradients, no chunky cartoon bodies, no big heads. No text, letters, numbers, logos, signatures or watermarks.
```

</details>

風格的靈感來自 April Zhu 的 [Paper Play](https://april-zhu.com/paperplay)。畫面內容另外設計，repo 裡沒有原作的圖。

## 所有可以設定的項目

| 在哪裡 | 誰可以改 | 項目 | 範圍 |
| --- | --- | --- | --- |
| 活動 | 管理員 | 活動名稱、說明 | 40 字、500 字 |
| 活動 | 最高管理員 | 負責的活動管理員 | 可以多位 |
| 名單 | 管理員 | 真實姓名 | 20 字，不能重複 |
| 名單 | 管理員 | 已離開、納入計分 | 開或關 |
| 任務卡 | 管理員 | 標題、說明、配圖 | 40 字、1,000 字、一張圖，最多 60 張卡 |
| 任務庫 | 能改 repo 的人 | 標題、說明、標籤、配圖 | 40 字、1,000 字，每個任務最多 3 個標籤，每個 8 字，一張圖 150 KB 以內 |
| 配對 | 管理員 | 小主人、任務卡 | 隨機或手動 |
| 輪次 | 管理員 | 開始和結束時間 | 整點，最多 4 輪 |
| 輪次 | 管理員 | 猜中本人、被認出、搶分 | 1 到 99 分，「被認出」不能小於「搶分」 |
| 輪次 | 管理員 | 同一個人最多猜幾次 | 不限制，或 1 到 4 次 |
| 內容審查 | 管理員 | 隱藏某一筆理由或冒險紀錄 | 開或關 |
| 揭曉 | 管理員 | 並列第一時的總冠軍 | 從並列的人裡選 |
| 猜測 | 組員 | 對象和理由 | 理由 2 到 300 字 |
| 主頁 | 組員 | 冒險照片、心得 | 一張、500 字 |
| 設定 | 組員 | 顯示名稱、頭像 | 20 字，不能重複；頭像裁成 200×200 |

上傳的照片會在瀏覽器先縮小，每張最大 500KB。

## 計分方式

每一輪各自設定三種分數，下面是預設值。

| 情況 | 誰得分 | 預設 |
| --- | --- | :---: |
| **猜中本人**：猜對了自己的小天使 | 猜的人 | +2 |
| **被認出**：自己的小主人猜中自己 | 小天使 | +3 |
| **搶分**：被別人誤以為是小天使 | 被猜的人 | +2 |

例如小美的小天使是阿寶。小美猜阿寶，小美 +2、阿寶 +3。小美猜星星，星星 +2。
所以除了猜對，也可以故意裝得很可疑，讓別人都來猜你。

同分時先比「被幾個人點名」，再比「被點名幾次」。第一名還是並列的話，由現場投票決定。

## 自己架設

網頁和後端都放在 [Convex](https://www.convex.dev)，不需要其他主機，一般規模的活動用免費方案就夠。

### 1. 在自己的電腦執行

先安裝 [Bun](https://bun.sh) 和 [Node.js 24](https://nodejs.org)，然後：

```bash
git clone https://github.com/Lyle-Stack/secret-angel.git
cd secret-angel
bun install
bunx convex dev          # 登入並建立新專案。第一次會因為沒有金鑰而停下來，這是正常的
bun run setup:keys       # 產生金鑰，直接存進你的 Convex
bunx convex dev          # 再執行一次，讓它一直開著
```

開另一個終端機：

```bash
bun run setup:admin      # 建立第一位最高管理員
bun run dev              # 打開畫面上的網址，後台在 /admin
```

### 2. 部署到網路上

```bash
bun run setup:keys --prod      # 只有第一次需要
bun run deploy                 # 最後一行就是你的網址
bun run setup:admin --prod     # 只有第一次需要
```

**照著做的完整版在 [DEPLOY](docs/DEPLOY.md)**：每一步做完該看到什麼、怎麼確認成功、免費接上自己的短網址、測試區、更新和退回，還有卡住時怎麼辦。

之後更新只要 `bun run deploy`。部署前要注意：

- **備份金鑰**：到 Convex Dashboard 把正式環境的 `PIN_KEY` 和 `PIN_PEPPER` 存進密碼管理工具。遺失的話，所有密碼都要重設。
- **不要 commit 任何 `.env` 檔案**。`.gitignore` 已經擋住，只有 `.env.example` 例外。
- **正式環境不要設定 `ALLOW_DEV_SEED`**，那是用來產生測試資料的。
- 活動進行中盡量不要更新，揭曉當天絕對不要。

### 3. 修改程式

```bash
bun run check          # 格式和程式碼檢查，`bun run fix` 自動修正
bun run typecheck
bun run test
```

| 想改什麼 | 在哪裡 |
| --- | --- |
| 人數、輪數、字數上限，預設分數 | `shared/limits.ts` |
| 任務庫的內容 | `public/library.json`，見[任務庫的檔案](#任務庫的檔案) |
| 任務庫的配圖 | `scripts/art/`，見[任務庫的配圖怎麼做](#任務庫的配圖怎麼做) |
| 顏色 | `src/styles.css` 最上面 |
| 網站名稱、分享預覽的圖片 | `index.html`、`public/og.png`（用 `scripts/og-image.html` 換顏色） |
| 計分、配對、揭曉的規則 | `shared/`，都有測試 |
| 畫面 | `src/routes/`：`admin` 後台、`player` 組員、`show` 揭曉和結算 |
| 後端 | `convex/` |

改完要發布之前，照 [REVIEW](docs/REVIEW.md) 自我審查一次。備份、金鑰遺失和活動當天的檢查清單，見 [RUNBOOK](docs/RUNBOOK.md)。

使用的技術：Vite、React 19（含 React Compiler）、TypeScript、Tailwind CSS、shadcn/ui（Base UI）、Convex。

## 更多文件

想知道規則細節，或是為什麼這樣設計，可以看這些。

| 文件 | 內容 |
| --- | --- |
| [SPEC](docs/SPEC.md) | 完整的規則和每個畫面 |
| [SCORING](docs/SCORING.md) | 計分公式和例子 |
| [DATA-MODEL](docs/DATA-MODEL.md) | 資料表，以及誰在什麼時候看得到什麼 |
| [API](docs/API.md) | 路由、函式、錯誤訊息 |
| [SECURITY](docs/SECURITY.md) | 密碼、限流、刪除資料和已知的風險 |
| [DEPLOY](docs/DEPLOY.md) | 自己部署一份：本機、正式環境、短網址、測試區、更新和退回 |
| [RUNBOOK](docs/RUNBOOK.md) | 備份和還原、金鑰、活動當天的檢查清單、出狀況時怎麼辦 |
| [REVIEW](docs/REVIEW.md) | 自我審查的八個部分，以及上一次的結果 |
| [TEST-PLAN](docs/TEST-PLAN.md) | 測試範圍 |
| [DESIGN-BRIEF](docs/DESIGN-BRIEF.md) | 每個畫面的文案和範例資料 |
| [adr/](docs/adr/) | 技術決策，以及背後的理由 |
| [DECISIONS](docs/DECISIONS.md)、[PLAN](docs/PLAN.md)、[CONTEXT](docs/CONTEXT.md)、[LEVERAGE](docs/LEVERAGE.md) | 產品決定、開發步驟、用語對照、沿用的程式 |
| [archive/](docs/archive/baseline-spec-v1.0.md) | 最初的規格 v1.0，已被 SPEC 取代 |

## 授權

[MIT](LICENSE)。

## 致謝

這個專案用了很多人的心血，謝謝他們。

| 來源 | 用在哪裡 |
| --- | --- |
| [asciicn](https://github.com/antoniosumak/ascii-cn)（Antonio Šumak） | 整體的 ASCII 風格：外框、背景、動態文字、進度條、圖片先以字元出現的效果，以及隨機頭像的圖案 |
| [shadcn/ui](https://ui.shadcn.com) | 按鈕、輸入欄、表格、對話框等基本元件的起點 |
| [Base UI](https://base-ui.com) | 這些元件底下的操作行為和無障礙支援 |
| [Convex](https://www.convex.dev) | 資料庫、後端、即時同步和網頁託管，這個專案用的是它的免費方案 |
| [React](https://react.dev)、[React Router](https://reactrouter.com)、[Vite](https://vite.dev)、[Tailwind CSS](https://tailwindcss.com) | 網頁 |
| [dnd kit](https://dndkit.com) | 拖拉調整配對 |
| [Paper Play](https://april-zhu.com/paperplay)（April Zhu） | 任務庫配圖的風格靈感：巨大的日常物品、很小的人、粗紙的質感。配圖由 AI 生成，畫面內容另外設計，沒有使用原作的圖 |
| [Sonner](https://sonner.emilkowal.ski)、[input-otp](https://input-otp.rodz.dev) | 提示訊息、4 碼密碼輸入 |
| [Cascadia Mono](https://github.com/microsoft/cascadia-code)（透過 [Fontsource](https://fontsource.org)） | 字型 |

複製進來的程式碼和各自的授權，詳見 [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES.md)。

**AI 協作**：這個專案的程式碼、測試和文件，是由作者提出需求、決定規則並逐頁驗收，透過 [T3 Code](https://t3.codes) 操作 [Claude Code](https://claude.com/claude-code) 撰寫。
