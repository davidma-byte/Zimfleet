import type { NextRequest } from "next/server";
import { sessionCookie, staffFor } from "@/lib/database";
import type { Trip } from "@/lib/data";
import { database, row } from "@/lib/sqlite";
import { mediaResponse } from "@/lib/trip-media";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params;
  const staff = await staffFor(request.cookies.get(sessionCookie)?.value);
  if (!staff || !/^\d{4,12}$/.test(id)) return mediaResponse(undefined, key);
  const record = await row(await database(),
    "SELECT body FROM trips WHERE id = ? AND (? = 'dispatcher' OR driver = ?)", Number(id), staff.role, staff.username);
  return mediaResponse(record ? JSON.parse(String(record.body)) as Trip : undefined, key);
}
