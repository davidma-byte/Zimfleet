import type { Pod, Trip } from "./data";

export function proofLinks(pod: Pod | undefined, base: string) {
  if (!pod) return undefined;
  return { ...pod, photo: pod.photo ? base + "/pod" : undefined, signature: pod.signature ? base + "/signature" : undefined };
}

export function tripForStaff(trip: Trip): Trip {
  const base = "/api/trips/" + trip.id + "/media";
  return {
    ...trip,
    expenses: trip.expenses.map((expense) => ({
      ...expense, photo: expense.photo ? base + "/receipt-" + encodeURIComponent(expense.id) : undefined,
    })),
    pod: proofLinks(trip.pod, base),
  };
}

export function mediaResponse(trip: Pick<Trip, "pod" | "expenses"> | undefined, key: string) {
  const data = key === "pod" ? trip?.pod?.photo : key === "signature" ? trip?.pod?.signature
    : key.startsWith("receipt-") ? trip?.expenses.find((expense) => expense.id === key.slice(8))?.photo : undefined;
  const match = data?.match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+=*)$/);
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!match) return new Response(null, { status: 404, headers });
  const bytes = Uint8Array.from(Buffer.from(match[2], "base64"));
  return new Response(bytes, { headers: { ...headers, "Content-Type": "image/" + match[1] } });
}
