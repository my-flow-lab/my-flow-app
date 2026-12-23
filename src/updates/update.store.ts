import {
  Capacitor,
  CapacitorHttp,
  registerPlugin,
  type PluginListenerHandle,
} from "@capacitor/core";
import { create } from "zustand";
import { version } from "../../package.json";
import { repository } from "../../release.json";
import { inspectRelease } from "./release.service";
import { selectApk } from "./apk-release.util";
import { readChannel } from "./channel.util";
import { recordUpdate } from "./update-journal.store";
import { getApkErrorCode } from "./update-journal.util";

type Bundle = { id: string; version: string; checksum: string };
export const updater = registerPlugin<{
  notifyAppReady(): Promise<unknown>;
  getBuiltinVersion(): Promise<{ version: string }>;
  getNextBundle(): Promise<Bundle | null>;
  download(options: { url: string; version: string; checksum: string }): Promise<Bundle>;
  next(options: { id: string }): Promise<Bundle>;
}>("CapacitorUpdater");
type Apk = NonNullable<ReturnType<typeof selectApk>>;
const installer = registerPlugin<{
  getInstalledVersion(): Promise<{ version: string }>;
  install(options: Apk): Promise<{ permission: boolean; installed?: boolean }>;
  addListener(
    name: "progress",
    listener: (event: { percent: number }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(name: "installerOpened", listener: () => void): Promise<PluginListenerHandle>;
}>("ApkInstaller");

const key = import.meta.env.PUBLIC_OTA_KEY;
export const android = Capacitor.getPlatform() === "android";
export const hasUpdater = android && Capacitor.isPluginAvailable("CapacitorUpdater");
const ota = hasUpdater && !!key && import.meta.env.PUBLIC_OTA_REPO === repository;
type Candidate = Apk | Extract<Awaited<ReturnType<typeof inspectRelease>>, { kind: "web" }>;
type Status =
  | "idle"
  | "checking"
  | "available"
  | "current"
  | "downloading"
  | "queued"
  | "error"
  | "permission"
  | "opened"
  | "installed"
  | "unconfirmed"
  | "unpublished";
export const useUpdates = create<{
  status: Status;
  candidate: Candidate | null;
  progress: number;
  offeredVersion: string | null;
}>(() => ({ status: "idle", candidate: null, progress: 0, offeredVersion: null }));
const set = useUpdates.setState;

export async function getInstalledApkVersion(): Promise<string | null> {
  try {
    return (await installer.getInstalledVersion()).version;
  } catch {
    return null;
  }
}

export async function check() {
  if (
    !android ||
    ["checking", "downloading", "queued", "opened", "installed"].includes(
      useUpdates.getState().status,
    )
  )
    return;
  set({ status: "checking", candidate: null, progress: 0 });
  try {
    if (ota) {
      const pending = await updater.getNextBundle();
      if (pending?.id && pending.version !== version) return set({ status: "queued" });
    }
    const response = await CapacitorHttp.get({
      url: "https://api.github.com/repos/" + repository + "/releases?per_page=50",
      headers: { Accept: "application/vnd.github+json", "User-Agent": "Potok-Android/" + version },
      connectTimeout: 6000,
      readTimeout: 10000,
      disableRedirects: true,
    });
    if (response.status === 404) {
      recordUpdate("releases_unavailable");
      return set({ status: "unpublished" });
    }
    if (response.status !== 200 || !Array.isArray(response.data))
      throw Error("Release list unavailable");
    let candidate: Apk | null;
    try {
      candidate = selectApk(response.data, version, readChannel());
    } catch {
      recordUpdate("check_invalid_apk");
      return set({ status: "error" });
    }
    if (candidate) {
      recordUpdate("update_available", candidate.version);
      set({ candidate, status: "available" });
    } else if (!response.data.length) set({ status: "unpublished" });
    else {
      const latest = response.data.find(
        (item: unknown) =>
          item &&
          typeof item === "object" &&
          "prerelease" in item &&
          item.prerelease === false &&
          "draft" in item &&
          item.draft === false,
      );
      if (ota && latest && !version.includes("-beta.")) {
        const builtin = await updater.getBuiltinVersion();
        const web = await inspectRelease(latest, key, repository, version, builtin.version);
        if (web?.kind === "native") throw Error("Missing APK");
        if (web) recordUpdate("update_available", web.version);
        set({ candidate: web, status: web ? "available" : "current" });
      } else set({ status: "current" });
    }
  } catch {
    recordUpdate("check_failed");
    set({ status: "error", candidate: null });
  }
}

export async function install() {
  const { candidate, status } = useUpdates.getState();
  if (!candidate || !["available", "permission", "error", "unconfirmed"].includes(status)) return;
  set({ status: "downloading", progress: 0 });
  const listeners: PluginListenerHandle[] = [];
  try {
    if (candidate.kind === "apk") {
      recordUpdate("apk_started", candidate.version);
      listeners.push(
        await installer.addListener("progress", ({ percent }) => set({ progress: percent })),
      );
      listeners.push(
        await installer.addListener("installerOpened", () => {
          recordUpdate("installer_opened", candidate.version);
          set({ status: "opened", progress: 100 });
        }),
      );
      const result = await installer.install(candidate);
      if (result.permission) {
        recordUpdate("permission_required", candidate.version);
        set({ status: "permission", progress: 100 });
      } else if (result.installed) {
        recordUpdate("apk_installed", candidate.version);
        set({ status: "installed", progress: 100 });
      } else {
        // A web bundle running on an older native build cannot receive installer results.
        recordUpdate("apk_unconfirmed", candidate.version);
        set({ status: "unconfirmed", progress: 100 });
      }
    } else {
      const { url, version, checksum } = candidate;
      const bundle = await updater.download({ url, version, checksum });
      if (!bundle.id || bundle.version !== version || bundle.checksum?.toLowerCase() !== checksum)
        throw Error("Invalid bundle");
      await updater.next({ id: bundle.id });
      recordUpdate("ota_queued", version);
      set({ status: "queued" });
    }
  } catch (error) {
    recordUpdate(
      candidate.kind === "apk" ? getApkErrorCode(error) : "ota_error",
      candidate.version,
    );
    set({ status: "error" });
  } finally {
    await Promise.allSettled(listeners.map((listener) => listener.remove()));
  }
}
