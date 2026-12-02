import type { Trip } from "@/lib/data";

export function StatusChip({ status }: { status: Trip["status"] }) {
  const map = {
    Scheduled: ["chip-gray", "Scheduled"],
    "In transit": ["chip-ink", "In transit"],
    Delivered: ["chip-amber", "Verify ePOD"],
    Closed: ["chip-green", "Closed"],
  } as const;
  const [cls, label] = map[status];
  return <span className={"chip " + cls}>{label}</span>;
}

export function daysChip(days: number) {
  const cls = days <= 7 ? "chip-red" : days <= 30 ? "chip-amber" : "chip-gray";
  return <span className={"chip " + cls}>{days} {days === 1 ? "day" : "days"}</span>;
}
