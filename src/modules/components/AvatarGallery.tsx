import { useText } from "../stores/preferences.store";

import { collections } from "../config/avatars.constant";
export function AvatarGallery({
  selected,
  choose,
}: {
  selected: string;
  choose: (id: string) => void;
}) {
  const t = useText();
  return (
    <div className="mx-auto w-full max-w-[410px] space-y-4">
      {collections.map(({ key, ru, en, items }) => (
        <section key={key} aria-label={t(ru, en)}>
          <h3 className="mb-1.5 px-1 text-sm font-semibold text-secondary">{t(ru, en)}</h3>
          <div className="grid grid-cols-5 gap-1">
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={selected === item.id}
                aria-label={t(item.title, item.english)}
                onClick={() => choose(item.id)}
                className="aspect-square min-w-0 rounded-full p-[3px] aria-pressed:bg-foreground motion-safe:transition-transform active:scale-95"
              >
                <img alt="" src={item.src} className="size-full rounded-full object-cover" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
