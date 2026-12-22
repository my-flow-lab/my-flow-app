import { scenes, RecapMascot } from "./RecapScenes";
import { useEffect, useMemo, useRef, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { dismiss, notify } from "../../../modules/libs/notices";
import { toKey } from "../../../modules/helpers/calendar.util";
import { useDiary } from "../../state";
import { recap2026, type Recap } from "../../domain/recap/recap.util";
import "./recap.css";

const useSeen = create(persist(() => ({ ids: [] as string[] }), { name: "college.recap.2026" }));
const useViewer = create(() => ({ owner: "" }));
const noticeId = "recap-2026";

function useReport() {
  const saved = useDiary((s) => s.recap);
  const performance = useDiary((s) => s.performance);
  return useMemo(
    () => saved ?? recap2026(performance?.subjects ?? [], toKey(new Date())),
    [saved, performance],
  );
}

export function useNewRecap() {
  const id = useDiary((s) => s.profile?.id);
  const seen = useSeen((s) => s.ids.includes(String(id)));
  return !!useReport() && !!id && !seen;
}

function openStory(owner: string) {
  dismiss(noticeId);
  useViewer.setState({ owner });
}

export function RecapCard({ profile = false }: { profile?: boolean }) {
  const fresh = useNewRecap();
  const report = useReport();
  const user = useDiary((s) => s.profile);
  if (!user || !report || (!profile && !fresh)) return null;
  return (
    <button
      className="recap-card shrink-0 rounded-2xl"
      aria-haspopup="dialog"
      onClick={() => openStory(String(user.id))}
    >
      <RecapMascot />
      <span className="mr-auto">
        <b className="block text-base">Итоги 2026 года</b>
        <span className="text-sm text-secondary">
          {fresh ? "Смотреть истории" : "Смотреть ещё раз"}
        </span>
      </span>
      <AltArrowRightIcon size={20} />
    </button>
  );
}

export function RecapHost() {
  const user = useDiary((s) => s.profile)!;
  const owner = String(user.id);
  const fresh = useNewRecap();
  const report = useReport();
  const showing = useViewer((s) => s.owner === owner);
  useEffect(() => {
    if (fresh)
      notify({
        id: noticeId,
        text: "Твои итоги 2026 года · Смотреть истории",
        duration: 10000,
        onOpen: () => openStory(owner),
      });
    return () => dismiss(noticeId);
  }, [fresh, owner]);
  useEffect(
    () => () => {
      useViewer.setState({ owner: "" });
    },
    [],
  );
  return showing && report ? <Stories data={report} owner={owner} name={user.firstName} /> : null;
}

function Stories({ data, owner, name }: { data: Recap; owner: string; name: string }) {
  const [story] = useState(() => scenes(data, name));
  const [index, setIndex] = useState(0);
  const [manual] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [holding, setHolding] = useState(false);
  const pressedAt = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const last = index === story.length - 1;

  const close = () => useViewer.setState({ owner: "" });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const hide = () => setHolding(document.hidden);
    document.addEventListener("visibilitychange", hide);
    return () => {
      el.close();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (last && !useSeen.getState().ids.includes(owner))
      useSeen.setState((s) => ({ ids: [...s.ids, owner] }));
  }, [last, owner]);
  const back = () => setIndex(Math.max(0, index - 1));
  const next = () => (last ? close() : setIndex(index + 1));
  return (
    <dialog
      ref={dialog}
      className="recap-dialog"
      aria-label="Итоги 2026 года"
      onCancel={close}
      data-paused={manual || holding}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") back();
        if (e.key === "ArrowRight") next();
      }}
    >
      <div className="recap-light" data-scene={story[index].key} aria-hidden />
      <div className="recap-progress" key={index} aria-hidden>
        {story.map((_, i) => (
          <span key={i}>
            {i <= index && (
              <i
                className={i === index && !last ? "running" : ""}
                onAnimationEnd={() => {
                  if (!last) setIndex(index + 1);
                }}
              />
            )}
          </span>
        ))}
      </div>
      <header className="relative flex items-center gap-2">
        <b className="mr-auto">Мой Поток</b>
        <button aria-label="Закрыть" className="text-2xl" onClick={close}>
          ×
        </button>
      </header>
      <div
        className="stage relative flex min-h-0 flex-1"
        aria-live="polite"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          pressedAt.current = e.timeStamp;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          setHolding(true);
        }}
        onLostPointerCapture={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onClickCapture={(e) => {
          if (e.detail && e.timeStamp - pressedAt.current > 300) e.stopPropagation();
        }}
      >
        <button aria-label="Назад" className="w-1/3" onClick={back} />
        <button
          aria-label={last ? "Завершить" : "Следующая история"}
          className="flex-1"
          onClick={next}
        />
        {story[index]}
      </div>
    </dialog>
  );
}
