import { create } from "zustand";
import { persist } from "zustand/middleware";
import { version } from "../../package.json";
import {
  getInterruptedInstallResult,
  isApkAttemptEvent,
  type UpdateEventCode,
} from "./update-journal.util";

interface UpdateEvent {
  time: number;
  code: UpdateEventCode;
  current: string;
  target?: string;
}

export const useUpdateJournal = create<{ events: UpdateEvent[] }>()(
  persist<{ events: UpdateEvent[] }>(() => ({ events: [] }), { name: "potok.updates.journal" }),
);

export function recordUpdate(code: UpdateEventCode, target?: string, current = version) {
  const entry: UpdateEvent = { time: Date.now(), code, current, target };
  try {
    useUpdateJournal.setState(({ events }) => ({ events: [entry, ...events].slice(0, 50) }));
  } catch {
    // Diagnostics must not interrupt downloads if persistent storage is unavailable.
  }
}

export function clearUpdateJournal() {
  useUpdateJournal.setState({ events: [] });
}

export function reconcileInstallation(installedVersion: string | null) {
  const latest = useUpdateJournal.getState().events.find((entry) => isApkAttemptEvent(entry.code));
  const result = getInterruptedInstallResult(latest, installedVersion);
  if (result && latest) recordUpdate(result, latest.target, latest.current);
}
