import type { Paint } from "../helpers/mascot-paint.util";
import { personalMascot, sameAvatar, type AvatarStyle } from "../helpers/personal-mascot.util";
import { useDiary } from "../../diary/state/diary.store";
import { registerPlugin } from "@capacitor/core";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { source } from "../helpers/profile-images.util";
export const launcher = registerPlugin<{ select(options: { index: number }): Promise<void> }>(
  "LauncherIcon",
);

const original = { avatars: "mono-0", tint: "#ffffff" as Paint, backdrop: null as Paint | null };

export const useArt = create(
  persist(
    () => ({
      ...original,
      icons: "00",
      photos: {} as Record<number, string>,
      overrides: {} as Record<number, AvatarStyle>,
    }),
    { name: "potok.art" },
  ),
);

// ФИО и вычисленный вариант остаются в памяти только на время сессии.
const useSessionMascot = create<{ userId: number; personal: AvatarStyle }>(() => ({
  userId: 0,
  personal: { id: original.avatars, tint: original.tint, backdrop: original.backdrop },
}));

function syncProfile() {
  const profile = useDiary.getState().profile;
  if (!profile) {
    useSessionMascot.setState(useSessionMascot.getInitialState());
    return;
  }

  const userId = profile.id;
  useSessionMascot.setState({ userId, personal: personalMascot(profile) });

  // В старой версии только фото имели владельца. Переносим общий выбор один раз.
  const { avatars, tint, backdrop, overrides } = useArt.getState();
  if (avatars === original.avatars && tint === original.tint && !backdrop) return;
  const previous = { id: avatars, tint, backdrop };
  try {
    useArt.setState({ ...original, overrides: { [userId]: previous, ...overrides } });
  } catch {
    // Переполненное локальное хранилище не должно прерывать вход в дневник.
    console.warn("Could not persist the previous avatar");
  }
}

export function useProfileAvatar() {
  const { userId, personal } = useSessionMascot();
  const photo = useArt((state) => state.photos[userId]);
  const custom = useArt((state) => state.overrides[userId]);
  const style = custom ?? personal;
  return { userId, personal, current: photo ? { ...style, id: photo } : style };
}

export function saveProfileAvatar(userId: number, style: AvatarStyle) {
  const session = useSessionMascot.getState();
  if (!userId || userId !== session.userId) return;

  useArt.setState((state) => {
    const photos = { ...state.photos };
    if (style.id.startsWith("data:image/jpeg;base64,")) {
      photos[userId] = style.id;
      return { photos };
    }

    delete photos[userId];
    const overrides = { ...state.overrides };
    // Возврат к варианту по ФИО восстанавливает автоматический режим.
    if (sameAvatar(style, session.personal)) delete overrides[userId];
    else overrides[userId] = style;
    return { photos, overrides };
  });
}

function syncIcon() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) link.href = source("icons", useArt.getState().icons)!;
}

syncProfile();
useDiary.subscribe((state, previous) => {
  if (state.profile !== previous.profile) syncProfile();
});

if (typeof document !== "undefined") {
  syncIcon();
  useArt.subscribe((state, prev) => {
    if (state.icons !== prev.icons) syncIcon();
  });
}
