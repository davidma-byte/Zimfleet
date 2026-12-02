import { NextResponse } from "next/server";
import { database } from "@/lib/sqlite";

export const dynamic = "force-dynamic";

export async function GET() {
  let ready = false;
  try {
    ready = Boolean((await (await database()).execute(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'trips'",
    )).rows[0]);
  } catch {
    // The public probe reports readiness without disclosing host details.
  }
  return NextResponse.json({ ok: ready }, {
    status: ready ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
