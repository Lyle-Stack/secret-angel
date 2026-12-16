# 沿用的程式

以下改寫自作者自己的私人專案，可以直接使用。複製時清掉註解裡其他產品的名稱和內部討論，測試改用 Vitest。

| 檔案 | 用途 | 改了什麼 |
| --- | --- | --- |
| `shared/ids.ts` | 網址代碼 | 只留一種字母表 |
| `shared/time.ts` | 台北時間顯示 | 時區固定為 `Asia/Taipei` |
| `src/lib/image.ts` | 瀏覽器端壓縮。Safari 不能產生 WebP，改用 JPEG | 拿掉浮水印；先以 200KB 為目標，做不到才放寬到 500KB |
| `convex/lib/images.ts` | 伺服器檢查檔頭 | 改成本專案的大小上限 |
