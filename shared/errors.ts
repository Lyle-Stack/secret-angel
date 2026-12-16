/** Every refusal a person can meet, and what they read. */
export const ERROR_MESSAGES = {
  "already-revealed": "已經揭曉過，不能返回",
  "bad-image": "無法使用這張圖片，請換一張",
  "in-use": "正在使用中，不能刪除",
  "invalid-text": "內容的字數不符合規定",
  "name-taken": "這個名稱已經有人使用",
  "not-found": "找不到這個頁面",
  "pairing-impossible": "剩下的人無法合法配對，請先解除部分配對",
  "pairing-invalid": "配對還不完整或不合法",
  "round-closed": "這一輪已經截止",
  "round-not-open": "這一輪還沒開始",
  "round-order": "不能改變各輪的先後順序",
  "round-overlap": "輪次的時間重疊",
  "rounds-not-over": "最後一輪還沒結束",
  "signed-out": "登入已失效，請重新登入",
  stale: "有人剛剛改過，已載入最新內容",
  "target-limit": "已達猜測上限",
  "target-unavailable": "不能選這位夥伴，請換一位",
  "too-fast": "操作太頻繁，請稍後再試",
  "wrong-state": "活動狀態已改變，請重新整理",
  "you-left": "你已離開這場活動，不能再猜測",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;
