import { customerTrip } from "@/lib/database";
import { mediaResponse } from "@/lib/trip-media";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params;
  const trip = key === "pod" || key === "signature" ? await customerTrip(id) : undefined;
  return mediaResponse(trip, key);
}
