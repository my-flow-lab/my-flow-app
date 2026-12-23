import { WelcomeSplash } from "./modules/components/WelcomeSplash";
import { UpdateBootstrap } from "./updates/UpdateBootstrap";
import { UpdatePrompt } from "./updates/UpdatePrompt";
import { WidgetSync } from "./modules/WidgetSync";
import { NotificationsPage } from "./pages/NotificationsPage";
import { installSheetHistory } from "./modules/libs/bottom-sheet/history.util";
import { SettingsPage } from "./pages/SettingsPage";
import { AdminPage } from "./pages/AdminPage";
import { ReleasesPage, ReleasePage, PreviewRestartNotice } from "./updates/PreviewControls";
import { SupportPage } from "./pages/SupportPage";
import { PreferencesSync } from "./modules/stores/preferences.store";
import "@fontsource-variable/geist";
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { restoreDiary, useDiary } from "./diary/state";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { HashRouter, Navigate, Route, Routes } from "react-router";
import { LoginPage } from "./pages/LoginPage";
import { SchedulesPage } from "./pages/SchedulesPage";
import { Layout } from "./modules/ui/Layout";
import { ProfilePage } from "./pages/ProfilePage";
import { ProfileServicePage } from "./pages/ProfileServicePage";
import { profileServices } from "./modules/config/profile-services.constant";
import { NewsPage } from "./pages/NewsPage";
import { GradesPage } from "./pages/GradesPage";
import { GradeHistoryPage } from "./diary/ui/grades/GradeHistoryPage";
import { TodayPage } from "./pages/SchedulesPage";
import { CustomizePage } from "./pages/CustomizePage";
import { BottomSheetHost } from "./modules/libs/bottom-sheet";

const root = document.getElementById("root");
if (!root) throw new Error("Missing React root");
installSheetHistory();

// Ctrl+A can span selectable and non-selectable content in the same document.
document.addEventListener("copy", (event) => {
  const field = document.activeElement;
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) return;

  const selection = document.getSelection();
  if (!selection?.rangeCount) return;
  const node = selection.getRangeAt(0).commonAncestorContainer;
  const element = node instanceof Element ? node : node.parentElement;
  if (!element?.closest('.select-text, [contenteditable]:not([contenteditable="false"])')) {
    event.preventDefault();
  }
});

function RestoreSession({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void restoreDiary().then(() => setReady(true));
  }, []);
  return ready ? (
    children
  ) : (
    <div role="status" className="grid min-h-dvh place-items-center text-secondary">
      Открываем дневник…
    </div>
  );
}

function Entry() {
  const profile = useDiary((s) => s.profile);
  return profile ? <Navigate to="/schedule" replace /> : <LoginPage />;
}

const app = createRoot(root);
if (
  process.env.NODE_ENV === "development" &&
  new URLSearchParams(location.search).has("student-preview")
) {
  void import("./pages/StudentPickerPreview").then(({ StudentPickerPreview }) => {
    app.render(<StudentPickerPreview />);
  });
} else
  app.render(
    <StrictMode>
      <HashRouter>
        <WelcomeSplash />
        <PreferencesSync />
        <UpdateBootstrap />
        <RestoreSession>
          <WidgetSync />
          <Routes>
            <Route element={<Layout />}>
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/schedule" element={<SchedulesPage />} />
              <Route path="/today" element={<TodayPage />} />
              <Route path="/grades/finals" element={<GradesPage finalsOnly />} />
              <Route path="/grades" element={<GradesPage />} />
              <Route path="/grades/history" element={<GradeHistoryPage />} />
              <Route path="/news/:category?" element={<NewsPage />} />
              <Route path="/profile">
                <Route index element={<ProfilePage />} />
                <Route path="settings">
                  <Route index element={<SettingsPage />} />
                  <Route path="customize" element={<CustomizePage />} />
                  <Route path="help" element={<SupportPage page="help" />} />
                  <Route path="contact" element={<SupportPage page="contact" />} />
                  <Route path="about" element={<SupportPage page="about" />} />
                  <Route path="admin" element={<AdminPage />} />
                  <Route path="updates" element={<ReleasesPage />} />
                  <Route path="updates/:version" element={<ReleasePage />} />
                </Route>
                {profileServices.map((service) => (
                  <Route
                    key={service.path}
                    path={service.path}
                    element={<ProfileServicePage service={service} />}
                  />
                ))}
              </Route>
            </Route>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Entry />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
          <BottomSheetHost />
          <UpdatePrompt />
          <PreviewRestartNotice />
        </RestoreSession>
      </HashRouter>
    </StrictMode>,
  );
