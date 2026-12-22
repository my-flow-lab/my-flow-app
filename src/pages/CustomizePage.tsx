import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { AltArrowLeftIcon } from "@solar-icons/react/outline/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/outline/alt-arrow-right";
import { HeaderPage } from "../modules/ui/HeaderPage";
import { Dock, pages } from "../modules/components/Navbar";
import {
  assignTab,
  defaults,
  routes,
  useNavigation,
  type Destination,
} from "../modules/stores/navigation.store";
import { useText } from "../modules/stores/preferences.store";

export function CustomizePage() {
  const t = useText();
  const navigate = useNavigate();
  const { state } = useLocation();
  const choices = useRef<HTMLElement>(null);
  const saved = useNavigation((s) => s.tabs);
  const [tabs, setTabs] = useState(saved);
  const [selected, setSelected] = useState(0);
  const [previous, setPrevious] = useState<{ tabs: Destination[]; selected: number }>();
  const [ru, en] = pages[tabs[selected]];
  const label = t(ru, en);
  const changed = tabs.some((to, i) => to !== saved[i]);
  const button =
    "grid size-11 shrink-0 place-items-center rounded-xl bg-card active:bg-card-pressed disabled:opacity-30";
  function update(next: Destination[], index: number) {
    setPrevious({ tabs, selected });
    setTabs(next);
    setSelected(index);
  }
  function move(from: number, to: number) {
    if (from !== to) update(assignTab(tabs, from, tabs[to]), to);
  }
  function save() {
    useNavigation.setState({ tabs });
    if (state?.from === "/profile/settings") navigate(-1);
    else navigate("/profile/settings", { replace: true });
  }
  return (
    <>
      <HeaderPage
        name={t("Нижняя панель", "Navigation bar")}
        backTo="/profile/settings"
        rightContent={
          <button
            className="min-h-11 px-2 text-sm font-medium disabled:opacity-40"
            disabled={tabs.every((tab, i) => tab === defaults[i])}
            onClick={() => update(defaults, 0)}
          >
            {t("Сбросить", "Reset")}
          </button>
        }
      />
      <div
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto [scrollbar-width:none]"
        style={{ paddingBottom: 0 }}
      >
        <section className="[@media(min-height:580px)]:sticky top-0 z-10 space-y-3 bg-canvas pb-1">
          <h2 className="text-sm font-medium text-secondary">
            {t("Выберите вкладку на панели", "Select a tab on the bar")}
          </h2>
          <Dock
            tabs={tabs}
            active={selected}
            select={setSelected}
            menu={() => choices.current?.scrollIntoView({ block: "nearest" })}
            move={move}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              className={button}
              disabled={selected === 0}
              onClick={() => move(selected, selected - 1)}
              aria-label={t("Переместить влево", "Move left")}
            >
              <AltArrowLeftIcon size={20} />
            </button>
            <div className="text-center" aria-live="polite">
              <div className="font-semibold">{label}</div>
              <div className="text-xs text-secondary">
                {t("Позиция ", "Position ")}
                {selected + 1}
                {t(" из ", " of ")}
                {tabs.length}
              </div>
            </div>
            <button
              className={button}
              disabled={selected === tabs.length - 1}
              onClick={() => move(selected, selected + 1)}
              aria-label={t("Переместить вправо", "Move right")}
            >
              <AltArrowRightIcon size={20} />
            </button>
          </div>
        </section>
        <section ref={choices} className="space-y-2">
          <h2 className="font-semibold">
            {t("Заменить «" + label + "» на", "Replace " + label + " with")}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {routes
              .filter((to) => !tabs.includes(to))
              .map((to) => {
                const [name, english, Icon] = pages[to];
                return (
                  <button
                    key={to}
                    onClick={() => update(assignTab(tabs, selected, to), selected)}
                    className="flex min-h-16 items-center gap-2.5 rounded-2xl bg-card px-3 text-left text-sm font-medium active:bg-card-pressed motion-safe:transition-transform active:scale-[.98]"
                  >
                    <Icon size={22} className="shrink-0" />
                    {t(name, english)}
                  </button>
                );
              })}
          </div>
        </section>
        <p className="text-sm leading-5 text-secondary">
          {t(
            "Порядок можно менять стрелками или перетаскиванием. Чтобы открыть все страницы, смахните вверх по панели в приложении.",
            "Use the arrows or drag a tab to reorder it. Swipe up on the bar in the app to see all pages.",
          )}
        </p>
      </div>
      <div className="flex gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
        {previous && (
          <button
            className="min-h-12 rounded-2xl bg-card px-4 font-medium"
            onClick={() => {
              setTabs(previous.tabs);
              setSelected(previous.selected);
              setPrevious(undefined);
            }}
          >
            {t("Отменить", "Undo")}
          </button>
        )}
        <button
          className="min-h-12 flex-1 rounded-2xl bg-selected font-semibold text-on-selected disabled:opacity-40"
          disabled={!changed}
          onClick={save}
        >
          {t("Сохранить", "Save")}
        </button>
      </div>
    </>
  );
}
