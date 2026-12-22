import { useText } from "../stores/preferences.store";
import { useRef, useState } from "react";
import { routes, type Destination } from "../stores/navigation.store";
import { pages } from "./navigation-pages.constant";

export function PagePicker({
  onPick,
  selected,
  customize,
}: {
  onPick: (to: Destination) => void;
  selected?: Destination;
  customize?: () => void;
}) {
  const t = useText();
  const [slide, setSlide] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const groups = [routes.slice(0, 6), routes.slice(6)];
  const names = [t("Основные", "Main"), t("Сервисы", "Services")];
  function change(index: number) {
    const el = scroller.current;
    if (el)
      el.scrollTo({
        left: el.clientWidth * index,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  }
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">
        {customize ? t("Все страницы", "All pages") : t("Выбор вкладки", "Choose tab")}
      </h2>
      <div className="flex rounded-2xl bg-sheet-card p-1">
        {names.map((name, i) => (
          <button
            type="button"
            key={name}
            onClick={() => change(i)}
            aria-pressed={slide === i}
            className="min-h-10 flex-1 rounded-xl text-sm font-semibold aria-pressed:bg-selected aria-pressed:text-on-selected"
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {groups.map((group, i) => (
          <div
            key={i}
            className={`grid w-full shrink-0 snap-center auto-rows-fr gap-2 ${i === 0 ? "grid-cols-3" : "grid-cols-2"}`}
          >
            {group.map((to) => {
              const [ru, en, Icon] = pages[to];
              return (
                <button
                  key={to}
                  type="button"
                  aria-pressed={selected === to}
                  className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-sheet-card px-1 text-[13px] font-medium aria-pressed:bg-selected aria-pressed:text-on-selected active:opacity-70"
                  onClick={() => onPick(to)}
                >
                  <Icon size={26} />
                  <span className="max-w-full [overflow-wrap:anywhere]">{t(ru, en)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {customize && (
        <button
          className="min-h-12 w-full rounded-2xl bg-selected font-semibold text-on-selected"
          onClick={customize}
        >
          {t("Настроить панель", "Customize bar")}
        </button>
      )}
    </section>
  );
}
