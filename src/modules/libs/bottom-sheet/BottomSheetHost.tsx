import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { back, close, useBottomSheet, type SheetPage, type SheetSize } from "./bottom-sheet.store";
import "./sheet.css";

export function BottomSheetHost() {
  const state = useBottomSheet();
  // Only the renderer retains the outgoing view during the close animation.
  const [last, setLast] = useState<typeof state | null>(null);
  useLayoutEffect(() => {
    if (state.isOpen) setLast(state);
  }, [state]);
  const view = state.isOpen ? state : last;
  if (!view) return null;
  return (
    <Sheet
      key={view.id}
      stack={view.stack}
      action={view.action}
      visible={state.isOpen}
      onExited={setLast}
    />
  );
}

function pixels(size: SheetSize, viewport: number, content: number) {
  if (size === "auto") return content;
  if (typeof size === "number") return size;
  return parseFloat(size) * (size.endsWith("%") ? viewport / 100 : 1);
}

type Drag = { id: number; y: number; height: number; time: number };

function Sheet({
  stack,
  action,
  visible,
  onExited,
}: {
  stack: readonly SheetPage[];
  action: ReturnType<typeof useBottomSheet.getState>["action"];
  visible: boolean;
  onExited: (value: null) => void;
}) {
  const { options, key, index } = stack[stack.length - 1];
  const canGoBack = stack.length > 1;
  const {
    indicator = true,
    closeButton = true,
    overlay = true,
    closeOnOverlay = true,
    closeOnSwipe = true,
    closeOnEscape = true,
    backButton = true,
    label = "Панель",
  } = options;
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [offset, setOffset] = useState<number | null>(null);

  const [layout, setLayout] = useState({
    viewport: window.innerHeight,
    content: 0,
  });

  useLayoutEffect(() => {
    const node = dialog.current!;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    node.showModal();
    return () => {
      root.style.overflow = overflow;
      node.close();
    };
  }, []);

  useLayoutEffect(() => {
    const node = dialog.current!;
    const viewport = window.visualViewport;
    drag.current = null;
    setOffset(null);
    if (action !== "open") {
      content.current!.focus({ preventScroll: true });
    }
    function measure() {
      const height = viewport?.height ?? window.innerHeight;
      node.style.height = height + "px";
      node.style.top = (viewport?.offsetTop ?? 0) + "px";
      setLayout({
        viewport: height,
        content: header.current!.offsetHeight + content.current!.offsetHeight,
      });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header.current!);
    observer.observe(content.current!);
    viewport?.addEventListener("resize", measure);
    viewport?.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      viewport?.removeEventListener("resize", measure);
      viewport?.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [key, action]);

  useLayoutEffect(() => {
    if (visible) return;
    const animations = dialog
      .current!.getAnimations({ subtree: true })
      .filter((a) => a instanceof CSSAnimation && a.animationName === "sheet-out");
    let cancelled = false;
    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (!cancelled && !useBottomSheet.getState().isOpen) onExited(null);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, onExited]);

  const sizes: readonly SheetSize[] = options.sizes?.length ? options.sizes : ["auto"];
  const heights = sizes.map((size) => {
    const value = pixels(size, layout.viewport, layout.content);
    return Math.min(
      size === "100%" ? layout.viewport : layout.viewport - 12,
      Math.max(80, value || layout.content),
    );
  });
  const height = heights[index] ?? heights[0];
  const stops = [...new Set(heights)].sort((a, b) => a - b);
  const max = stops[stops.length - 1];
  const draggable = closeOnSwipe || stops.length > 1;

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!draggable || !e.isPrimary || e.button !== 0 || !visible) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      y: e.clientY,
      time: e.timeStamp,
      height: panel.current!.getBoundingClientRect().height,
    };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (from?.id !== e.pointerId) return;
    const next = from.height + from.y - e.clientY;
    setOffset(Math.max(closeOnSwipe ? 0 : stops[0], Math.min(max, next)));
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (from?.id !== e.pointerId) return;
    drag.current = null;
    setOffset(null);
    const delta = from.y - e.clientY;
    if (Math.abs(delta) < 5) return;
    const velocity = delta / Math.max(1, e.timeStamp - from.time);
    const next = from.height + delta;
    const flick = Math.abs(velocity) > 0.55 && Math.abs(delta) > 20;
    if (closeOnSwipe && (next < stops[0] * 0.68 || (flick && delta < 0 && height === stops[0]))) {
      close();
      return;
    }
    const projected = next + Math.max(-120, Math.min(120, velocity * 140));
    let target = stops.reduce((a, b) =>
      Math.abs(b - projected) < Math.abs(a - projected) ? b : a,
    );
    if (flick && target === height) {
      target = stops[stops.indexOf(height) + Math.sign(delta)] ?? height;
    }
    useBottomSheet.getState().setSizeIndex(heights.indexOf(target));
  }

  return (
    <dialog
      ref={dialog}
      className="sheet-root"
      aria-label={label}
      data-exit={!visible}
      data-overlay={overlay}
      onCancel={(event) => {
        event.preventDefault();
        if (canGoBack) back();
        else if (closeOnEscape) close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && overlay && closeOnOverlay) close();
      }}
    >
      <div
        ref={panel}
        className={`sheet-panel ${options.className ?? ""}`}
        data-full-height={(sizes[index] ?? sizes[0]) === "100%"}
        data-dragging={offset !== null}
        style={{ height: offset ?? height }}
      >
        <div
          ref={header}
          className="sheet-header"
          data-draggable={draggable}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onLostPointerCapture={() => {
            drag.current = null;
            setOffset(null);
          }}
        >
          {indicator && <span className="sheet-indicator" aria-hidden />}
          {canGoBack && backButton && (
            <button
              type="button"
              className="sheet-back"
              aria-label="Назад"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={back}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M15 5l-7 7 7 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          {closeButton && (
            <button
              type="button"
              className="sheet-close"
              aria-label="Закрыть"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={close}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M6 6L18 18M6 18L18 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
        {stack.map((page) => {
          const active = page.key === key;
          return (
            <div
              key={page.key}
              className="sheet-scroll"
              hidden={!active}
              data-action={active ? action : undefined}
            >
              <div
                className="sheet-content"
                ref={active ? content : undefined}
                tabIndex={-1}
                role="group"
                aria-label={page.options.label}
              >
                {page.options.element}
              </div>
            </div>
          );
        })}
      </div>
    </dialog>
  );
}
