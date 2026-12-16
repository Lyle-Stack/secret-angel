# 0010 介面用 HeroUI v3 和 Pro

狀態：已被 [0011](0011-shadcn-base-ui.md) 取代，2026-12-16

## 決定

畫面直接用 HeroUI 和 HeroUI Pro 的元件，不自己造元件，也不自訂元件的樣式。寫之前先查文件有沒有現成的。

| 用途 | 元件 |
| --- | --- |
| 組員 4 碼密碼 | `InputOTP`，4 格，只收數字。它沒有遮蔽選項，所以數字會顯示出來 |
| 管理員 4 碼密碼 | `TextField`，`type="password"`、`inputMode="numeric"`，避免投影時被看到 |
| 表單 | `Form` 包住欄位，錯誤用欄位裡的 `FieldError`，伺服器的拒絕用 `validationErrors`。`ErrorMessage` 只能放在 `TagGroup` 這類元件裡，放在表單會讓畫面壞掉 |
| 日期和整點 | `DatePicker` 加 `TimeField` |
| 選猜測對象 | `RadioButtonGroup` |
| 後台的清單 | `DataGrid`；活動總覽用 `ListView`；積分表用 `Accordion` |
| 一列的操作 | `Dropdown` |
| 確認 | `AlertDialog` |
| 導覽 | `Navbar` 加 `Tabs`，分頁是真的連結 |
| 配對拖拉 | `DataGrid` 的 `onReorder`，底層是 React Aria 的拖放 |
| 上傳圖片 | `DropZone` |
| 沒有資料、提示 | `EmptyState`、`Alert` |

區塊只用標題加 `Separator` 分開，不用 `Card`。`Card` 只留給登入和單獨一則訊息。

顏色只改 HeroUI 的變數，集中在 `src/styles.css`：頁面灰、第一層白、第二層藍、第三層紫。`index.html` 的 `light` 主題和 `bg-background text-foreground` 不能拿掉，否則整頁會變成白底。

## 理由

你其他專案已在使用，元件也已處理鍵盤操作和螢幕閱讀器。時間應該花在規則和揭曉流程。

React Aria 的拖放支援鍵盤操作，所以不另外引入 dnd-kit。

## 後果

- Pro 需要授權。本機先執行 `bunx heroui-pro login`。建置和部署都在本機，CI 不需要 token。
- 之後要換風格，改 HeroUI 的主題變數，不要在各頁寫死顏色。
