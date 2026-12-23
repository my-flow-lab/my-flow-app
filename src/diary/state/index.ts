import { checks, hasGradeChecks } from "../integrations/grade-checks.service";
import { clearLocalTests } from "../notifications/notification-tests.store";
import { close } from "../../modules/libs/bottom-sheet";
import type { StudentOption } from "../api/login-student.util";
import { DiaryClient, DiaryError, type Profile } from "../api/diary-client.service";
import { news } from "../domain";
import type {
  AcademicRecord,
  AttestationResponse,
  Day,
  PerformanceCurrent,
  NotificationsResponse,
} from "../api/contracts";
import { addDays, startOfWeek, toKey } from "../../modules/helpers/calendar.util";
import { monthId, monthRange } from "../domain/schedule/months.util";
import { readVault, writeVault } from "../storage/vault.service";
import { decodeSnapshot, encodeSnapshot } from "../storage/cache.util";
import { dismiss, notify } from "../../modules/libs/notices";
import { usePreferences } from "../../modules/stores/preferences.store";
import { empty, useDiary, type Data } from "./diary.store";
import { archiveDays } from "../api/archive.service";
import { updateSchedule, updateGrades } from "./report-updates.util";

export { useDiary, type Data } from "./diary.store";
let lastRefresh = 0;
let active: DiaryClient | undefined;
const set = useDiary.setState;
// Все потребители одной недели или отчёта ожидают общий запрос до его завершения.
const pending = new Map<string, Promise<void>>();
export const weekId = (date: Date) => toKey(startOfWeek(date));
export const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let startup: Promise<void> | undefined;
let cleanup = Promise.resolve();

function saveCache() {
  clearTimeout(saveTimer);
  const client = active;
  const session = client?.snapshot();
  const state = useDiary.getState();
  if (!client || !session || session.id !== state.profile?.id || typeof window === "undefined")
    return;
  void writeVault(encodeSnapshot(session, state, state.synced ?? 0))
    .then(() => {
      if (active === client && useDiary.getState().storageError) set({ storageError: false });
    })
    .catch(() => {
      if (active === client) set({ storageError: true });
    });
}

// Debounce encrypted writes while a burst of independent reports arrives.
function scheduleSave() {
  if (typeof window === "undefined") return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveCache, 400);
}

// Смена клиента отделяет старые ответы от данных следующего пользователя.
function newClient() {
  const client = new DiaryClient((profile) => {
    if (active !== client) return;
    set({ profile });
    saveCache();
    if (!useDiary.getState().loading) void refreshDiary();
  });
  return client;
}

export function restoreDiary() {
  return (startup ??= (async () => {
    try {
      const value = await readVault();
      if (!value || active) return;
      const { session, data, synced } = decodeSnapshot(value);
      const client = newClient();
      client.restore(session);
      active = client;
      lastRefresh = synced;
      set({ ...data, unavailable: offline() }, true);
      await importBackground(client);
      if (client !== active) return;
      if (!offline() && Date.now() - synced >= 300000) void refreshDiary();
      else if (!offline() && usePreferences.getState().notifications.grades)
        void checkGrades(client);
    } catch {
      await writeVault().catch(() => {});
    }
  })());
}

export function logoutDiary() {
  clearLocalTests();
  const client = active;
  clearTimeout(saveTimer);
  lastRefresh = 0;
  active = undefined;
  dismiss("schedule-change");
  close();
  pending.clear();
  set(empty, true);
  cleanup = Promise.allSettled([cleanup, writeVault(), client?.logout()]).then((results) => {
    if (results[1].status === "rejected" && typeof window !== "undefined") {
      notify({
        id: "cleanup",
        text: "Не удалось очистить хранилище",
        details:
          "Удалите данные приложения в настройках устройства перед передачей телефона другому человеку.",
        duration: 15000,
      });
    }
  });
  return cleanup;
}

function activateStudent(client: DiaryClient, profile: Profile) {
  active?.detach();
  pending.clear();
  lastRefresh = 0;
  active = client;
  set({ ...empty, profile }, true);
  saveCache();
  void refreshDiary();
}

export function switchStudent(studentId: number) {
  const profile = useDiary.getState().profile;
  const selected = profile?.students?.find((student) => student.id === studentId);
  const session = active?.snapshot();
  if (!profile || !selected || !session || profile.id === studentId) return;
  const client = newClient();
  client.restore({ ...session, id: studentId });
  clearLocalTests();
  dismiss("schedule-change");
  activateStudent(client, { ...profile, ...selected });
}

export async function signIn(
  login: string,
  password: string,
  chooseStudent: (students: StudentOption[]) => Promise<number | undefined>,
) {
  if (active) await logoutDiary();
  await cleanup;
  if (!login || !password) throw Error("Введите логин и пароль");
  const client = newClient();
  const profile = await client.login(login, password);
  if (!profile.id || !profile.firstName || !profile.lastName) {
    await client.logout().catch(() => {});
    throw new DiaryError(422);
  }
  if (profile.students?.length) {
    const id = await chooseStudent(profile.students);
    const selected = profile.students.find((student) => student.id === id);
    const session = client.snapshot();
    if (!selected || !session) {
      await client.logout().catch(() => {});
      return false;
    }
    client.restore({ ...session, id: selected.id });
    activateStudent(client, { ...profile, ...selected });
  } else activateStudent(client, profile);
  return true;
}

