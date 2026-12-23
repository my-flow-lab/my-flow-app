import { useEffect } from "react";
import {
  android,
  check,
  getInstalledApkVersion,
  hasUpdater,
  updater,
  useUpdates,
} from "./update.store";
import { recordUpdate, reconcileInstallation } from "./update-journal.store";

export function UpdateBootstrap() {
  useEffect(() => {
    if (!android) return;
    const frame = requestAnimationFrame(() => {
      if (hasUpdater) void updater.notifyAppReady().catch(() => recordUpdate("ota_error"));
    });
    let active = true;
    void getInstalledApkVersion().then((installedVersion) => {
      if (active && useUpdates.getState().status === "idle")
        reconcileInstallation(installedVersion);
    });
    const timer = window.setTimeout(() => {
      void check();
    }, 3500);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}

export function useUpdateAvailable() {
  return useUpdates((state) => state.status === "available");
}
