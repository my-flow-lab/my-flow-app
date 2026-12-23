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
  install(options: Apk): Promise<{ permission: boolean }>;
  addListener(
    name: "progress",
    listener: (event: { percent: number }) => void,
  ): Promise<PluginListenerHandle>;
}>("ApkInstaller");

const key = import.meta.env.PUBLIC_OTA_KEY;
export const android = Capacitor.getPlatform() === "android";
export const hasUpdater = android && Capacitor.isPluginAvailable("CapacitorUpdater");
const ota = hasUpdater && !!key && import.meta.env.PUBLIC_OTA_REPO === repository;
export const checked = "potok.updates.checked";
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
  | "unpublished";
export const useUpdates = create<{ status: Status; candidate: Candidate | null; progress: number }>(
  () => ({ status: "idle", candidate: null, progress: 0 }),
);
const set = useUpdates.setState;

export async function check() {
  if (!android || ["checking", "downloading", "queued"].includes(useUpdates.getState().status))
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
    if (response.status === 404) return set({ status: "unpublished" });
    if (response.status !== 200 || !Array.isArray(response.data))
      throw Error("Release list unavailable");
    const candidate = selectApk(response.data, version, readChannel());
    if (candidate) set({ candidate, status: "available" });
    else if (!response.data.length) set({ status: "unpublished" });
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
        set({ candidate: web, status: web ? "available" : "current" });
      } else set({ status: "current" });
    }
    localStorage.setItem(checked, String(Date.now()));
  } catch {
    set({ status: "error", candidate: null });
  }
}

export async function install() {
  const { candidate, status } = useUpdates.getState();
  if (!candidate || !["available", "permission", "opened", "error"].includes(status)) return;
  set({ status: "downloading", progress: 0 });
  let listener: PluginListenerHandle | undefined;
  try {
    if (candidate.kind === "apk") {
      listener = await installer.addListener("progress", ({ percent }) =>
        set({ progress: percent }),
      );
      const result = await installer.install(candidate);
      set({ status: result.permission ? "permission" : "opened", progress: 100 });
    } else {
      const { url, version, checksum } = candidate;
      const bundle = await updater.download({ url, version, checksum });
      if (!bundle.id || bundle.version !== version || bundle.checksum?.toLowerCase() !== checksum)
        throw Error("Invalid bundle");
      await updater.next({ id: bundle.id });
      set({ status: "queued" });
    }
  } catch {
    set({ status: "error" });
  } finally {
    await listener?.remove();
  }
}
