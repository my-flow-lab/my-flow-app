import { createStore } from "zustand/vanilla";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { useText } from "../../stores/preferences.store";
import { open } from "../bottom-sheet";
import "./notices.css";

type Notice = {
  id: string;
  text: string;
  details?: string;
  duration?: number;
  onOpen?: () => void;
};

const notices = createStore<{ items: Notice[] }>(() => ({ items: [] }));
const latest = (): Notice | undefined => notices.getState().items[0];

export function dismiss(id: string) {
  notices.setState((s) => ({ items: s.items.filter((item) => item.id !== id) }));
}

export function notify(notice: Notice) {
  notices.setState((s) => ({
    items: [notice, ...s.items.filter((item) => item.id !== notice.id)],
  }));
}

export function isDismissSwipe(dx: number, dy: number) {
  return dy <= -22 && -dy > Math.abs(dx);
}

function Message({ notice, active }: { notice: Notice; active: boolean }) {
  const t = useText();
  const { id, text, details, duration = 7000 } = notice;
  const expandable = !!notice.onOpen || !!details || text.length > 65;
  const start = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  // Only count time for the message actually on screen. Zero keeps it open.
  useEffect(() => {
    if (!active || held || focused || duration <= 0) return;
    const timer = setTimeout(() => {
      if (latest() === notice) dismiss(id);
    }, duration);
    return () => clearTimeout(timer);
  }, [notice, active, held, focused, duration, id]);

  function showDetails() {
    if (latest() !== notice) return;
    if (notice.onOpen) notice.onOpen();
    else
      open({
        label: text,
        element: (
          <section className="space-y-3">
            <h2 className="text-lg font-bold">{text}</h2>
            {details && (
              <p className="whitespace-pre-line text-[15px] leading-6 text-secondary">{details}</p>
            )}
          </section>
        ),
      });
    dismiss(id);
  }

  return (
    <div
      className="notice-row"
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        start.current = { x: e.clientX, y: e.clientY, pointer: e.pointerId };
        (e.target as Element).setPointerCapture(e.pointerId);
        setHeld(true);
      }}
      onLostPointerCapture={() => {
        start.current = null;
        setHeld(false);
      }}
      onPointerUp={(e) => {
        const origin = start.current;
        if (origin?.pointer !== e.pointerId) return;
        start.current = null;
        setHeld(false);
        if (isDismissSwipe(e.clientX - origin.x, e.clientY - origin.y)) dismiss(id);
      }}
    >
      {expandable ? (
        <button
          className="notice-text"
          type="button"
          aria-haspopup="dialog"
          tabIndex={active ? 0 : -1}
          onClick={showDetails}
        >
          <span className="line-clamp-2">{text}</span>
          <AltArrowRightIcon size={15} className="shrink-0 text-secondary" />
        </button>
      ) : (
        <div className="notice-text">{text}</div>
      )}
      <button
        className="notice-close"
        type="button"
        tabIndex={active ? 0 : -1}
        aria-label={t("Закрыть уведомление", "Dismiss notification")}
        onClick={() => dismiss(id)}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M3 3l10 10M13 3L3 13"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

export function NoticeHost() {
  const notice = useSyncExternalStore(notices.subscribe, latest, latest);
  // Retain the outgoing row until the content has slid back into place.
  const [previous, setPrevious] = useState(notice);
  useEffect(() => {
    if (notice) {
      setPrevious(notice);
      return;
    }
    const timer = setTimeout(() => setPrevious(undefined), 340);
    return () => clearTimeout(timer);
  }, [notice]);
  const row = notice ?? previous;
  return (
    <div className="notice-slot" data-open={!!notice} role="status" aria-atomic="true">
      <div className="notice-clip" aria-hidden={!notice}>
        {row && <Message key={row.id} notice={row} active={!!notice} />}
      </div>
    </div>
  );
}
