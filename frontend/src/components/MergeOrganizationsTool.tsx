import { useEffect, useState } from "react";
import { getAllOrganizations } from "../api/organizations";
import type { Organization } from "../types/organization";
import OrganizationFormDialog from "./OrganizationFormDialog";

export default function MergeOrganizationsTool({ onMerged }: { onMerged: (organization: Organization) => void }) {
  const [rows, setRows] = useState<Organization[] | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [sources, setSources] = useState<readonly [Organization, Organization] | null>(null);
  const first = rows?.find((row) => String(row.id) === firstId);
  const second = rows?.find((row) => String(row.id) === secondId);

  useEffect(() => {
    const controller = new AbortController();
    void getAllOrganizations(controller.signal).then(
      (value) => { if (!controller.signal.aborted) setRows(value); },
      (failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Не удалось загрузить организации");
      },
    );
    return () => controller.abort();
  }, [retry]);

  return (
    <section className="organization-details-page" aria-labelledby="merge-title">
      <header className="details-header"><h2 id="merge-title">Объединить организации</h2></header>
      <div className="details-body">
        {error ? <>
          <p role="alert" className="create-error">{error}</p>
          <button type="button" className="action-button details-pill" onClick={() => {
            setError("");
            setRetry((value) => value + 1);
          }}>Повторить загрузку</button>
        </> : rows === null ? <p role="status">Загрузка организаций…</p>
          : rows.length < 2 ? <p>Для объединения нужны как минимум две организации.</p> : (
            <div className="organization-create-form tools-form">
              <label>Первая организация
                <select value={firstId} onChange={(event) => setFirstId(event.target.value)}>
                  <option value="" disabled>Выберите организацию</option>
                  {rows.map((row) => <option key={row.id} value={row.id} disabled={String(row.id) === secondId}>
                    {row.name} · ID {row.id}
                  </option>)}
                </select>
              </label>
              <label>Вторая организация
                <select value={secondId} onChange={(event) => setSecondId(event.target.value)}>
                  <option value="" disabled>Выберите организацию</option>
                  {rows.map((row) => <option key={row.id} value={row.id} disabled={String(row.id) === firstId}>
                    {row.name} · ID {row.id}
                  </option>)}
                </select>
              </label>
              <button type="button" className="action-button details-pill create-primary"
                disabled={!first || !second || first.id === second.id} onClick={() => {
                  if (first && second && first.id !== second.id) setSources([first, second]);
                }}>Заполнить данные новой организации</button>
            </div>
          )}
      </div>
      {sources && <OrganizationFormDialog mergeSources={sources} onClose={() => setSources(null)} onSaved={(organization) => {
        setSources(null);
        onMerged(organization);
      }} />}
    </section>
  );
}
