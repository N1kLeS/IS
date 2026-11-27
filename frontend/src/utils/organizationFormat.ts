import type { LongValue, OrganizationType } from "../types/organization";

export const organizationTypeLabels: Record<OrganizationType, string> = {
  COMMERCIAL: "Коммерческая",
  PUBLIC: "Публичная",
  TRUST: "Траст",
  OPEN_JOINT_STOCK_COMPANY: "Открытое акционерное общество",
};

export function formatInteger(value: LongValue | null | undefined): string {
  if (value === undefined || value === null) return "—";
  return (typeof value === "string" ? BigInt(value) : value).toLocaleString("ru-RU");
}

export function formatDate(value: string): string {
  return value.split("-").reverse().join(".");
}