function failed(client: DiaryClient, key: string, error: unknown) {
  if (client !== active) return;
  if (error instanceof DiaryError && error.status === 401) {
    logoutDiary();
    if (typeof window !== "undefined") {
      sessionStorage.setItem("potok.expired", "1");
      location.hash = "/login";
    }
    return;
  }
  const network =
    offline() || !(error instanceof DiaryError) || error.status >= 500 || error.status === 0;
  const msg = offline()
    ? "Нет сохранённых данных"
    : error instanceof DiaryError
      ? error.message
      : "Не удалось загрузить данные";
  set((s) => {
    const cached =
      s.loaded[key] ||
      (key === "performance" && s.performance) ||
      (key === "finals" && s.finals) ||
      (key === "statement" && s.statement) ||
      (key === "posts" && s.posts.length);
    return {
      unavailable: s.unavailable || network,
      errors: { ...s.errors, [key]: network && cached ? "" : msg },
    };
  });
}

export function fetchWeek(date: Date, force = false) {
  return loadLessons(date, "days", force);
}

export function fetchMonth(date: Date, force = false) {
  return loadLessons(date, "archiveDays", force);
}

function loadLessons(date: Date, target: "days" | "archiveDays", force: boolean): Promise<void> {
  const archive = target === "archiveDays";
  const client = active;
  const key = archive ? monthId(date) : weekId(date);
  const { loaded, errors } = useDiary.getState();
  if (
    !client ||
    (!force && loaded[key] && !errors[key] && (archive || Date.now() - loaded[key] < 300000))
  )
    return Promise.resolve();
  const task = pending.get(key);
  if (task) return task;
  if (offline()) {
    failed(client, key, new Error("Offline"));
    return Promise.resolve();
  }
  const { start, end } = archive
    ? monthRange(date)
    : { start: key, end: toKey(addDays(startOfWeek(date), 6)) };
  const response = archive
    ? archiveDays(client, start, end, () => active === client)
    : client.get<Day[]>("lessons", start, end);
  const request = response
    .then((result) => {
      if (active !== client) return;
      set((previous) => updateSchedule(previous, result, target, key, start, end, Date.now()));
      scheduleSave();
    })
    .catch((e) => failed(client, key, e))
    .finally(() => {
      if (active === client) pending.delete(key);
    });
  pending.set(key, request);
  return request;
}

function applyGrades(report: PerformanceCurrent, at: number) {
  set((previous) => updateGrades(previous, report, at));
  scheduleSave();
}

async function importBackground(client: DiaryClient) {
  const owner = useDiary.getState().profile?.id;
  if (!owner || !hasGradeChecks()) return;
  try {
    const { at, report } = await checks.latest({ owner });
    if (active === client && at && report && at > (useDiary.getState().gradeCheckedAt ?? 0))
      applyGrades(report, at);
  } catch {
    /* A missing background report must not invalidate the saved session. */
  }
}

function checkGrades(client: DiaryClient) {
  const running = pending.get("performance");
  if (running) return running;
  const task = (async () => {
    const report = await client.get<PerformanceCurrent>("performance");
    if (client === active) applyGrades(report, Date.now());
  })()
    .catch((error) => failed(client, "performance", error))
    .finally(() => {
      if (active === client) pending.delete("performance");
    });
  pending.set("performance", task);
  return task;
}

export async function refreshDiary() {
  const client = active;
  const { loading, profile } = useDiary.getState();
  if (!client || !profile || loading) return;
  if (offline()) {
    set({ unavailable: true });
    return;
  }
  lastRefresh = Date.now();
  set({ loading: true, unavailable: false });
  async function load(key: string, request: () => Promise<Partial<Data>>) {
    try {
      const result = await request();
      if (active === client) {
        set((s) => ({ ...result, errors: { ...s.errors, [key]: "" } }));
        scheduleSave();
      }
    } catch (e) {
      failed(client!, key, e);
    }
  }
  const now = new Date();
  await Promise.all([
    fetchWeek(now, true),
    checkGrades(client),
    load("finals", async () => {
      const finals = await client.get<AcademicRecord>("finals");
      if (!Array.isArray(finals?.subjects) || !Array.isArray(finals.academicYears))
        throw new DiaryError(422);
      return { finals };
    }),
    load("statement", async () => {
      const statement = await client.get<AttestationResponse>("statement");
      if (!Array.isArray(statement?.subjects)) throw new DiaryError(422);
      return { statement };
    }),
    load("posts", async () => {
      const items = await client.get<NotificationsResponse[]>("news");
      if (!Array.isArray(items)) throw new DiaryError(422);
      return { posts: news(items, profile.college || "Колледж") };
    }),
  ]);
  // Fetch secondary weeks in sequence after the visible week to keep login responsive.
  for (const offset of [1, -1, -2, -3]) {
    if (client !== active) return;
    await fetchWeek(addDays(now, offset * 7));
  }
  if (client === active) {
    set((s) => ({
      loading: false,
      synced:
        s.unavailable ||
        ["performance", "finals", "statement", "posts", weekId(now)].some((k) => s.errors[k])
          ? s.synced
          : Date.now(),
    }));
    scheduleSave();
  }
}

export async function refreshOnResume(fromVisibilityChange: boolean) {
  if (document.hidden) {
    if (fromVisibilityChange) saveCache();
    return;
  }
  const client = active;
  if (!client) return;
  if (fromVisibilityChange) await importBackground(client);
  if (client !== active || document.hidden || offline()) return;
  if (useDiary.getState().unavailable || Date.now() - lastRefresh >= 280000) void refreshDiary();
  else if (fromVisibilityChange && usePreferences.getState().notifications.grades)
    void checkGrades(client);
}
