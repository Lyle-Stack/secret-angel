import { useMutation } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "../../convex/_generated/api";

/** The server's time less this device's. A phone's clock may be wrong. */
let offset: number | null = null;

/** The server's time, every second. Only for showing: the server decides. */
export function useNow(): number {
  const ask = useMutation(api.auth.clock);
  const [now, setNow] = useState(() => Date.now() + (offset ?? 0));

  useEffect(() => {
    if (offset === null) {
      void measure(ask);
    }
    const timer = setInterval(() => setNow(Date.now() + (offset ?? 0)), 1000);
    return () => clearInterval(timer);
  }, [ask]);

  return now;
}

async function measure(ask: () => Promise<number>): Promise<void> {
  const sentAt = Date.now();
  try {
    offset = (await ask()) - (sentAt + Date.now()) / 2;
  } catch {
    // Without an answer the device's own clock has to do.
  }
}

/** `2 天 3 小時`, `3 小時 20 分`, `20 分 5 秒` */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) {
    return hours % 24 > 0 ? `${days} 天 ${hours % 24} 小時` : `${days} 天`;
  }
  return hours > 0
    ? `${hours} 小時 ${minutes % 60} 分`
    : `${minutes} 分 ${seconds % 60} 秒`;
}
