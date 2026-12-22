import type { Paint } from "../helpers/mascot-paint.util";
import { useLayoutEffect, useRef, useState } from "react";
import { useText } from "../stores/preferences.store";
import type { Kind } from "../helpers/profile-images.util";
import { Picture } from "./Picture";

interface ArtPagerProps {
  kind: Kind;
  options: readonly { id: string; name: string }[];
  columns: 4 | 5;
  selected: string;
  tint: Paint;
  backdrop: Paint | null;
  onSelect: (id: string) => void;
}

export function ArtPager({
  kind,
  options,
  columns,
  selected,
  tint,
  backdrop,
  onSelect,
}: ArtPagerProps) {
  const t = useText();
  const viewport = useRef<HTMLDivElement>(null);
  const pageSize = columns * 4;
  const count = Math.ceil(options.length / pageSize);
  const shape = kind === "avatars" ? "rounded-full" : "rounded-[24%]";
  const [active, setActive] = useState(() => {
    const index = options.findIndex((option) => option.id === selected);
    return Math.max(0, Math.floor(index / pageSize));
  });
  const initialPage = useRef(active);

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element || initialPage.current === 0) return;

    // The sheet can mount hidden, before it has a measurable page width.
    const observer = new ResizeObserver(() => {
      if (!element.clientWidth) return;
      observer.disconnect();
      element.scrollTo({ left: initialPage.current * element.clientWidth, behavior: "instant" });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function goToPage(index: number) {
    const element = viewport.current;
    if (!element) return;

    element.scrollTo({
      left: element.clientWidth * index,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div className="mx-auto w-full max-w-[320px]">
      <div
        ref={viewport}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        onScroll={({ currentTarget }) => {
          if (!currentTarget.clientWidth) return;
          const index = Math.round(currentTarget.scrollLeft / currentTarget.clientWidth);
          setActive(Math.min(count - 1, Math.max(0, index)));
        }}
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className={`grid w-full shrink-0 snap-start snap-always content-start gap-2 ${columns === 4 ? "grid-cols-4" : "grid-cols-5"}`}
          >
            {options.slice(index * pageSize, (index + 1) * pageSize).map((item) => (
              <button
                type="button"
                key={item.id}
                aria-label={item.name}
                aria-pressed={selected === item.id}
                tabIndex={active === index ? 0 : -1}
                className={`aspect-square w-full min-w-0 p-[3px] aria-pressed:bg-foreground motion-safe:transition-transform active:scale-95 ${shape}`}
                onClick={() => onSelect(item.id)}
              >
                <span className={`pointer-events-none block size-full overflow-hidden ${shape}`}>
                  <Picture kind={kind} id={item.id} tint={tint} backdrop={backdrop} />
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="flex justify-center" role="group" aria-label={t("Страницы", "Pages")}>
          {Array.from({ length: count }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-current={active === index ? "page" : undefined}
              aria-label={t("Страница", "Page") + " " + (index + 1) + " / " + count}
              onClick={() => goToPage(index)}
              className="group grid h-11 w-[15px] place-items-center"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-secondary/40 group-aria-[current=page]:bg-foreground  motion-safe:transition-transform" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
