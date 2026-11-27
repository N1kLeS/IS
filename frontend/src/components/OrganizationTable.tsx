import { useEffect, useRef, useState } from "react";
import type { MouseEventHandler } from "react";
import { getOrganizationCount, getOrganizations } from "../api/organizations";
import type { OrganizationListParams } from "../api/organizations";
import type { Address, Organization } from "../types/organization";
import { formatDate, formatInteger, organizationTypeLabels } from "../utils/organizationFormat";
import RefreshButton from "./RefreshButton";

type SortField = NonNullable<OrganizationListParams["sortBy"]>;
type SearchMode = "name" | "fullName";

type TableQuery = {
  page: number;
  name: string;
  fullName: string;
  sortBy: SortField;
  ascending: boolean;
};

type TableState =
  | { status: "loading" }
  | { status: "error"; message: string; query: TableQuery }
  | { status: "ready"; organizations: Organization[]; total: number; query: TableQuery };

const pageSize = 10;

interface OrganizationTableProps {
  onViewOrganization: MouseEventHandler<HTMLAnchorElement>;
  onEditOrganization: (organization: Organization) => void;
  dataVersion: number;
}

export default function OrganizationTable({ onViewOrganization, onEditOrganization, dataVersion }: OrganizationTableProps) {
  const [searchMode, setSearchMode] = useState<SearchMode>("name");
  const [searchText, setSearchText] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<TableQuery>({
    page: 0, name: "", fullName: "", sortBy: "id", ascending: true,
  });
  const [state, setState] = useState<TableState>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const filters = { name: query.name, fullName: query.fullName };
        const [organizations, total] = await Promise.all([
          getOrganizations({
            ...filters,
            offset: query.page * pageSize,
            limit: pageSize,
            sortBy: query.sortBy,
            ascending: query.ascending,
          }, controller.signal),
          getOrganizationCount(filters, controller.signal),
        ]);
        if (controller.signal.aborted) return;

        const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1);
        if (query.page > lastPage) {
          setQuery((current) => current === query ? { ...current, page: lastPage } : current);
          return;
        }

        setState({ status: "ready", organizations, total, query });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Не удалось загрузить организации",
          query,
        });
      } finally {
        if (!controller.signal.aborted) setRefreshing(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [query, reloadVersion, dataVersion]);

  function changePage(nextPage: number) {
    setState({ status: "loading" });
    setQuery((current) => ({ ...current, page: nextPage }));
  }

  function reload() {
    if (refreshing) return;
    setRefreshing(true);
    setReloadVersion((version) => version + 1);
  }

  function applySearch(mode: SearchMode = searchMode, text: string = searchText) {
    setState({ status: "loading" });
    setQuery((current) => ({
      ...current,
      page: 0,
      name: mode === "name" ? text : "",
      fullName: mode === "fullName" ? text : "",
    }));
  }

  function changeSearchMode(mode: SearchMode) {
    if (mode === searchMode) return;
    setSearchMode(mode);
    applySearch(mode);
  }

  function clearSearch() {
    setSearchText("");
    applySearch(searchMode, "");
    searchInputRef.current?.focus();
  }

  function changeSort(field: SortField) {
    setState({ status: "loading" });
    setQuery((current) => ({
      ...current,
      page: 0,
      sortBy: field,
      ascending: current.sortBy === field ? !current.ascending : true,
    }));
  }

  const filtersForm = (
    <form className="organization-filters" role="search" aria-label="Поиск организаций" onSubmit={(event) => {
      event.preventDefault();
      applySearch();
    }}>
      <div className="search-mode" role="group" aria-label="Поле поиска" data-mode={searchMode}>
        <button type="button" className="search-mode-button" aria-pressed={searchMode === "name"}
          onClick={() => changeSearchMode("name")}>
          Название
        </button>
        <button type="button" className="search-mode-button" aria-pressed={searchMode === "fullName"}
          onClick={() => changeSearchMode("fullName")}>
          Полное название
        </button>
      </div>
      <div className="search-input-wrap">
        <input
          ref={searchInputRef}
          className="search-input"
          type="search"
          aria-label={searchMode === "name" ? "Поиск по названию" : "Поиск по полному названию"}
          placeholder={searchMode === "name" ? "Название" : "Полное название"}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        <button
          type="button"
          className="search-icon-button"
          aria-label={searchText === "" ? "Выполнить поиск" : "Очистить поиск"}
          title={searchText === "" ? "Выполнить поиск" : "Очистить поиск"}
          onClick={searchText === "" ? () => applySearch() : clearSearch}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {searchText === "" ? (
              <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>
            ) : (
              <path d="m6 6 12 12M18 6 6 18" />
            )}
          </svg>
        </button>
      </div>
      <button type="submit" className="action-button search-submit">
        Найти
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M5 12h14m-5-5 5 5-5 5" />
        </svg>
      </button>
    </form>
  );

  const view: TableState = state.status !== "loading" && state.query !== query ? { status: "loading" } : state;
  const page = query.page;
  const hasFilters = query.name !== "" || query.fullName !== "";
  const refreshAnimationClass = reloadVersion === 0 ? ""
    : reloadVersion % 2 === 0 ? " table-refresh-even" : " table-refresh-odd";

  const toolbar = (
    <div className="table-toolbar">
      <p className="table-summary" aria-live="polite" role={view.status === "loading" ? "status" : undefined}>
        {view.status === "ready" ? (
          <>{hasFilters ? "Найдено организаций" : "Всего организаций"}: <strong>{formatInteger(view.total)}</strong></>
        ) : view.status === "loading" ? "Загрузка организаций…" : ""}
      </p>
      <RefreshButton busy={refreshing || view.status === "loading"} onClick={reload} />
    </div>
  );

  if (view.status === "loading") {
    return (
      <section className="organizations-section" aria-label="Список организаций">
        {filtersForm}
        {toolbar}
      </section>
    );
  }

  if (view.status === "error") {
    return (
      <section className="organizations-section" aria-label="Список организаций">
        {filtersForm}
        {toolbar}
        <div className="table-state table-error" role="alert">
          <p className="table-state-title">Не удалось загрузить организации</p>
          <p>{view.message}</p>
          <button type="button" className="action-button" onClick={reload}>Повторить</button>
        </div>
      </section>
    );
  }

  const pageCount = Math.max(1, Math.ceil(view.total / pageSize));
  const firstRow = view.organizations.length === 0 ? 0 : page * pageSize + 1;
  const lastRow = view.organizations.length === 0 ? 0 : page * pageSize + view.organizations.length;

  return (
    <section className="organizations-section" aria-label="Список организаций">
      {filtersForm}
      {toolbar}

      {view.organizations.length === 0 ? (
        <p className="table-state">{hasFilters ? "По заданным фильтрам ничего не найдено" : "Организаций пока нет"}</p>
      ) : (
        <div className={`table-scroll${refreshAnimationClass}`} role="region" aria-label="Таблица организаций" tabIndex={0}>
          <table className="organization-table">
            <caption className="visually-hidden">Организации, страница {page + 1} из {pageCount}</caption>
            <colgroup>
              <col className="column-id" />
              <col className="column-name" />
              <col className="column-full-name" />
              <col className="column-coordinates" />
              <col className="column-date" />
              <col className="column-address" />
              <col className="column-turnover" />
              <col className="column-employees" />
              <col className="column-rating" />
              <col className="column-type" />
              <col className="column-address" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" aria-sort={query.sortBy === "id" ? (query.ascending ? "ascending" : "descending") : undefined}>
                  <button type="button" className="sort-button" aria-label="Сортировать по ID" onClick={() => changeSort("id")}>
                    ID <span aria-hidden="true">{query.sortBy === "id" ? (query.ascending ? "↑" : "↓") : "↕"}</span>
                  </button>
                </th>
                <th scope="col" aria-sort={query.sortBy === "name" ? (query.ascending ? "ascending" : "descending") : undefined}>
                  <button type="button" className="sort-button" aria-label="Сортировать по названию" onClick={() => changeSort("name")}>
                    Название <span aria-hidden="true">{query.sortBy === "name" ? (query.ascending ? "↑" : "↓") : "↕"}</span>
                  </button>
                </th>
                <th scope="col" aria-sort={query.sortBy === "fullName" ? (query.ascending ? "ascending" : "descending") : undefined}>
                  <button type="button" className="sort-button" aria-label="Сортировать по полному названию" onClick={() => changeSort("fullName")}>
                    Полное название <span aria-hidden="true">{query.sortBy === "fullName" ? (query.ascending ? "↑" : "↓") : "↕"}</span>
                  </button>
                </th>
                <th scope="col">Координаты</th>
                <th scope="col">Дата создания</th>
                <th scope="col">Официальный адрес</th>
                <th scope="col">Годовой оборот</th>
                <th scope="col">Сотрудники</th>
                <th scope="col">Рейтинг</th>
                <th scope="col">Тип</th>
                <th scope="col">Почтовый адрес</th>
              </tr>
            </thead>
            <tbody>
              {view.organizations.map((organization) => (
                <tr key={organization.id}>
                  <td className="numeric-cell">{organization.id}</td>
                  <td className="name-cell">
                    <div className="organization-name-actions">
                    <a href={`/organizations/${organization.id}`} className="organization-open-button"
                      aria-label={`Открыть ${organization.name} (ID ${organization.id})`}
                      title="Открыть карточку организации" onClick={onViewOrganization}>
                      {organization.name}
                    </a>
                    <button type="button" className="organization-open-button organization-edit-button"
                      aria-label={`Редактировать ${organization.name} (ID ${organization.id})`}
                      onClick={() => onEditOrganization(organization)}>Редактировать</button>
                    </div>
                  </td>
                  <td>{organization.fullName}</td>
                  <td>
                    <span className="cell-line">X: {organization.coordinates.x}</span>
                    <span className="cell-line">Y: {organization.coordinates.y}</span>
                    <span className="cell-secondary">#{organization.coordinates.id}</span>
                  </td>
                  <td><time dateTime={organization.creationDate}>{formatDate(organization.creationDate)}</time></td>
                  <td>{formatAddress(organization.officialAddress)}</td>
                  <td className="numeric-cell">{formatInteger(organization.annualTurnover)}</td>
                  <td className="numeric-cell">{formatInteger(organization.employeesCount)}</td>
                  <td className="numeric-cell">{formatInteger(organization.rating)}</td>
                  <td title={organization.type}>{organizationTypeLabels[organization.type]}</td>
                  <td>{formatAddress(organization.postalAddress)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view.total > 0 && (
        <nav className="pagination" aria-label="Страницы организаций">
          <span className="pagination-range">{firstRow}–{lastRow} из {formatInteger(view.total)}</span>
          <div className="pagination-controls">
            <button type="button" className="action-button" disabled={page === 0} onClick={() => changePage(page - 1)}>
              Назад
            </button>
            <span className="pagination-page" aria-live="polite">{page + 1} / {pageCount}</span>
            <button type="button" className="action-button" disabled={page >= pageCount - 1} onClick={() => changePage(page + 1)}>
              Далее
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}

function formatAddress(address: Address | null | undefined): string {
  if (address === undefined || address === null) return "—";
  const text = [address.street, address.zipCode].filter((part) => part !== undefined && part !== null && part !== "").join(", ");
  return text ? `${text} (#${address.id})` : `Адрес #${address.id}`;
}
