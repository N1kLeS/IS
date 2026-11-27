export type OrganizationType =
  | "COMMERCIAL"
  | "PUBLIC"
  | "TRUST"
  | "OPEN_JOINT_STOCK_COMPANY";

export type LongValue = number | string;

export interface Address {
  id: number;
  street?: string | null;
  zipCode?: string | null;
}

export interface Coordinates {
  id: number;
  x: number;
  y: number;
}

export interface Organization {
  id: number;
  name: string;
  coordinates: Coordinates;
  creationDate: string;
  officialAddress?: Address | null;
  annualTurnover: number;
  employeesCount?: LongValue | null;
  rating?: LongValue | null;
  fullName: string;
  type: OrganizationType;
  postalAddress?: Address | null;
}
