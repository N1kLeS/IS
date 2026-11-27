import { useEffect, useState } from "react";
import { deleteAddress, deleteCoordinates, getAddresses, getCoordinates } from "../api/organizations";
import DeleteRecordDialog from "./DeleteRecordDialog";

type Kind = "addresses" | "coordinates";
type RecordOption = { id: number; label: string };

export default function RelatedRecordsTool({ onAddressDeleted }: { onAddressDeleted: () => void }) {
  const [kind, setKind] = useState<Kind>("addresses");
  return (
    <section className="organization-details-page" aria-labelledby="related-title">
      <header className="details-header"><h2 id="related-title">Справочники</h2></header>
      <div className="details-body organization-create-form tools-form">
        <label>Справочник
          <select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
            <option value="addresses">Адреса</option>
            <option value="coordinates">Координаты</option>
          </select>
        </label>
        <RecordPicker key={kind} kind={kind} onAddressDeleted={onAddressDeleted} />
      </div>
    </section>
  );
}

async function loadOptions(kind: Kind, signal: AbortSignal): Promise<RecordOption[]> {
  if (kind === "addresses") {
    return (await getAddresses(signal)).map(({ id, street, zipCode }) => ({
      id, label: `${[street, zipCode].filter(Boolean).join(", ") || "Адрес без улицы и индекса"} · ID ${id}`,
    }));
  }
  return (await getCoordinates(signal)).map(({ id, x, y }) => ({ id, label: `X: ${x}, Y: ${y} · ID ${id}` }));
}

function RecordPicker({ kind, onAddressDeleted }: { kind: Kind; onAddressDeleted: () => void }) {
  const [rows, setRows] = useState<RecordOption[] | null>(null);
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState<RecordOption | null>(null);
  const selected = rows?.find((row) => String(row.id) === id);
  const addresses = kind === "addresses";

  useEffect(() => {
    const controller = new AbortController();
    void loadOptions(kind, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setRows(result); },
      (failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Не удалось загрузить справочник");
      },
    );
    return () => controller.abort();
  }, [kind, retry]);

  return (
    <>
      {error ? <>
        <p className="create-error" role="alert">{error}</p>
        <button type="button" className="action-button details-pill" onClick={() => {
          setError("");
          setRetry((value) => value + 1);
        }}>Повторить загрузку</button>
      </> : rows === null ? <p className="details-message" role="status">Загрузка записей…</p>
        : rows.length === 0 ? <p className="details-message">Справочник пуст.</p> : <>
          <label>{addresses ? "Адрес" : "Пара координат"}
            <select value={id} onChange={(event) => { setId(event.target.value); setNotice(""); }}>
              <option value="" disabled>Выберите запись</option>
              {rows.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
            </select>
          </label>
          <button type="button" className="action-button details-pill organization-danger" disabled={!selected}
            onClick={() => { if (selected) setTarget(selected); }}>
            {addresses ? "Удалить адрес" : "Удалить координаты"}
          </button>
        </>}
      {notice && <p className="create-notice" role="status">{notice}</p>}
      {target && <DeleteRecordDialog title={addresses ? "Удалить адрес?" : "Удалить координаты?"}
        description={`Запись «${target.label}» будет удалена из справочника.`}
        onDelete={() => addresses ? deleteAddress(target.id) : deleteCoordinates(target.id)}
        onClose={() => setTarget(null)} onDeleted={() => {
          setRows((current) => current?.filter((row) => row.id !== target.id) ?? null);
          setId("");
          setTarget(null);
          setNotice(addresses ? "Адрес удалён." : "Координаты удалены.");
          if (addresses) onAddressDeleted();
        }} />}
    </>
  );
}
