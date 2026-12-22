import { useDiary } from "../diary/state";
import { useText } from "../modules/stores/preferences.store";
import type { profileServices } from "../modules/config/profile-services.constant";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { bells, pairLabel } from "../modules/helpers/bells.util";

type Props = { service: (typeof profileServices)[number] };

export function ProfileServicePage({ service }: Props) {
  const diary = useDiary();
  const t = useText();
  const lessons = Object.values(diary.days).flat();
  const details =
    service.path === "bells"
      ? [
          ...new Set(
            [...bells, ...lessons.map((l) => l.times)].map((time) => time.start + "–" + time.end),
          ),
        ]
          .sort()
          .map((v) => [v, pairLabel(v.slice(0, 5)) ?? ""])
      : [...new Set(lessons.map((l) => l.principal))]
          .filter((n) => n !== "—")
          .map((n) => [
            n,
            [...new Set(lessons.filter((l) => l.principal === n).map((l) => l.subject))].join(", "),
          ]);
  return (
    <>
      <HeaderPage name={t(service.title, service.english)} backTo="/profile" />
      <dl className="flex flex-col gap-2 overflow-y-auto pb-24 [scrollbar-width:none]">
        {!details.length && <p>Нет данных из дневника</p>}
        {details.map(([name, value]) => (
          <div
            key={name}
            className={`flex rounded-2xl bg-card p-3 ${service.path === "bells" ? "items-center justify-between" : "flex-col gap-1"}`}
          >
            <dt className="font-semibold">{name}</dt>
            {value && <dd className="text-sm text-secondary">{value}</dd>}
          </div>
        ))}
      </dl>
    </>
  );
}
