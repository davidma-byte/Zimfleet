export type Currency = "USD" | "ZiG";
export type ExpenseKind = "FUEL" | "TOLL" | "ALLOWANCE" | "REPAIR";
export type TripStatus = "Scheduled" | "In transit" | "Delivered" | "Closed";
export type Condition = "All good" | "Short" | "Damaged";

export type Expense = {
  id: string;
  kind: ExpenseKind;
  amountUsd: number;
  litres?: number;
  odometer?: number;
  at: string; // HH:MM
  check: "matches" | "fixed" | "pending";
  synced: boolean;
  photo?: string; // small thumbnail data URL
  photoKb?: number;
};

export type Pod = {
  receivedBy: string;
  condition: Condition;
  at: string;
  signature?: string; // data URL
  photo?: string; // small thumbnail data URL
  photoKb?: number;
  synced: boolean;
};

export type Trip = {
  tracking: string;
  trackingExpiresAt: number;
  id: string;
  from: string;
  to: string;
  client: string;
  cargo: string;
  tons: number;
  truck: string;
  driver: string;
  driverUsername?: string;
  freightUsd: number;
  floatUsd: number;
  status: TripStatus;
  leaves: string;
  dueBy: string;
  startOdo: number;
  tankLitres?: number;
  departedAt?: string;
  expenses: Expense[];
  pod?: Pod;
  seen: string;
  seenAlert?: boolean;
  fuelFlag?: string;
  closingOdo?: number;
};

export type Vehicle = {
  plate: string;
  model: string;
  tankLitres: number;
  odometer: number;
  serviceOdometer: number | null;
  licence: string | null;
  fitness: string | null;
  insurance: string | null;
};

export const kindLabel: Record<ExpenseKind, string> = {
  FUEL: "Diesel",
  TOLL: "ZINARA toll",
  ALLOWANCE: "Driver allowance",
  REPAIR: "Repairs",
};
