import { useText } from "../stores/preferences.store";
import { useRef, useState, useTransition, type CSSProperties, type PointerEvent } from "react";
import { tabWeight, trackTab, type Gesture, type Destination } from "../stores/navigation.store";
import { pages } from "./navigation-pages.constant";

export function Dock({
  tabs,
  active,
  select,
  menu,
  move,
}: {
  tabs: Destination[];
  active: number;
  select: (index: number) => void;
  menu: () => void;
  move?: (from: number, to: number) => void;
}) {
  const t = useText();
  const drag = useRef<Gesture | null>(null);
  const suppress = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [pending, transition] = useTransition();
  const [target, setTarget] = useState(active);
  const position = preview ?? (pending ? target : active);
  function choose(index: number) {
    if (move) return select(index);
    // Keep the released tab highlighted while the router loads its screen.
    setTarget(index);
    transition(() => select(index));
  }
  function start(e: PointerEvent<HTMLButtonElement>, from: number) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    suppress.current = false;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from,
      left: rect.left - from * rect.width,
      width: rect.width * tabs.length,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function cancel(e: PointerEvent) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    suppress.current = true;
    setPreview(null);
  }
  function handle(e: PointerEvent, release = false) {
    const origin = drag.current;
    if (!origin || origin.id !== e.pointerId) return;
    const state = trackTab(origin, e.clientX, e.clientY, tabs.length);
    if (!release) {
      if (state.mode === "slide") setPreview(state.position);
      return;
    }
    drag.current = null;
    setPreview(null);
    suppress.current = state.mode !== "tap";
    if (state.mode === "menu") menu();
    if (state.mode === "slide") {
      if (move) move(origin.from, state.index);
      else choose(state.index);
    }
  }
  return (
    <div
      className="app-navbar"
      data-sliding={preview !== null}
      onPointerMove={(e) => handle(e)}
      onPointerUp={(e) => handle(e, true)}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span
        aria-hidden
        className="nav-lens"
        style={{
          transform: "translate3d(" + Math.max(0, position) * 100 + "%,0,0)",
          opacity: position < 0 ? 0 : 1,
        }}
      />
      {tabs.map((to, i) => {
        const [ru, en, Outline, Bold] = pages[to];
        const weight = tabWeight(position, i);
        const label = t(ru, en);
        return (
          <button
            type="button"
            key={to}
            aria-current={!move && active === i ? "page" : undefined}
            aria-pressed={move ? active === i : undefined}
            style={{ "--highlight": weight * 100 + "%" } as CSSProperties}
            aria-label={move ? t("Выбрать вкладку ", "Select tab ") + label : label}
            onPointerDown={(e) => start(e, i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                menu();
              }
            }}
            onClick={(e) => {
              if (!suppress.current || e.detail === 0) choose(i);
            }}
          >
            <span className="nav-glyph" aria-hidden>
              <Outline
                size={21}
                color="currentColor"
                style={{ opacity: Outline === Bold ? 1 : Math.min(1, 2 * (1 - weight)) }}
              />
              {Outline !== Bold && (
                <Bold size={21} color="currentColor" style={{ opacity: weight }} />
              )}
            </span>
            <span className="nav-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
