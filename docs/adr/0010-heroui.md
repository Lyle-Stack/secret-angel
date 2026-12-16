# 0010 介面用 HeroUI v3 和 Pro

狀態：採用，2026-12-16

## 決定

畫面盡量直接使用 HeroUI 元件，第一版不自訂視覺風格。

| 用途 | 元件 |
| --- | --- |
| 組員 4 碼密碼 | `InputOTP`，4 格，只收數字。它沒有遮蔽選項，所以數字會顯示出來 |
| 管理員 4 碼密碼 | `TextField`，`type="password"`、`inputMode="numeric"`，避免投影時被看到 |
| 表單 | `TextField`、`TextArea`、`Select`、`Switch`、`NumberField`、`DatePicker` |
| 選猜測對象 | `RadioGroup` 卡片，或 `ListBox` |
| 名單與積分表 | 桌機 `Table`／`DataGrid`，手機用卡片 |
| 確認 | `AlertDialog` |
| 後台導覽 | `Tabs` 或 `Sidebar` |
| 配對拖拉【完整版】 | `Kanban` 的做法，底層是 React Aria 的拖放 |

## 理由

你其他專案已在使用，元件也已處理鍵盤操作和螢幕閱讀器。草稿版的時間應該花在規則和揭曉流程。

React Aria 的拖放支援鍵盤操作，所以不另外引入 dnd-kit。

## 後果

- Pro 需要授權。本機先執行 `npx heroui-pro login`；CI 用 `HEROUI_AUTH_TOKEN`。
- 之後要換風格，改 HeroUI 的主題變數，不要在各頁寫死顏色。
