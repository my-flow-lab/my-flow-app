// Ограничение на диапазон запоминаем только для текущего клиента и только после успешной недели.
import { DiaryClient, DiaryError } from "./diary-client.service";
import type { Day } from "./contracts";
import { addDays, toKey } from "../../modules/helpers/calendar.util";

const weeklyOnly = new WeakSet<DiaryClient>();

export async function archiveDays(
  client: DiaryClient,
  start: string,
  end: string,
  isActive: () => boolean,
) {
  if (!weeklyOnly.has(client)) {
    try {
      return await client.get<Day[]>("lessons", start, end);
    } catch (error) {
      if (!(error instanceof DiaryError) || ![400, 413, 422].includes(error.status)) throw error;
    }
  }
  const rows: Day[] = [];
  for (let d = new Date(start + "T12:00:00"); toKey(d) <= end; d = addDays(d, 7)) {
    if (!isActive()) return [];
    const last = toKey(addDays(d, 6));
    const part = await client.get<Day[]>("lessons", toKey(d), last > end ? end : last);
    if (!Array.isArray(part)) throw new DiaryError(422);
    weeklyOnly.add(client);
    rows.push(...part);
  }
  return rows;
}
