import { DEMO_ZIG_RATE, type Currency, type Expense, type Trip } from "./data";

export const usd = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export const usd2 = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const toUsd = (amount: number, currency: Currency) =>
  currency === "USD" ? amount : amount / DEMO_ZIG_RATE;

export const nowHHMM = () => {
  const d = new Date();
  return d.getHours().toString().padStart(2, "0") + ":" + d.getMinutes().toString().padStart(2, "0");
};

export const spent = (t: Trip, kinds?: Expense["kind"][]) =>
  t.expenses.filter((e) => !kinds || kinds.includes(e.kind)).reduce((s, e) => s + e.amountUsd, 0);

export const profit = (t: Trip) => t.freightUsd - spent(t);

/** What the driver paid out of their own float (fuel and tolls), as opposed to the fixed allowance. */
export const driverSpend = (t: Trip) => spent(t, ["FUEL", "TOLL", "REPAIR"]);

/**
 * Shrinks a phone photo in the browser before it would be uploaded.
 * Returns the compressed size in KB and a tiny thumbnail small enough to keep in localStorage.
 */
export async function compressPhoto(file: File): Promise<{ thumb: string; kb: number }> {
  const bitmap = await createImageBitmap(file);
  const draw = (maxSide: number, quality: number) => {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  };
  const upload = draw(1280, 0.7); // what would be sent when the phone is online
  const thumb = draw(160, 0.6); // what the demo keeps on screen
  // A base64 string is ~4/3 the size of the bytes it holds.
  const kb = Math.max(1, Math.round(((upload.length - 23) * 3) / 4 / 1024));
  bitmap.close();
  return { thumb, kb };
}
