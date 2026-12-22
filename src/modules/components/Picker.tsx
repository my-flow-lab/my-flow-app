import { MascotPaintEditor } from "./MascotPaintEditor";
import { paintCss } from "../helpers/mascot-paint.util";
import { launcher, saveProfileAvatar, useArt, useProfileAvatar } from "../stores/profile-art.store";
import { sameAvatar } from "../helpers/personal-mascot.util";
import { gallerySources } from "../config/avatars.constant";
import { preparePhoto, palette, type Kind, moods } from "../helpers/profile-images.util";
import { Capacitor } from "@capacitor/core";
import { useState } from "react";
import { AddIcon } from "@solar-icons/react/outline/add";
import { AvatarGallery } from "./AvatarGallery";
import art from "../mocks/art.json";
import { useText } from "../stores/preferences.store";
import { push, back, close, useBottomSheet } from "../libs/bottom-sheet";
import { Picture } from "./Picture";
import { ArtPager } from "./ArtPager";

export function Picker({ kind, initials }: { kind: Kind; initials?: string }) {
  const t = useText();
  const { userId, personal, current } = useProfileAvatar();
  const [draft, setDraft] = useState(() =>
    kind === "avatars" ? current.id : useArt.getState().icons,
  );
  const [resetKey, setResetKey] = useState(0);
  const [photoError, setPhotoError] = useState(false);
  const photo = draft.startsWith("data:image/jpeg;base64,");
  const [tint, setTint] = useState(current.tint);
  const [backdrop, setBackdrop] = useState(current.backdrop);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const avatar = kind === "avatars";
  const android = Capacitor.getPlatform() === "android";
  const shape = avatar ? "rounded-full" : "rounded-[24%]";
  const [collection, setCollection] = useState(
    gallerySources.has(draft)
      ? "gallery"
      : photo || draft === "00" || draft.startsWith("mono-")
        ? "mono"
        : "classic",
  );
  const gallery = avatar && collection === "gallery";
  const mono = avatar && collection === "mono";
  const options = mono
    ? moods.map(([ru, en], i) => ({ id: "mono-" + i, name: t(ru, en) }))
    : art[kind];

  async function save() {
    if (busy) return;
    setBusy(true);
    const page = useBottomSheet.getState().stack.at(-1)?.key;
    try {
      if (!avatar && android && draft !== useArt.getState().icons) {
        await launcher.select({ index: Number(draft) });
      }
      if (avatar && userId) {
        saveProfileAvatar(userId, { id: draft, tint, backdrop });
      } else if (!avatar) {
        useArt.setState({ icons: draft });
      }
      if (page === useBottomSheet.getState().stack.at(-1)?.key) avatar ? close() : back();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 text-foreground">
      <h2 className="text-xl font-bold">
        {avatar ? t("Выбор аватара", "Choose avatar") : t("Иконка приложения", "App icon")}
      </h2>
      <div className="sticky top-0 z-10 flex flex-col gap-3 bg-[var(--sheet-bg,#161617)] py-1">
        <div
          className={`mx-auto grid ${gallery ? "size-20" : "size-24"} place-items-center overflow-hidden bg-sheet-card text-3xl font-bold ${shape}`}
        >
          <Picture kind={kind} id={draft} initials={initials} tint={tint} backdrop={backdrop} />
        </div>
        {avatar && (
          <div className="flex items-center gap-2">
            <div className="flex flex-1 rounded-2xl bg-sheet-card p-1">
              {["mono", "gallery", "classic"].map((key) => (
                <button
                  key={key}
                  aria-pressed={collection === key}
                  onClick={(e) => {
                    setCollection(key);
                    e.currentTarget.closest(".sheet-scroll")?.scrollTo({ top: 0 });
                  }}
                  className="min-h-10 flex-1 rounded-xl text-[clamp(11px,3.35vw,14px)] font-medium aria-pressed:bg-selected aria-pressed:text-on-selected"
                >
                  {key === "mono"
                    ? t("Маскоты", "Mascots")
                    : key === "gallery"
                      ? t("Картинки", "Pictures")
                      : t("Классика", "Classic")}
                </button>
              ))}
            </div>
            <label className="relative grid size-12 shrink-0 cursor-pointer place-items-center rounded-2xl bg-sheet-card focus-within:ring-2 focus-within:ring-foreground active:bg-card-pressed">
              <AddIcon size={24} aria-hidden="true" />
              <input
                type="file"
                accept="image/*"
                disabled={busy}
                aria-label={t("Выбрать своё фото", "Choose your photo")}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={async (event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (!file) return;
                  setBusy(true);
                  setPhotoError(false);
                  try {
                    setDraft(await preparePhoto(file));
                  } catch {
                    setPhotoError(true);
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
          </div>
        )}
      </div>
      {photoError && (
        <p role="alert" className="text-center text-sm text-danger">
          {t(
            "Не удалось открыть фото. Выберите другое изображение.",
            "Could not open this photo. Choose another image.",
          )}
        </p>
      )}
      {mono && (
        <div
          role="group"
          aria-label={t("Цвет и фон", "Color and background")}
          className="mx-auto grid w-full max-w-[320px] grid-cols-8"
        >
          {palette.map(([hex, ru, en]) => (
            <button
              key={hex}
              aria-label={t(ru, en)}
              aria-pressed={tint === hex}
              className="group grid min-h-11 place-items-center"
              onClick={() => setTint(hex)}
            >
              <span
                className="size-6 rounded-full group-aria-pressed:ring-2 group-aria-pressed:ring-foreground group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-[var(--sheet-bg,#161617)]"
                style={{ backgroundColor: hex }}
              />
            </button>
          ))}
          <button
            type="button"
            className="grid min-h-11 place-items-center"
            aria-label={t("Цвет и фон маскота", "Mascot color and background")}
            onClick={() =>
              push({
                label: t("Цвет и фон", "Color and background"),
                backButton: true,
                element: (
                  <MascotPaintEditor
                    id={draft.startsWith("mono-") ? draft : "mono-0"}
                    initial={tint}
                    initialBackdrop={backdrop}
                    onApply={(paint, background) => {
                      setTint(paint);
                      setBackdrop(background);
                    }}
                  />
                ),
              })
            }
          >
            <span className="grid size-7 place-items-center rounded-full bg-[conic-gradient(#ff94b3,#ffdb75,#77e4b7,#86c7ff,#b59aff,#ff94b3)]">
              <span
                className="size-5 rounded-full border-2 border-[var(--sheet-bg,#161617)]"
                style={{ background: paintCss(tint) }}
              />
            </span>
          </button>
        </div>
      )}
      {gallery ? (
        <AvatarGallery selected={draft} choose={setDraft} />
      ) : (
        <ArtPager
          key={collection + resetKey}
          kind={kind}
          columns={mono ? 4 : 5}
          options={options}
          selected={draft}
          tint={tint}
          backdrop={backdrop}
          onSelect={setDraft}
        />
      )}
      {!avatar && (
        <p className="text-center text-xs text-secondary">
          {android
            ? t(
                "На рабочем столе иконка может обновиться с задержкой.",
                "The home screen icon may take a moment to refresh.",
              )
            : t("В браузере изменится значок вкладки.", "This changes the browser tab icon.")}
        </p>
      )}
      {failed && (
        <p role="alert">
          {t("Не удалось сохранить выбор. Попробуйте ещё раз.", "Could not save. Try again.")}
        </p>
      )}
      <div className="sticky bottom-0 flex flex-col bg-[var(--sheet-bg,#161617)] pb-1">
        <div className="flex items-center justify-center gap-5">
          {avatar && !!userId && (
            <button
              type="button"
              disabled={busy}
              className="flex min-h-11 items-center gap-2 text-sm text-secondary aria-pressed:text-foreground"
              aria-pressed={sameAvatar({ id: draft, tint, backdrop }, personal)}
              onClick={() => {
                setDraft(personal.id);
                setTint(personal.tint);
                setBackdrop(personal.backdrop);
                setCollection("mono");
                setPhotoError(false);
                setResetKey((key) => key + 1);
              }}
            >
              <span className="size-6">
                <Picture kind="avatars" {...personal} />
              </span>
              {t("По ФИО", "From name")}
            </button>
          )}
          <button className="min-h-11 text-sm text-secondary" onClick={() => setDraft("00")}>
            {avatar
              ? t("Использовать инициалы", "Use initials")
              : t("Стандартная иконка", "Default icon")}
          </button>
        </div>
        <button
          disabled={busy}
          onClick={save}
          className="rounded-2xl bg-selected py-3 font-semibold text-on-selected"
        >
          {t("Сохранить", "Save")}
        </button>
      </div>
    </div>
  );
}
