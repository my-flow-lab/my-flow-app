import { useEffect } from "react";
import { android, check, checked, hasUpdater, updater, useUpdates } from "./update.store";

export function UpdateBootstrap() {
  useEffect(() => {
    if (!android) return;
    const frame = requestAnimationFrame(() => {
      if (hasUpdater)
        void updater.notifyAppReady().catch(() => useUpdates.setState({ status: "error" }));
    });
    const timer = window.setTimeout(() => {
      if (Date.now() - Number(localStorage.getItem(checked)) > 12 * 3600000) void check();
    }, 3500);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}

export function useUpdateAvailable() {
  return useUpdates((state) => state.status === "available");
}
