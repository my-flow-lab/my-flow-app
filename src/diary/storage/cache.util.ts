import type { DiarySession } from "../api/diary-client.service";
import type { Data } from "../state/diary.store";

type Snapshot = { version: 1; session: DiarySession; data: Data; synced: number };

export function encodeSnapshot(session: DiarySession, state: Data, synced: number) {
  const data = { ...state, loading: false, errors: {}, storageError: false, unavailable: false };
  // Keep the most recently viewed semester and eight weeks of the journal.
  const ordered = Object.keys(state.loaded).sort((a, b) => state.loaded[b] - state.loaded[a]);
  const weeks = ordered.filter((k) => k.length === 10).slice(0, 8);
  const months = ordered.filter((k) => k.length === 7).slice(0, 8);
  data.loaded = Object.fromEntries([...weeks, ...months].map((k) => [k, state.loaded[k]]));
  data.archiveDays = Object.fromEntries(
    Object.entries(state.archiveDays).filter(([day]) => months.includes(day.slice(0, 7))),
  );
  data.days = Object.fromEntries(
    Object.entries(state.days).filter(([day]) =>
      weeks.some((start) => {
        const gap = Date.parse(day) - Date.parse(start);
        return gap >= 0 && gap < 7 * 86400000;
      }),
    ),
  );
  return JSON.stringify({ version: 1, session, data, synced } satisfies Snapshot);
}

export function decodeSnapshot(value: string): Snapshot {
  const snapshot: Snapshot = JSON.parse(value);
  const { data, session } = snapshot;
  if (
    snapshot.version !== 1 ||
    !session?.login ||
    !session.digest ||
    !data?.profile?.id ||
    data.profile.id !== session.id ||
    !data.loaded ||
    !Array.isArray(data.posts)
  )
    throw Error("Invalid diary cache");
  for (const days of [data.days, data.archiveDays]) {
    for (const [day, lessons] of Object.entries(days)) {
      for (const lesson of lessons) lesson.date = new Date(day + "T00:00:00");
    }
  }
  return snapshot;
}
