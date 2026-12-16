import { useEffect } from "react";

/** Keeps the screen on while the page is open, where the browser can. */
export function useWakeLock(): void {
  useEffect(() => {
    let isGone = false;
    let lock: WakeLockSentinel | null = null;

    // The browser lets go of it whenever the page is out of sight.
    async function hold() {
      if (document.visibilityState !== "visible") {
        return;
      }
      try {
        lock = await navigator.wakeLock.request("screen");
        if (isGone) {
          await lock.release();
        }
      } catch {
        // Not supported, or the battery is low. The page works without it.
      }
    }

    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      isGone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
}
