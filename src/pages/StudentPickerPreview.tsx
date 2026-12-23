import { useEffect, useRef, useState } from "react";
import { chooseStudent } from "../diary/ui/StudentPicker";
import type { StudentOption } from "../diary/api/login-student.util";
import { BottomSheetHost } from "../modules/libs/bottom-sheet";

const students: StudentOption[] = [
  { id: -1, firstName: "Алиса", lastName: "Соколова", patronymic: "Андреевна", group: "ИС-21" },
  { id: -2, firstName: "Михаил", lastName: "Соколов", patronymic: "Андреевич", group: "ПР-32" },
  { id: -3, firstName: "Вера", lastName: "Соколова", patronymic: "Андреевна", group: "ДЗ-11" },
  { id: -4, firstName: "Александр", lastName: "Соколов", patronymic: "Андреевич", group: "ЭК-42" },
];

export function StudentPickerPreview() {
  const started = useRef(false);
  const [selected, setSelected] = useState<StudentOption>();
  const [light, setLight] = useState(false);

  async function show(single: boolean, currentId?: number) {
    const id = await chooseStudent(single ? students.slice(0, 1) : students, currentId);
    if (id !== undefined) setSelected(students.find((student) => student.id === id));
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const mode = new URLSearchParams(location.search).get("student-preview");
    if (mode === "one" || mode === "many") void show(mode === "one");
  }, []);

  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 px-5 text-foreground">
        <p className="text-sm text-secondary">Превью · Вымышленные данные</p>
        <h1 className="mb-3 text-2xl font-bold">Выбор студента</h1>
        <button
          className="min-h-12 rounded-2xl bg-card font-medium"
          onClick={() => void show(true)}
        >
          Один студент
        </button>
        <button
          className="min-h-12 rounded-2xl bg-card font-medium"
          onClick={() => void show(false)}
        >
          Четыре студента
        </button>
        {selected && (
          <>
            <p role="status" className="mt-3 text-center">
              {selected.firstName} {selected.lastName} · {selected.group}
            </p>
            <button
              className="min-h-12 rounded-2xl bg-selected font-medium text-on-selected"
              onClick={() => void show(false, selected.id)}
            >
              Сменить студента
            </button>
          </>
        )}
        <button
          className="min-h-11 text-secondary"
          onClick={() => {
            document.documentElement.dataset.theme = light ? "dark" : "light";
            setLight(!light);
          }}
        >
          {light ? "Включить тёмную тему" : "Включить светлую тему"}
        </button>
      </main>
      <BottomSheetHost />
    </>
  );
}
