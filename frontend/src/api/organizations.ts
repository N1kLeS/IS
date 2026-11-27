import type { Address, Coordinates, Organization, OrganizationType } from "../types/organization";

export interface OrganizationWriteInput {
  name: string;
  fullName: string;
  type: OrganizationType;
  annualTurnover: number;
  employeesCount?: bigint;
  rating?: bigint;
  coordinates?: Omit<Coordinates, "id">;
  coordinatesId?: number;
  officialAddress?: Omit<Address, "id">;
  officialAddressId?: number;
  postalAddress?: Omit<Address, "id">;
  postalAddressId?: number;
}

export function createOrganization(input: OrganizationWriteInput): Promise<Organization> {
  return saveOrganization(input);
}

export function updateOrganization(id: number, input: OrganizationWriteInput): Promise<Organization> {
  return saveOrganization(input, id);
}

export function mergeOrganizations(input: OrganizationWriteInput, firstId: number, secondId: number): Promise<Organization> {
  return saveOrganization({ ...input, employeesCount: undefined }, undefined, [firstId, secondId]);
}

async function saveOrganization(input: OrganizationWriteInput, id?: number, sources?: readonly [number, number]): Promise<Organization> {
  if (id !== undefined && !isPositiveInteger(id)) {
    throw new Error("Идентификатор организации должен быть положительным целым числом");
  }
  const { employeesCount, rating, ...fields } = input;
  if (sources && (sources[0] === sources[1] || sources.some((source) => !isPositiveInteger(source) || source > 2147483647))) {
    throw new Error("Выберите две разные организации");
  }
  let body = JSON.stringify(sources
    ? { ...fields, firstOrganizationId: sources[0], secondOrganizationId: sources[1] }
    : fields).slice(0, -1);
  for (const [key, value] of [["employeesCount", employeesCount], ["rating", rating]] as const) {
    if (value === undefined) continue;
    const label = key === "employeesCount" ? "Количество сотрудников" : "Рейтинг";
    if (typeof value !== "bigint") throw new Error(`${label}: введите целое число`);
    if (value <= 0n) throw new Error(`${label}: значение должно быть положительным`);
    if (value > 9223372036854775807n) throw new Error(`${label}: значение слишком большое`);
    body += `,"${key}":${value}`;
  }
  const path = sources ? "/api/organizations/merge" : id === undefined ? "/api/organizations" : `/api/organizations/${id}`;
  const data = await requestJson(path, new URLSearchParams(), undefined, body + "}", id === undefined ? "POST" : "PUT");
  if (!isOrganization(data) || (id !== undefined && data.id !== id)) {
    throw new Error("Сервер вернул некорректные данные организации");
  }
  return data;
}

export interface OrganizationFilters {
  name?: string;
  fullName?: string;
}

export interface OrganizationListParams extends OrganizationFilters {
  offset?: number;
  limit?: number;
  sortBy?: "id" | "name" | "fullName";
  ascending?: boolean;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function dismissAllEmployees(id: number): Promise<Organization> {
  if (!isPositiveInteger(id) || id > 2147483647) throw new Error("Некорректный ID организации");
  const data = await requestJson(`/api/organizations/${id}/dismiss-all-employees`,
    new URLSearchParams(), undefined, undefined, "POST");
  if (!isOrganization(data) || data.id !== id) throw new Error("Сервер вернул некорректные данные организации");
  return data;
}

export function deleteOrganization(id: number): Promise<void> {
  return deleteRecord("organizations", id);
}

export function deleteAddress(id: number): Promise<void> {
  return deleteRecord("addresses", id);
}

export function deleteCoordinates(id: number): Promise<void> {
  return deleteRecord("coordinates", id);
}

async function deleteRecord(resource: "organizations" | "addresses" | "coordinates", id: number): Promise<void> {
  if (!isPositiveInteger(id) || id > 2147483647) {
    throw new Error("Идентификатор должен быть положительным целым числом допустимого размера");
  }
  const result = await requestJson(`/api/${resource}/${id}`, new URLSearchParams(), undefined, undefined, "DELETE");
  if (result !== undefined) throw new Error("Сервер вернул неожиданный ответ на удаление");
}

export async function getOrganizationById(id: number, signal?: AbortSignal): Promise<Organization> {
  if (!isPositiveInteger(id)) {
    throw new Error("Идентификатор организации должен быть положительным целым числом");
  }

  const data = await requestJson(`/api/organizations/${id}`, new URLSearchParams(), signal);
  if (!isOrganization(data) || data.id !== id) {
    throw new Error("Сервер вернул некорректные данные организации");
  }

  return data;
}

export async function getOrganizations(
  options: OrganizationListParams = {},
  signal?: AbortSignal,
): Promise<Organization[]> {
  const params = createFilterParams(options);

  if (options.offset !== undefined) params.set("offset", String(options.offset));
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.sortBy !== undefined) params.set("sortBy", options.sortBy);
  if (options.ascending !== undefined) params.set("ascending", String(options.ascending));

  const data = await requestJson("/api/organizations", params, signal);
  if (!Array.isArray(data) || !data.every(isOrganization)) {
    throw new Error("Сервер вернул некорректный список организаций");
  }

  return data;
}

export async function getAllOrganizations(signal?: AbortSignal): Promise<Organization[]> {
  const rows: Organization[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const page = await getOrganizations({ offset, limit, sortBy: "id" }, signal);
    rows.push(...page);
    if (page.length < limit) return rows;
  }
}

