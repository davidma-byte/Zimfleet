"use client";

import { useRouter } from "next/navigation";
import { DeliveryForm } from "@/components/DeliveryForm";

export default function ProofPage() {
  const router = useRouter();
  return <DeliveryForm onDone={() => router.push("/driver")} />;
}
