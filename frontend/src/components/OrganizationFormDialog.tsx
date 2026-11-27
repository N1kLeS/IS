import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createOrganization, getAddresses, getCoordinates, mergeOrganizations, updateOrganization } from "../api/organizations";
import type { OrganizationWriteInput } from "../api/organizations";
import type { Organization, OrganizationType } from "../types/organization";
import { organizationTypeLabels } from "../utils/organizationFormat";

interface Props {
  organization?: Organization;
  mergeSources?: readonly [Organization, Organization];
  onClose: () => void;
  onSaved: (organization: Organization) => void;
}

export default function OrganizationFormDialog({ organization, mergeSources, onClose, onSaved }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const addresses = useOptions(getAddressOptions);
  const coordinates = useOptions(getCoordinateOptions);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function close() {
    if (submitting.current) return;
    dialogRef.current?.close();
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = new FormData(event.currentTarget);
    setError("");

    let saved: Organization;
    try {
      validateFields(event.currentTarget);
      const name = read(fields, "name");
      if (!name.trim()) throw new Error("Введите название организации");
      const input: OrganizationWriteInput = {
        name,
        fullName: read(fields, "fullName"),
        annualTurnover: Number(read(fields, "annualTurnover")),
        type: read(fields, "type") as OrganizationType,
        employeesCount: readLong(fields, "employeesCount", "Количество сотрудников"),
        rating: readLong(fields, "rating", "Рейтинг"),
      };
      if (read(fields, "coordinatesMode") === "existing") {
        input.coordinatesId = Number(read(fields, "coordinatesId"));
      } else {
        const x = Number(read(fields, "x"));
        const y = Number(read(fields, "y"));
        if (![x, y].every((value) => Number.isFinite(Math.fround(value)))) {
          throw new Error("Слишком большое значение координаты");
        }
        input.coordinates = { x, y };
      }
      for (const key of ["officialAddress", "postalAddress"] as const) {
        const mode = read(fields, key + "Mode");
        if (mode === "existing") input[`${key}Id`] = Number(read(fields, key + "Id"));
        if (mode === "new") {
          input[key] = {
            street: read(fields, key + "Street") || null,
            zipCode: read(fields, key + "ZipCode") || null,
          };
        }
      }

      if (mergeSources && !input.officialAddress && !input.officialAddressId && !input.postalAddress && !input.postalAddressId) {
        throw new Error("Укажите хотя бы один адрес новой организации");
      }
      submitting.current = true;
      setSaving(true);
      saved = mergeSources ? await mergeOrganizations(input, mergeSources[0].id, mergeSources[1].id)
        : organization ? await updateOrganization(organization.id, input) : await createOrganization(input);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось сохранить организацию");
      return;
    } finally {
      submitting.current = false;
      setSaving(false);
    }
    dialogRef.current?.close();
    onSaved(saved);
  }

  return (
    <dialog ref={dialogRef} className="organization-dialog" aria-labelledby="organization-form-title"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <form className="details-content organization-create-form" noValidate onSubmit={(event) => void submit(event)}>
        <header className="details-header">
          <h2 id="organization-form-title">{mergeSources ? "Новая организация после объединения"
            : organization ? `Редактирование #${organization.id}` : "Новая организация"}</h2>
        </header>
        <div className="details-body">
          {mergeSources && <p className="details-message">
            Сотрудники «{mergeSources[0].name}» (ID {mergeSources[0].id}) и «{mergeSources[1].name}» (ID {mergeSources[1].id})
            перейдут в новую организацию. Исходные организации останутся в реестре без сотрудников.
          </p>}
          <fieldset className="create-fields" disabled={saving}>
            <legend>Основные сведения</legend>
            <div className="details-grid">
              <label className="details-wide">Название <input name="name" defaultValue={organization?.name} required autoFocus /></label>
              <label className="details-wide">Полное название <input name="fullName" defaultValue={organization?.fullName} maxLength={1154} /></label>
              <label>Тип <select name="type" required defaultValue={organization?.type ?? ""}>
                <option value="" disabled>Выберите тип</option>
                {Object.entries(organizationTypeLabels).map(([value, label]) =>
                  <option key={value} value={value}>{label}</option>)}
              </select></label>
              <label>Годовой оборот <PositiveIntegerInput name="annualTurnover" value={organization?.annualTurnover} /></label>
              {!mergeSources && <label>Количество сотрудников <input name="employeesCount" inputMode="numeric" defaultValue={organization?.employeesCount ?? ""} /></label>}
              <label>Рейтинг <input name="rating" inputMode="numeric" defaultValue={organization?.rating ?? ""} /></label>
            </div>
            <RelatedFields field="coordinates" title="Координаты" existingId={organization?.coordinates.id} options={coordinates} />
            <RelatedFields field="officialAddress" title="Официальный адрес" existingId={organization?.officialAddress?.id} options={addresses} />
            <RelatedFields field="postalAddress" title="Почтовый адрес" existingId={organization?.postalAddress?.id} options={addresses} />
          </fieldset>
        </div>
        {error && <p className="create-error organization-form-error" role="alert">{error}</p>}
        <footer className="details-footer create-actions">
          <button type="button" className="action-button details-pill" disabled={saving} onClick={close}>Отмена</button>
          <button type="submit" className="action-button details-pill create-primary" disabled={saving}>
            {saving ? "Сохраняем…" : mergeSources ? "Подтвердить объединение" : organization ? "Сохранить" : "Создать"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

type RelatedOption = { id: number; label: string };

async function getAddressOptions(signal: AbortSignal): Promise<RelatedOption[]> {
  return (await getAddresses(signal)).map(({ id, street, zipCode }) => ({
    id, label: `${[street, zipCode].filter(Boolean).join(", ") || "Адрес без улицы и индекса"} · ID ${id}`,
  }));
}

async function getCoordinateOptions(signal: AbortSignal): Promise<RelatedOption[]> {
  return (await getCoordinates(signal)).map(({ id, x, y }) => ({ id, label: `X: ${x}, Y: ${y} · ID ${id}` }));
}

function useOptions(load: (signal: AbortSignal) => Promise<RelatedOption[]>) {
  const [rows, setRows] = useState<RelatedOption[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(
      (result) => { if (!controller.signal.aborted) setRows(result); },
      (failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Не удалось загрузить список");
      },
    );
    return () => controller.abort();
  }, [load, version]);
  return { rows, error, retry: () => {
    setError("");
    setVersion((value) => value + 1);
  } };
}

function RelatedFields({ field, title, existingId, options }: {
  field: "coordinates" | "officialAddress" | "postalAddress";
  title: string;
  existingId?: number;
  options: ReturnType<typeof useOptions>;
}) {
  const coordinates = field === "coordinates";
  const [mode, setMode] = useState(existingId !== undefined ? "existing" : coordinates ? "new" : "none");
  const [selectedId, setSelectedId] = useState(existingId?.toString() ?? "");
  const selected = options.rows?.some((option) => String(option.id) === selectedId) ? selectedId : "";
  const emptyLabel = options.error ? "Список недоступен" : options.rows === null ? "Загружаем список…"
    : options.rows.length === 0 ? "Нет существующих записей" : coordinates ? "Выберите координаты" : "Выберите адрес";
  return (
    <fieldset className="create-related">
      <legend>{title}</legend>
      <div className="details-grid">
        <label>Способ заполнения
          <select name={field + "Mode"} value={mode} onChange={(event) => setMode(event.target.value)}>
            {!coordinates && <option value="none">Не указывать</option>}
            <option value="new">Создать новые данные</option>
            <option value="existing">Выбрать из списка</option>
          </select>
        </label>
        {mode === "existing" && <div>
          <label>{coordinates ? "Существующие координаты" : "Существующий адрес"}
            <select name={field + "Id"} value={selected} required onChange={(event) => setSelectedId(event.target.value)}>
              <option value="" disabled>{emptyLabel}</option>
              {options.rows?.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
          {options.error && <>
            <p className="create-error" role="alert">{options.error}</p>
            <button type="button" className="action-button details-pill" onClick={options.retry}>Повторить загрузку</button>
          </>}
        </div>}
        {mode === "new" && (coordinates ? <>
          <label>X <input name="x" type="number" step="any" max={978} required /></label>
          <label>Y <input name="y" type="number" step="any" max={726} required /></label>
        </> : <>
          <label>Улица <input name={field + "Street"} /></label>
          <label>Почтовый индекс <input name={field + "ZipCode"} /></label>
        </>)}
      </div>
    </fieldset>
  );
}

function PositiveIntegerInput({ name, value }: { name: string; value?: number }) {
  return <input name={name} defaultValue={value} type="number" min={1} max={2147483647} step={1} required />;
}

function read(fields: FormData, name: string): string {
  return String(fields.get(name) ?? "");
}

const fieldLabels: Record<string, string> = {
  name: "Название",
  fullName: "Полное название",
  type: "Тип организации",
  annualTurnover: "Годовой оборот",
  coordinatesId: "Координаты",
  officialAddressId: "Официальный адрес",
  postalAddressId: "Почтовый адрес",
  x: "Координата X",
  y: "Координата Y",
};

function validateFields(form: HTMLFormElement) {
  for (const field of Array.from(form.elements)) {
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)
        || !field.willValidate || field.validity.valid) continue;
    const validity = field.validity;
    const label = fieldLabels[field.name] ?? "Поле";
    const reason = validity.badInput ? "введите число"
      : validity.valueMissing ? (field instanceof HTMLSelectElement ? "выберите значение" : "заполните поле")
      : validity.rangeUnderflow && field instanceof HTMLInputElement && field.valueAsNumber <= 0
        ? "значение должно быть положительным"
      : validity.rangeOverflow ? "значение слишком большое"
      : validity.stepMismatch ? "введите целое число"
      : validity.tooLong ? "текст слишком длинный"
      : "проверьте значение";
    field.focus();
    throw new Error(`${label}: ${reason}`);
  }
}

function readLong(fields: FormData, name: string, label: string): bigint | undefined {
  const value = read(fields, name).trim();
  if (!value) return undefined;
  if (!/^-?[0-9]+$/.test(value)) throw new Error(`${label}: введите целое число`);
  if (value.startsWith("-") || /^0+$/.test(value)) throw new Error(`${label}: значение должно быть положительным`);
  if (value.length > 19 || BigInt(value) > 9223372036854775807n) {
    throw new Error(`${label}: значение слишком большое`);
  }
  return BigInt(value);
}
