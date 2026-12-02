import type { Vehicle } from "./data";

export const vehicleDocuments = {
  licence: "ZINARA licence",
  fitness: "Fitness certificate",
  insurance: "Goods-in-transit insurance",
} as const;

const harareDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Harare", dateStyle: "short" });

export function daysUntil(date: string) {
  return Math.round((Date.parse(date) - Date.parse(harareDate.format(new Date()))) / 86_400_000);
}

export function complianceDates(vehicle: Vehicle) {
  return (Object.keys(vehicleDocuments) as (keyof typeof vehicleDocuments)[]).map((key) => {
    const date = vehicle[key];
    return { key, label: vehicleDocuments[key], date, days: date ? daysUntil(date) : null };
  });
}

export function serviceRemaining(vehicle: Vehicle) {
  return vehicle.serviceOdometer === null ? null : vehicle.serviceOdometer - vehicle.odometer;
}
