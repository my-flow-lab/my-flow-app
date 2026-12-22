import { Capacitor, CapacitorHttp, registerPlugin } from "@capacitor/core";
import { useEffect } from "react";
import { create } from "zustand";
import { version } from "../../package.json";
import { repository } from "../../release.json";
import { inspectRelease } from "./release.service";
import { useText } from "../modules/stores/preferences.store";

type Bundle = { id: string; version: string; checksum: string };

const updater = registerPlugin<{
  notifyAppReady(): Promise<unknown>;
  getBuiltinVersion(): Promise<{ version: string }>;
  getNextBundle(): Promise<Bundle | null>;
  download(options: { url: string; version: string; checksum: string }): Promise<Bundle>;
  next(options: { id: string }): Promise<Bundle>;
}>("CapacitorUpdater");

const key = import.meta.env.PUBLIC_OTA_KEY;
const native =
  Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("CapacitorUpdater");
const enabled = native && !!repository && !!key && import.meta.env.PUBLIC_OTA_REPO === repository;

type Candidate = Awaited<ReturnType<typeof inspectRelease>>;

type Status = "idle" | "checking" | "available" | "current" | "downloading" | "queued" | "error";

const useUpdates = create<{ status: Status; candidate: Candidate }>(() => ({
  status: "idle",
  candidate: null,
}));
const set = useUpdates.setState;
const checked = "potok.updates.checked";

async function check() {
  if (!enabled || ["checking", "downloading", "queued"].includes(useUpdates.getState().status))
    return;
  set({ status: "checking", candidate: null });
  try {
    const pending = await updater.getNextBundle();
    if (pending?.id && pending.version !== version) return set({ status: "queued" });
    const builtin = await updater.getBuiltinVersion();
    const res = await CapacitorHttp.get({
      url: "https://api.github.com/repos/" + repository + "/releases/latest",
      headers: { Accept: "application/vnd.github+json", "User-Agent": "Potok-Android/" + version },
      connectTimeout: 6000,
      readTimeout: 10000,
      disableRedirects: true,
    });
    if (res.status !== 200) throw Error("No release");
    const candidate = await inspectRelease(res.data, key, repository, version, builtin.version);
    set({ candidate, status: candidate ? "available" : "current" });
    localStorage.setItem(checked, String(Date.now()));
  } catch {
    set({ status: "error" });
  }
}

async function install() {
  const { candidate, status } = useUpdates.getState();
  if (!enabled || status !== "available" || candidate?.kind !== "web") return;
  set({ status: "downloading" });
  try {
    const { url, version, checksum } = candidate;
    const bundle = await updater.download({ url, version, checksum });
    if (!bundle.id || bundle.version !== version || bundle.checksum?.toLowerCase() !== checksum)
      throw Error("Invalid bundle");
    await updater.next({ id: bundle.id });
    set({ status: "queued" });
  } catch {
    set({ status: "error", candidate: null });
  }
}

export function UpdateBootstrap() {
  useEffect(() => {
    if (!native) return;
    // Confirm only after the router and initial screen have committed, independent of the network.
    const frame = requestAnimationFrame(() => {
      void updater.notifyAppReady().catch(() => set({ status: "error" }));
    });
    const timer = window.setTimeout(() => {
      if (enabled && Date.now() - Number(localStorage.getItem(checked)) > 12 * 3600000)
        void check();
    }, 3500);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}

export function useUpdateAvailable() {
  return useUpdates((s) => s.status === "available");
}

export function UpdatePanel() {
  const t = useText();
  const { candidate, status } = useUpdates();
  if (!enabled) return null;
  const label = {
    idle: t("Проверить обновления", "Check for updates"),
    checking: t("Проверяем…", "Checking…"),
    current: t("Установлена последняя версия", "Up to date"),
    error: t("Не удалось обновить. Повторить", "Update failed. Retry"),
    available: t("Скачать обновление", "Download update") + " " + candidate?.version,
    downloading: t("Загрузка…", "Downloading…"),
    queued: t("Готово. Обновление применится при следующем запуске.", "Ready for the next launch."),
  };
  const style = "mt-3 block w-full rounded-xl bg-sheet-card p-3 text-center text-sm font-medium";
  if (candidate?.kind === "native")
    return (
      <a className={style} href={candidate.url} target="_blank" rel="noreferrer">
        {t("Нужна новая версия Android-приложения", "New Android app required")} · GitHub
      </a>
    );
  return (
    <button
      aria-live="polite"
      className={style}
      disabled={["checking", "downloading", "queued", "current"].includes(status)}
      onClick={status === "available" ? install : check}
    >
      {label[status]}
    </button>
  );
}
