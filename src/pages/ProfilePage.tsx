import { chooseStudent } from "../diary/ui/StudentPicker";
import { RecapCard } from "../diary/ui/recap/RecapStories";
import { periods } from "../diary/domain/grades/periods.util";
import { useDiary, switchStudent } from "../diary/state";
import { ProfileArt } from "../modules/components/ProfileArt";
import { useText } from "../modules/stores/preferences.store";
import { Link } from "react-router";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { SettingsIcon } from "@solar-icons/react/outline/settings";
import { profileServices } from "../modules/config/profile-services.constant";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { Subtitle } from "../modules/ui/Subtitle";
import { open } from "../modules/libs/bottom-sheet";

export function ProfileDetails() {
  const t = useText();
  const { profile, finals, statement } = useDiary();
  if (!profile) return null;
  const current = finals && periods(finals).at(-1);
  const rows = [
    [t("Фамилия", "Last name"), profile.lastName],
    [t("Имя", "First name"), profile.firstName],
    [t("Отчество", "Middle name"), profile.patronymic],
    [t("Группа", "Group"), profile.group],
    [t("Курс", "Year"), current?.course],
    [t("Семестр", "Semester"), current?.semester ?? statement?.termNumber],
    [t("Учебный год", "Academic year"), current && current.year + "–" + (current.year + 1)],
    [t("Отделение", "Department"), statement?.departmentName],
    [t("Колледж", "College"), profile.collegeName || profile.college],
    [t("ID в дневнике", "Diary ID"), profile.id],
  ] as const;
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">{t("Мои данные", "My details")}</h2>
      <dl className="select-text divide-y divide-hairline rounded-2xl bg-sheet-card px-4">
        {rows.map(([label, value]) =>
          value ? (
            <div
              key={label}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
            >
              <dt className="text-sm text-secondary">{label}</dt>
              <dd className="text-[15px] font-medium [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </section>
  );
}

export const ProfilePage = () => {
  const t = useText();
  const { profile, finals, statement, performance } = useDiary();
  if (!profile) return null;
  const { lastName, firstName, group } = profile;
  const term = finals && periods(finals).at(-1);
  const semester = term?.semester ?? statement?.termNumber;
  const metrics =
    performance && performance.total > 0
      ? [
          [performance.average?.toFixed(2).replace(".", t(",", ".")), t("Средний балл", "Average")],
          [performance.total, t("Оценок", "Grades")],
          [
            performance.subjects.filter((s) => s.marks.length > 0).length,
            t("Предметов", "Subjects"),
          ],
        ]
      : [];

  return (
    <>
      <HeaderPage
        showLogo={false}
        name={t("Профиль", "Profile")}
        rightContent={
          <Link
            to="settings"
            state={{ from: "/profile" }}
            aria-label={t("Настройки", "Settings")}
            className="grid size-11 place-items-center rounded-2xl active:bg-card-pressed"
          >
            <SettingsIcon size={22} />
          </Link>
        }
      />
      <div className="flex w-full flex-col gap-5 overflow-y-auto pb-24 text-foreground [scrollbar-width:none]">
        <section className="flex shrink-0 flex-col items-center pt-1 text-center">
          <ProfileArt initials={firstName[0] + lastName[0]} />
          <h2 className="mt-3 max-w-full text-balance text-2xl font-bold leading-tight tracking-tight">
            {firstName} {lastName}
          </h2>
          <p className="mt-1 text-balance text-sm text-secondary">
            {[
              group && t("Группа ", "Group ") + group,
              term && t(term.course + " курс", "Year " + term.course),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {profile.students && profile.students.length > 1 && (
            <button
              type="button"
              aria-haspopup="dialog"
              className="mt-3 flex min-h-11 items-center gap-2 rounded-2xl bg-card px-4 font-medium active:bg-card-pressed"
              onClick={async () => {
                if (!profile.students) return;
                const id = await chooseStudent(profile.students, profile.id);
                if (id !== undefined && useDiary.getState().profile?.id === profile.id)
                  switchStudent(id);
              }}
            >
              {t("Сменить студента", "Switch student")}
              <AltArrowRightIcon size={16} />
            </button>
          )}
          {statement?.departmentName && (
            <p className="mt-1 line-clamp-2 max-w-[36ch] text-balance text-sm text-secondary">
              {statement.departmentName}
            </p>
          )}
        </section>
        <RecapCard profile />
        <section className="flex flex-col gap-2">
          <Subtitle
            name={t("Моя учёба", "My studies")}
            rightContent={
              term && (
                <span className="text-sm text-secondary">
                  {term.year}–{term.year + 1}
                </span>
              )
            }
          />
          <div className="divide-y divide-hairline overflow-hidden rounded-2xl bg-card">
            {!!metrics.length && (
              <Link
                to="/grades"
                className="grid grid-cols-3 divide-x divide-hairline py-4 text-center active:bg-card-pressed"
              >
                {metrics.map(([value, label]) => (
                  <span key={label} className="flex flex-col items-center gap-1 px-1">
                    <b className="text-[22px] leading-6 tabular-nums">{value}</b>
                    <span className="text-xs text-secondary">{label}</span>
                  </span>
                ))}
              </Link>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() =>
                open({ label: t("Мои данные", "My details"), element: <ProfileDetails /> })
              }
              className="flex min-h-14 w-full items-center gap-2 px-3.5 text-left active:bg-card-pressed"
            >
              <span className="flex-1 font-medium">{t("Мои данные", "My details")}</span>
              {!!semester && (
                <span className="text-sm text-secondary">
                  {t(semester + " семестр", "Semester " + semester)}
                </span>
              )}
              <AltArrowRightIcon size={17} className="text-muted" />
            </button>
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <Subtitle name={t("Сервисы колледжа", "College services")} />
          <nav
            aria-label={t("Сервисы колледжа", "College services")}
            className="overflow-hidden rounded-2xl bg-card"
          >
            {profileServices.map(({ path, title, english, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                state={{ from: "/profile" }}
                className="group flex items-center gap-3 pl-3.5 active:bg-card-pressed"
              >
                <Icon size={22} className="shrink-0 text-foreground/80" />
                <span className="flex min-h-14 flex-1 items-center gap-2 border-b border-hairline pr-3 group-last:border-0">
                  <span className="flex-1 font-medium">{t(title, english)}</span>
                  <AltArrowRightIcon size={17} className="text-muted" />
                </span>
              </Link>
            ))}
          </nav>
        </section>
      </div>
    </>
  );
};
