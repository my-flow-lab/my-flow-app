import { AbsenceTypes, AbsenceTypesDescription, Grade, type MarkKeys } from "../../api/contracts";
import { toKey } from "../../../modules/helpers/calendar.util";

// Значение приходит числом, кодом или объектом. Неизвестный код не должен менять средний балл.
export function markOf(raw: unknown): string | number | null {
  if (raw && typeof raw === "object" && "value" in raw) return markOf(raw.value);
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  if (/^[2345]$/.test(String(raw))) return Number(raw);
  if (raw === "Fail" || raw === "Failure") return "Нз";
  if (raw !== "" && Object.hasOwn(Grade, raw)) return Grade[raw as MarkKeys];
  return null;
}

// Для строк из дневника сохраняем календарную часть независимо от часового пояса телефона.
export function localDay(value: unknown) {
  if (value instanceof Date) return toKey(value);
  return String(value ?? "").match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? "";
}

export function hhmm(value: string) {
  const match = /(?:^|T| )(\d{1,2}):(\d\d)/.exec(value);
  return match ? match[1].padStart(2, "0") + ":" + match[2] : "";
}

export function absenceCode(raw: unknown): keyof typeof AbsenceTypesDescription | undefined {
  if (typeof raw !== "string") return;
  const value = raw.trim();
  if (Object.hasOwn(AbsenceTypes, value)) return AbsenceTypes[value as keyof typeof AbsenceTypes];
  if (value === "IsAbsentByInvalidReason") return "НП";
  if (Object.hasOwn(AbsenceTypesDescription, value))
    return value as keyof typeof AbsenceTypesDescription;
}
