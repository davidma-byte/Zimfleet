import type { Metadata } from "next";
import { ClientTrack } from "@/components/ClientTrack";
import { trackingTrip } from "@/lib/database";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientTrack trip={await trackingTrip(id)} operator={process.env.ZIMFLEET_OPERATOR || "ZimFleet"} />;
}
