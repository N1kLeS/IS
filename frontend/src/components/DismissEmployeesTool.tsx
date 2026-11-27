import { useEffect, useRef, useState } from "react";
import { dismissAllEmployees, getAllOrganizations } from "../api/organizations";
import type { Organization } from "../types/organization";
import { formatInteger } from "../utils/organizationFormat";

export default function DismissEmployeesTool({ onDismissed }: {
  onDismissed: (organization: Organization) => void;
}) {
  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [id, setId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const selected = organizations?.find((organization) => String(organization.id) === id);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await getAllOrganizations(controller.signal);
        if (!controller.signal.aborted) setOrganizations(rows);
      } catch (failure) {
        if (!controller.signal.aborted) {
          setLoadError(failure instanceof Error ? failure.message : "Не удалось загрузить организации");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);

  async function confirm() {
    if (!selected || pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const updated = await dismissAllEmployees(selected.id);
      dialog.current?.close();
      onDismissed(updated);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось уволить сотрудников");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="organization-details-page" aria-labelledby="dismiss-title">
      <header className="details-header"><h2 id="dismiss-title">Уволить всех сотрудников</h2></header>
      <div className="details-body">
        {loadError ? <>
          <p className="create-error" role="alert">{loadError}</p>
          <button type="button" className="action-button details-pill" onClick={() => {
            setLoadError("");
            setRetry((value) => value + 1);
          }}>Повторить загрузку</button>
        </> : organizations === null ? <p role="status">Загрузка организаций…</p>
          : organizations.length === 0 ? <p>Нет организаций.</p> : (
            <div className="organization-create-form tools-form">
              <label>Организация
                <select value={id} onChange={(event) => setId(event.target.value)}>
                  <option value="" disabled>Выберите организацию</option>
                  {organizations.map((organization) => <option key={organization.id} value={organization.id}>
                    {organization.name} · ID {organization.id}
                  </option>)}
                </select>
              </label>
              {selected && <p className="details-message">
                {selected.employeesCount == null ? "Количество сотрудников не указано."
                  : `Сотрудников: ${formatInteger(selected.employeesCount)}`}
              </p>}
              <button type="button" className="action-button details-pill organization-danger"
                disabled={!selected || selected.employeesCount == null} onClick={() => {
                  setError("");
                  dialog.current?.showModal();
                }}>Уволить всех</button>
            </div>
          )}
      </div>
      <dialog ref={dialog} className="organization-dialog organization-delete-dialog"
        aria-labelledby="dismiss-confirm-title" aria-describedby="dismiss-confirm-description"
        onCancel={(event) => { if (pending.current) event.preventDefault(); }}>
        <div className="details-content">
          <header className="details-header"><h2 id="dismiss-confirm-title">Уволить всех сотрудников?</h2></header>
          <div className="details-body">
            <p id="dismiss-confirm-description" className="details-message">
              «{selected?.name}»: количество сотрудников будет очищено. Организация останется в реестре.
            </p>
            {error && <p className="create-error" role="alert">{error}</p>}
          </div>
          <footer className="details-footer create-actions">
            <button type="button" className="action-button details-pill" autoFocus disabled={saving}
              onClick={() => dialog.current?.close()}>Отмена</button>
            <button type="button" className="action-button details-pill organization-danger" disabled={saving}
              onClick={() => void confirm()}>{saving ? "Выполняем…" : "Подтвердить увольнение"}</button>
          </footer>
        </div>
      </dialog>
    </section>
  );
}
