import { Picture } from "../../modules/components/Picture";
import { personalMascot } from "../../modules/helpers/personal-mascot.util";
import { useArt } from "../../modules/stores/profile-art.store";
import { sheetNavigationDone } from "../../modules/libs/bottom-sheet/history.util";
import { open, close } from "../../modules/libs/bottom-sheet";
import type { StudentOption } from "../api/login-student.util";
import { useText } from "../../modules/stores/preferences.store";
import "./student-picker.css";

type StudentPickerProps = {
  students: StudentOption[];
  currentId?: number;
  onSelect: (id: number) => void;
};

function StudentIdentity({ student }: { student: StudentOption }) {
  const t = useText();
  const photo = useArt((state) => state.photos[student.id]);
  const custom = useArt((state) => state.overrides[student.id]);
  const avatar = custom ?? personalMascot(student);
  return (
    <>
      <span className="student-avatar grid place-items-center overflow-hidden rounded-full bg-sheet-card">
        <Picture
          kind="avatars"
          {...avatar}
          id={photo ?? avatar.id}
          initials={student.firstName[0] + student.lastName[0]}
        />
      </span>
      <span className="text-balance font-semibold leading-tight tracking-tight [overflow-wrap:anywhere]">
        {student.firstName} {student.lastName}
      </span>
      {student.group && (
        <span className="text-sm text-secondary [overflow-wrap:anywhere]">
          {t("Группа ", "Group ")}
          {student.group}
        </span>
      )}
    </>
  );
}

function StudentPicker({ students, currentId, onSelect }: StudentPickerProps) {
  const t = useText();
  const onlyStudent = students.length === 1 ? students[0] : undefined;

  if (onlyStudent)
    return (
      <section className="student-choice">
        <h2 className="text-base text-secondary">{t("Дневник студента", "Student diary")}</h2>
        <div className="student-single flex flex-col items-center gap-2 text-2xl">
          <StudentIdentity student={onlyStudent} />
        </div>
        <button
          type="button"
          className="min-h-12 w-full max-w-[360px] rounded-2xl bg-selected px-4 font-semibold text-on-selected active:opacity-80"
          onClick={() => onSelect(onlyStudent.id)}
        >
          {t("Открыть дневник", "Open diary")}
        </button>
      </section>
    );

  return (
    <section className="student-choice">
      <h2 className="text-balance text-2xl font-bold tracking-tight">
        {t("Чей дневник открыть?", "Whose diary would you like to open?")}
      </h2>
      <div className="student-grid">
        {students.map((student) => {
          const isCurrent = student.id === currentId;
          return (
            <button
              key={student.id}
              type="button"
              aria-current={isCurrent}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-card px-2 py-5 active:bg-card-pressed motion-safe:transition-transform active:scale-95"
              onClick={() => onSelect(student.id)}
            >
              <StudentIdentity student={student} />
              {isCurrent && (
                <span className="mt-1 rounded-full bg-selected px-3 py-1 text-xs font-medium text-on-selected">
                  {t("Выбран", "Selected")}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function chooseStudent(
  students: StudentOption[],
  currentId?: number,
): Promise<number | undefined> {
  return new Promise((resolve) => {
    let selectedId: number | undefined;
    open({
      label: students.length === 1 ? "Дневник студента" : "Выберите студента",
      sizes: ["100%"],
      indicator: false,
      className: "student-picker",
      element: (
        <StudentPicker
          students={students}
          currentId={currentId}
          onSelect={(id) => {
            selectedId = id;
            close();
          }}
        />
      ),
      onClose: () => void sheetNavigationDone().then(() => resolve(selectedId)),
    });
  });
}
