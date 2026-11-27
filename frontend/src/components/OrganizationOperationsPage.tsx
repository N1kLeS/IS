import { useEffect, useState } from "react";
import type { FormEvent, MouseEventHandler } from "react";
import { getAddresses, getOrganizationWithMinPostalAddress, getPostalAddressCount } from "../api/organizations";
import type { Address, Organization } from "../types/organization";
import { formatInteger } from "../utils/organizationFormat";
import DismissEmployeesTool from "./DismissEmployeesTool";
import MergeOrganizationsTool from "./MergeOrganizationsTool";
import RelatedRecordsTool from "./RelatedRecordsTool";

type Result<T> = { status: "idle" | "loading" } | { status: "ready"; value: T } | { status: "error"; message: string };
type Operation = "min" | "equal" | "less" | "dismiss" | "merge" | "references";

const operations: Record<Operation, string> = {
  min: "Минимальный адрес",
  equal: "Такой же адрес",
  less: "Меньший адрес",
  dismiss: "Уволить всех сотрудников",
  merge: "Объединить организации",
  references: "Справочники",
};

function addressLabel(address: Address) {
  return `${[address.street, address.zipCode].filter(Boolean).join(", ") || "Адрес без улицы и индекса"} · ID ${address.id}`;
}

function message(error: unknown) {
  return error instanceof Error ? error.message : "Не удалось выполнить запрос";
}

export default function OrganizationOperationsPage({ onNavigate, onDismissed, onMerged }: {
  onNavigate: MouseEventHandler<HTMLAnchorElement>;
  onDismissed: (organization: Organization) => void;
  onMerged: (organization: Organization) => void;
}) {
  const [minimum, setMinimum] = useState<Result<Organization | null>>({ status: "idle" });
  const [operation, setOperation] = useState<Operation>("min");
  const [comparison, setComparison] = useState<Result<number>>({ status: "idle" });
  const [addresses, setAddresses] = useState<Result<Address[]>>({ status: "loading" });
  const [addressId, setAddressId] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getAddresses(controller.signal).then(
      (value) => { if (!controller.signal.aborted) setAddresses({ status: "ready", value }); },
      (error: unknown) => { if (!controller.signal.aborted) setAddresses({ status: "error", message: message(error) }); },
    );
    return () => controller.abort();
  }, [retry]);

  async function findMinimum() {
    setMinimum({ status: "loading" });
    try {
      setMinimum({ status: "ready", value: await getOrganizationWithMinPostalAddress() });
    } catch (error) {
      setMinimum({ status: "error", message: message(error) });
    }
  }

  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!addressId || (operation !== "equal" && operation !== "less") || comparison.status === "loading") return;
    setComparison({ status: "loading" });
    try {
      const id = Number(addressId);
      const value = await getPostalAddressCount(id, operation);
      setComparison({ status: "ready", value });
    } catch (error) {
      setComparison({ status: "error", message: message(error) });
    }
  }

  return (
    <>
      <a className="organization-back" href="/" onClick={onNavigate}>← К списку организаций</a>
      <h1>Инструменты</h1>
      <div className="tools-switcher" role="group" aria-label="Выбор операции">
        {(Object.keys(operations) as Operation[]).map((mode) => (
          <button key={mode} type="button" className="action-button details-pill"
            aria-pressed={operation === mode}
            disabled={operation !== mode && (minimum.status === "loading" || comparison.status === "loading")}
            onClick={() => {
              if (operation === mode) return;
              setOperation(mode);
              setComparison({ status: "idle" });
            }}>{operations[mode]}</button>
        ))}
      </div>
      {operation === "references" ? (
        <RelatedRecordsTool onAddressDeleted={() => {
          setAddresses({ status: "loading" });
          setAddressId("");
          setRetry((value) => value + 1);
        }} />
      ) : operation === "merge" ? (
        <MergeOrganizationsTool onMerged={onMerged} />
      ) : operation === "dismiss" ? (
        <DismissEmployeesTool onDismissed={onDismissed} />
      ) : operation === "min" ? (
        <section className="organization-details-page" aria-labelledby="minimum-address-title">
          <header className="details-header"><h2 id="minimum-address-title">Минимальный почтовый адрес</h2></header>
          <div className="details-body">
            <button type="button" className="action-button details-pill create-primary"
              disabled={minimum.status === "loading"} onClick={() => void findMinimum()}>
              {minimum.status === "loading" ? "Ищем…" : "Найти"}
            </button>
            {minimum.status === "error" && <p className="create-error" role="alert">{minimum.message}</p>}
            {minimum.status === "ready" && <div className="create-notice" role="status">
              {minimum.value ? <>
                <p><a className="organization-open-button" href={`/organizations/${minimum.value.id}`}
                  onClick={onNavigate}>{minimum.value.name}</a></p>
                {minimum.value.postalAddress && <p>{addressLabel(minimum.value.postalAddress)}</p>}
              </> : <p>Нет организаций с почтовым адресом.</p>}
            </div>}
          </div>
        </section>
      ) : (
        <section className="organization-details-page" aria-labelledby="compare-address-title">
          <header className="details-header"><h2 id="compare-address-title">
            {operation === "equal" ? "Организации с таким же адресом" : "Организации с меньшим адресом"}
          </h2></header>
          <div className="details-body">
            {addresses.status === "loading" && <p className="details-message" role="status">Загрузка адресов…</p>}
            {addresses.status === "error" && <>
              <p className="create-error" role="alert">{addresses.message}</p>
              <button type="button" className="action-button details-pill" onClick={() => {
                setAddresses({ status: "loading" });
                setRetry((value) => value + 1);
              }}>Повторить загрузку</button>
            </>}
            {addresses.status === "ready" && (addresses.value.length ? (
              <form className="organization-create-form tools-form" onSubmit={(event) => void compare(event)}>
                <label>Адрес для сравнения
                  <select required value={addressId} disabled={comparison.status === "loading"} onChange={(event) => {
                    setAddressId(event.target.value);
                    setComparison({ status: "idle" });
                  }}>
                    <option value="" disabled>Выберите адрес</option>
                    {addresses.value.map((address) => <option key={address.id} value={address.id}>{addressLabel(address)}</option>)}
                  </select>
                </label>
                <button type="submit" className="action-button details-pill create-primary"
                  disabled={!addressId || comparison.status === "loading"}>
                  {comparison.status === "loading" ? "Считаем…" : "Посчитать"}
                </button>
              </form>
            ) : <p className="details-message">Нет адресов для сравнения.</p>)}
            {comparison.status === "error" && <p className="create-error" role="alert">{comparison.message}</p>}
            {comparison.status === "ready" && <p role="status" className="create-notice">
              Найдено организаций: <strong>{formatInteger(comparison.value)}</strong>
            </p>}
          </div>
        </section>
      )}
    </>
  );
}
