import { useEffect, useState } from "react";
import type { MouseEventHandler } from "react";
import { ApiError, getOrganizationById } from "../api/organizations";
import type { Address, Organization } from "../types/organization";
import { formatDate, formatInteger, organizationTypeLabels } from "../utils/organizationFormat";
import DeleteRecordDialog from "./DeleteRecordDialog";
import { deleteOrganization } from "../api/organizations";

interface OrganizationDetailsPageProps {
  organizationId: number;
  dataVersion: number;
  onBack: MouseEventHandler<HTMLAnchorElement>;
  onEdit: (organization: Organization) => void;
  onDeleted: () => void;
}

type DetailsState =
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean }
  | { status: "ready"; organization: Organization };

export default function OrganizationDetailsPage({ organizationId, dataVersion, onBack, onEdit, onDeleted }: OrganizationDetailsPageProps) {
  const [state, setState] = useState<DetailsState>({ status: "loading" });
  const [reloadVersion, setReloadVersion] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Organization | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const organization = await getOrganizationById(organizationId, controller.signal);
        if (!controller.signal.aborted) setState({ status: "ready", organization });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Не удалось загрузить организацию",
          notFound: error instanceof ApiError && error.status === 404,
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [organizationId, reloadVersion, dataVersion]);

  function retry() {
    setState({ status: "loading" });
    setReloadVersion((version) => version + 1);
  }

  return (
    <>
      <a className="organization-back" href="/" onClick={onBack}>← К списку организаций</a>
      <article className="organization-details-page" aria-labelledby="organization-details-title">
        <header className="details-header create-actions">
          <h1 id="organization-details-title">
            {state.status === "ready" ? state.organization.name
              : state.status === "loading" ? "Загрузка карточки…" : "Карточка недоступна"}
          </h1>
          {state.status === "ready" && (
            <div className="organization-card-actions">
            <button type="button" className="action-button details-pill create-primary"
              onClick={() => onEdit(state.organization)}>Редактировать</button>
            <button type="button" className="action-button details-pill organization-danger"
              onClick={() => setDeleteTarget(state.organization)}>Удалить</button>
            </div>
          )}
        </header>

        <div className="details-body">
          {state.status === "loading" ? (
            <p className="details-message" role="status">Загрузка организации…</p>
          ) : state.status === "error" ? (
            <div role="alert" className="details-error">
              <p className="details-error-title">{state.notFound ? "Организация не найдена" : "Не удалось загрузить карточку"}</p>
              <p>{state.message}</p>
              <button type="button" className="action-button details-pill" onClick={retry}>Повторить</button>
            </div>
          ) : (
            <>
              <section className="details-section" aria-labelledby="details-main-title">
                <h2 id="details-main-title">Основные сведения</h2>
                <dl className="details-grid">
                  <div><dt>ID</dt><dd>{state.organization.id}</dd></div>
                  <div><dt>Дата создания</dt><dd><time dateTime={state.organization.creationDate}>{formatDate(state.organization.creationDate)}</time></dd></div>
                  <div className="details-wide"><dt>Полное название</dt><dd>{displayText(state.organization.fullName)}</dd></div>
                  <div><dt>Годовой оборот</dt><dd>{formatInteger(state.organization.annualTurnover)}</dd></div>
                  <div><dt>Сотрудники</dt><dd>{formatInteger(state.organization.employeesCount)}</dd></div>
                  <div><dt>Рейтинг</dt><dd>{formatInteger(state.organization.rating)}</dd></div>
                  <div><dt>Тип</dt><dd>{organizationTypeLabels[state.organization.type]}</dd></div>
                </dl>
              </section>

              <section className="details-section" aria-labelledby="details-coordinates-title">
                <h2 id="details-coordinates-title">Координаты</h2>
                <dl className="details-grid details-pair">
                  <div className="details-wide"><dt>ID координат</dt><dd>{state.organization.coordinates.id}</dd></div>
                  <div><dt>X</dt><dd>{state.organization.coordinates.x}</dd></div>
                  <div><dt>Y</dt><dd>{state.organization.coordinates.y}</dd></div>
                </dl>
              </section>

              <section className="details-section" aria-labelledby="details-official-address-title">
                <h2 id="details-official-address-title">Официальный адрес</h2>
                {renderAddress(state.organization.officialAddress)}
              </section>

              <section className="details-section" aria-labelledby="details-postal-address-title">
                <h2 id="details-postal-address-title">Почтовый адрес</h2>
                {renderAddress(state.organization.postalAddress)}
              </section>
            </>
          )}
        </div>

      </article>
      {deleteTarget !== null && <DeleteRecordDialog title="Удалить организацию?"
        description={`«${deleteTarget.name}» (ID ${deleteTarget.id}) будет удалена.`}
        onDelete={() => deleteOrganization(deleteTarget.id)}
        onClose={() => setDeleteTarget(null)} onDeleted={onDeleted} />}
    </>
  );
}

function displayText(value: string | null | undefined): string {
  if (value === null || value === undefined) return "Не указано";
  return value === "" ? "Пустая строка" : value;
}

function renderAddress(address: Address | null | undefined) {
  if (address === null || address === undefined) return <p className="details-message">Не указан</p>;
  return (
    <dl className="details-grid details-pair details-address-pair">
      <div className="details-wide"><dt>ID адреса</dt><dd>{address.id}</dd></div>
      <div><dt>Улица</dt><dd>{displayText(address.street)}</dd></div>
      <div><dt>Почтовый индекс</dt><dd>{displayText(address.zipCode)}</dd></div>
    </dl>
  );
}
