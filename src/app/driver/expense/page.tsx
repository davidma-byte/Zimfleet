"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DriverBack } from "@/components/Driver";
import { ExpenseForm } from "@/components/ExpenseForm";

function RouteExpenseForm() {
  const router = useRouter();
  const params = useSearchParams();
  return <ExpenseForm initialKind={params.get("kind") === "TOLL" ? "TOLL" : "FUEL"} onDone={() => router.push("/driver")} />;
}

export default function ExpensePage() {
  return <div className="phone">
    <DriverBack title="Log expense" sub="Fuel and tolls for this trip" />
    <Suspense fallback={null}><RouteExpenseForm /></Suspense>
  </div>;
}
