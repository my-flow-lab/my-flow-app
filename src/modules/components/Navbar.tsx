import { Dock } from "./Dock";
import { PagePicker } from "./PagePicker";
import "./navbar.css";
import { useText } from "../stores/preferences.store";
import { useLocation, useNavigate } from "react-router";
import { activeTab, useNavigation } from "../stores/navigation.store";
import { open, close } from "../libs/bottom-sheet";
import { sheetNavigationDone } from "../libs/bottom-sheet/history.util";

export { Dock, PagePicker };
export { pages } from "./navigation-pages.constant";

export function Navbar() {
  const { pathname } = useLocation();
  const t = useText();
  const navigate = useNavigate();
  const tabs = useNavigation((s) => s.tabs);
  if (pathname === "/profile/settings/customize") return null;
  const active = activeTab(tabs, pathname);
  function go(to: string) {
    if (to !== pathname) navigate(to);
  }
  async function pick(to: string) {
    close();
    await sheetNavigationDone();
    go(to);
  }
  function menu() {
    open({
      label: t("Все страницы", "All pages"),
      element: (
        <PagePicker
          selected={tabs[active]}
          onPick={pick}
          customize={() => pick("/profile/settings/customize")}
        />
      ),
    });
  }
  return (
    <nav className="nav-dock" aria-label={t("Основная навигация", "Main navigation")}>
      <Dock tabs={tabs} active={active} select={(i) => go(tabs[i])} menu={menu} />
      <button className="sr-only pointer-events-auto focus:not-sr-only" onClick={menu}>
        {t("Все страницы", "All pages")}
      </button>
    </nav>
  );
}
