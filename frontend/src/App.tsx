import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { applyTheme, getStoredTheme } from "./theme";
import type { Theme } from "./theme";
import OrganizationTable from "./components/OrganizationTable";
import ThemeIcon from "./components/ThemeIcon";
import OrganizationDetailsPage from "./components/OrganizationDetailsPage";
import OrganizationOperationsPage from "./components/OrganizationOperationsPage";
import OrganizationFormDialog from "./components/OrganizationFormDialog";
import type { Organization } from "./types/organization";
import { subscribeToDataUpdates } from "./api/dataUpdates";

export default function App() {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  const [path, setPath] = useState(() => window.location.pathname);
  const match = /^\/organizations\/([1-9]\d*)\/?$/.exec(path);
  const id = match ? Number(match[1]) : 0;
  const organizationId = id > 0 && id <= 2147483647 ? id : null;
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [notice, setNotice] = useState("");

  useEffect(() => subscribeToDataUpdates(() => setDataVersion((version) => version + 1)), []);

  useEffect(() => {
    function onPopState() {
      setPath(window.location.pathname);
      setCreating(false);
      setEditing(null);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const nextPath = event.currentTarget.pathname;
    window.history.pushState(null, "", nextPath);
    setPath(nextPath);
    window.scrollTo(0, 0);
  }

  function changeTheme(nextTheme: Theme) {
    applyTheme(nextTheme);
    setTheme(nextTheme);
  }

  function finishOperation(organization: Organization, message: string) {
    setDataVersion((version) => version + 1);
    setNotice(message);
    if (window.location.pathname === "/operations") {
      const nextPath = `/organizations/${organization.id}`;
      window.history.pushState(null, "", nextPath);
      setPath(nextPath);
      window.scrollTo(0, 0);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-name">Реестр организаций</span>
          <span className="lab-title">Лабораторная работа №1</span>
        </div>
        <div className="student-info">
          <p className="student-name">Лежнев Никита Сергеевич</p>
          <p className="student-details">
            <span>Группа <strong>PЗ312</strong></span>
            <span>ИСУ <strong>466495</strong></span>
          </p>
        </div>
        <div className="theme-switcher" role="group" aria-label="Цветовая тема" data-theme={theme}>
          <button
            type="button"
            aria-label="Светлая тема"
            title="Светлая тема"
            aria-pressed={theme === "light"}
            onClick={() => changeTheme("light")}
          >
            <ThemeIcon theme="light" />
          </button>
          <button
            type="button"
            aria-label="Тёмная тема"
            title="Тёмная тема"
            aria-pressed={theme === "dark"}
            onClick={() => changeTheme("dark")}
          >
            <ThemeIcon theme="dark" />
          </button>
          <button
            type="button"
            aria-label="Автоматическая тема"
            title="Автоматическая тема — как в системе"
            aria-pressed={theme === "auto"}
            onClick={() => changeTheme("auto")}
          >
            <ThemeIcon theme="auto" />
          </button>
        </div>
      </header>

      <main className="main-content">
        {notice && <p className="create-notice" role="status">{notice}</p>}
        <div hidden={path !== "/"}>
        <div className="organizations-heading">
          <h1>Организации</h1>
          <div className="organization-card-actions">
          <a className="action-button details-pill operations-link" href="/operations" onClick={navigate}>Инструменты</a>
          <button type="button" className="action-button details-pill create-primary" onClick={() => setCreating(true)}>
            Добавить организацию
          </button>
          </div>
        </div>
        <OrganizationTable onViewOrganization={navigate}
          onEditOrganization={setEditing} dataVersion={dataVersion} />
        </div>
        {organizationId !== null ? (
          <OrganizationDetailsPage key={organizationId} organizationId={organizationId}
            dataVersion={dataVersion} onBack={navigate} onEdit={setEditing} onDeleted={() => {
              setDataVersion((version) => version + 1);
              setNotice(`Организация #${organizationId} удалена.`);
              if (window.location.pathname === path) {
                window.history.replaceState(null, "", "/");
                setPath("/");
                window.scrollTo(0, 0);
              }
            }} />
        ) : path === "/operations" ? (
          <OrganizationOperationsPage onNavigate={navigate}
            onDismissed={(organization) => finishOperation(organization, `Все сотрудники организации «${organization.name}» уволены.`)}
            onMerged={(organization) => finishOperation(organization, `Создана организация «${organization.name}» (ID ${organization.id}).`)} />
        ) : path !== "/" && (
          <>
            <h1>Страница не найдена</h1>
            <a className="organization-back" href="/" onClick={navigate}>← К списку организаций</a>
          </>
        )}
      </main>
      {(creating || editing !== null) && (
        <OrganizationFormDialog organization={editing ?? undefined} onClose={() => {
          setCreating(false);
          setEditing(null);
        }} onSaved={(organization) => {
          setCreating(false);
          setEditing(null);
          setNotice(`Организация #${organization.id} ${editing ? "обновлена" : "создана"}.`);
          setDataVersion((version) => version + 1);
        }} />
      )}
    </div>
  );
}