export async function getOrganizationWithMinPostalAddress(signal?: AbortSignal): Promise<Organization | null> {
  const data = await requestJson("/api/organizations/min-postal-address", new URLSearchParams(), signal);
  if (data === undefined) return null;
  if (!isOrganization(data)) throw new Error("Сервер вернул некорректные данные организации");
  return data;
}

export async function getCoordinates(signal?: AbortSignal): Promise<Coordinates[]> {
  const rows: Coordinates[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const data = await requestJson("/api/coordinates", new URLSearchParams({
      offset: String(offset), limit: String(limit),
    }), signal);
    if (!Array.isArray(data) || !data.every((row) => isObject(row)
        && isPositiveInteger(row.id)
        && typeof row.x === "number" && Number.isFinite(row.x)
        && typeof row.y === "number" && Number.isFinite(row.y))) {
      throw new Error("Сервер вернул некорректный список координат");
    }
    rows.push(...data);
    if (data.length < limit) return rows;
  }
}

export async function getAddresses(signal?: AbortSignal): Promise<Address[]> {
  const addresses: Address[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const data = await requestJson("/api/addresses", new URLSearchParams({
      offset: String(offset), limit: String(limit),
    }), signal);
    if (!Array.isArray(data) || !data.every((address) => isObject(address) && isOptionalAddress(address))) {
      throw new Error("Сервер вернул некорректный список адресов");
    }
    addresses.push(...data);
    if (data.length < limit) return addresses;
  }
}

export async function getPostalAddressCount(
  id: number, comparison: "equal" | "less", signal?: AbortSignal,
): Promise<number> {
  if (!isPositiveInteger(id) || id > 2147483647) throw new Error("Введите корректный ID почтового адреса");
  const endpoint = comparison === "equal" ? "count-by-postal-address" : "count-with-postal-address-less-than";
  const data = await requestJson(`/api/organizations/${endpoint}`,
    new URLSearchParams({ postalAddressId: String(id) }), signal);
  return readCount(data);
}

export async function getOrganizationCount(
  filters: OrganizationFilters = {},
  signal?: AbortSignal,
): Promise<number> {
  const data = await requestJson("/api/organizations/count", createFilterParams(filters), signal);
  return readCount(data);
}

function readCount(data: unknown): number {
  if (!isObject(data) || typeof data.count !== "number" || !Number.isSafeInteger(data.count) || data.count < 0) {
    throw new Error("Сервер вернул некорректное количество организаций");
  }

  return data.count;
}

function createFilterParams(filters: OrganizationFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.name !== undefined) params.set("name", filters.name);
  if (filters.fullName !== undefined) params.set("fullName", filters.fullName);
  return params;
}

async function requestJson(
  path: string, params: URLSearchParams, signal?: AbortSignal, jsonBody?: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
): Promise<unknown> {
  const query = params.toString();
  const url = query ? `${path}?${query}` : path;
  let response: Response;
  let body: string;

  try {
    response = await fetch(url, {
      method,
      headers: jsonBody === undefined ? { Accept: "application/json" }
        : { Accept: "application/json", "Content-Type": "application/json" },
      body: jsonBody,
      cache: "no-store",
      signal,
    });
    body = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Не удалось связаться с сервером. Проверьте подключение и запуск backend", { cause: error });
  }

  if (!response.ok) {
    throw new ApiError(getErrorMessage(body, response.status), response.status);
  }

  if (response.status === 204) return;

  try {
    return JSON.parse(body, (key: string, value: unknown, context?: { source?: string }) => {
      if ((key === "employeesCount" || key === "rating")
          && typeof value === "number" && !Number.isSafeInteger(value)) {
        if (context?.source === undefined) {
          throw new Error("Браузер не поддерживает точное чтение больших чисел. Обновите браузер");
        }
        return context.source;
      }
      return value;
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Сервер вернул некорректный JSON", { cause: error });
    }
    throw error;
  }
}

function getErrorMessage(body: string, status: number): string {
  const fallback = `Ошибка запроса к серверу (HTTP ${status})`;
  try {
    const data: unknown = JSON.parse(body);
    if (isObject(data) && typeof data.message === "string" && data.message.trim() !== "") {
      if (isObject(data.errors)) {
        const messages = Object.values(data.errors).flatMap((value) =>
          Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
        if (messages.length) return messages.join("\n");
      }
      return data.message;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === "string";
}

function isOptionalAddress(value: unknown): boolean {
  return value === undefined || value === null
    || (isObject(value) && isPositiveInteger(value.id)
      && isOptionalString(value.street) && isOptionalString(value.zipCode));
}

function isOptionalLong(value: unknown): boolean {
  if (value === undefined || value === null || isPositiveInteger(value)) return true;
  return typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value)
    && BigInt(value) <= 9223372036854775807n;
}

function isOrganization(value: unknown): value is Organization {
  if (!isObject(value) || !isObject(value.coordinates)) return false;

  return isPositiveInteger(value.id)
    && typeof value.name === "string"
    && typeof value.fullName === "string"
    && typeof value.creationDate === "string"
    && isPositiveInteger(value.annualTurnover)
    && isPositiveInteger(value.coordinates.id)
    && typeof value.coordinates.x === "number" && Number.isFinite(value.coordinates.x)
    && typeof value.coordinates.y === "number" && Number.isFinite(value.coordinates.y)
    && isOptionalAddress(value.officialAddress)
    && isOptionalAddress(value.postalAddress)
    && isOptionalLong(value.employeesCount)
    && isOptionalLong(value.rating)
    && (value.type === "COMMERCIAL" || value.type === "PUBLIC"
      || value.type === "TRUST" || value.type === "OPEN_JOINT_STOCK_COMPANY");
}
