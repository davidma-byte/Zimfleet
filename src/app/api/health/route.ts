import { NextResponse } from "next/server";
import { database } from "@/lib/database";

export const dynamic = "force-dynamic";

export function GET() {
  let ready = false;
  try {
    ready = Boolean(database().prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'trips'",
    ).get());
  } catch {
    // The public probe reports readiness without disclosing host details.
  }
  return NextResponse.json({ ok: ready }, {
    status: ready ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
