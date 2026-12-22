import { Picture } from "./Picture";
import { Picker } from "./Picker";
import { useArt, useProfileAvatar } from "../stores/profile-art.store";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { CameraIcon } from "@solar-icons/react/outline/camera";
import { useText } from "../stores/preferences.store";
import { open, push } from "../libs/bottom-sheet";

export { Picker };
export { mascotColors } from "../helpers/profile-images.util";

export function ProfileArt({ initials }: { initials: string }) {
  const t = useText();
  const { current } = useProfileAvatar();
  const label = t("Выбрать аватар", "Choose avatar");
  return (
    <button
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => open({ label, element: <Picker kind="avatars" initials={initials} /> })}
      className="relative size-28 rounded-full text-3xl font-bold motion-safe:transition-transform active:scale-95"
    >
      <span className="grid size-full place-items-center overflow-hidden rounded-full bg-sheet-card">
        <Picture kind="avatars" initials={initials} {...current} />
      </span>
      <span className="absolute -bottom-0.5 right-0 grid size-9 place-items-center rounded-full border-[3px] border-canvas bg-selected text-on-selected">
        <CameraIcon size={17} aria-hidden />
      </span>
    </button>
  );
}

export function IconSetting() {
  const t = useText();
  const current = useArt((s) => s.icons);
  const label = t("Иконка приложения", "App icon");
  return (
    <button
      className="flex min-h-14 items-center gap-3 rounded-2xl bg-sheet-card px-3 text-left"
      onClick={() => push({ label, element: <Picker kind="icons" /> })}
    >
      <span className="size-9 overflow-hidden rounded-[24%]">
        <Picture kind="icons" id={current} />
      </span>
      <span className="flex-1">{label}</span>
      <AltArrowRightIcon size={17} className="text-secondary" />
    </button>
  );
}
