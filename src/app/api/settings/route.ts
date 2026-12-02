import { NextRequest, NextResponse } from "next/server";
import { sessionCookie, staffFor } from "@/lib/database";
import { run, write } from "@/lib/sqlite";
import { isSameOrigin } from "@/lib/origin";

const error = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return error("Request origin rejected.", 403);
  const staff = await staffFor(request.cookies.get(sessionCookie)?.value);
  if (!staff) return error("Log in to manage settings.", 401);
  if (staff.role !== "dispatcher") return error("Only dispatchers can manage settings.", 403);
  const body = await request.json().catch(() => null);
  const rate = body?.zigRate;
  if (rate !== null && (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0.0001 || rate > 1_000_000)) {
    return error("Enter a ZiG per USD rate between 0.0001 and 1,000,000, or leave it blank for USD only.");
  }
  await write((db) => rate === null
    ? run(db, "DELETE FROM settings WHERE name = 'zigRate'")
    : run(db, "INSERT INTO settings VALUES ('zigRate', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value", rate));
  return NextResponse.json({ zigRate: rate }, { headers: { "Cache-Control": "no-store" } });
}
