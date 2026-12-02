"use client";

import { DriverHome } from "@/components/Driver";
import { DRIVER_NAME, kindLabel } from "@/lib/data";
import { useStore } from "@/lib/store";
import { usd } from "@/lib/util";

export default function Receipts() {
  const { trips } = useStore();
  const mine = trips.filter((t) => t.driver === DRIVER_NAME && t.expenses.some((e) => e.kind === "FUEL" || e.kind === "TOLL"));
  return (
    <DriverHome>
      <div className="phone-body">
        <h1 className="display" style={{ fontSize: 24 }}>Receipts</h1>
        {mine.length === 0 && <p className="muted">Fuel and toll receipts you log will show here.</p>}
        {mine.map((t) => (
          <div className="card" key={t.id} style={{ padding: "14px 16px" }}>
            <div className="overline" style={{ marginBottom: 6 }}>Trip {t.id} · {t.from} → {t.to}</div>
            {t.expenses
              .filter((e) => e.kind === "FUEL" || e.kind === "TOLL")
              .map((e) => (
                <div className="row" key={e.id} style={{ padding: "8px 0", borderTop: "1px solid var(--line-2)" }}>
                  <div className={"thumb" + (e.photo ? " has-img" : "")} style={{ width: 48, height: 48, borderRadius: 10, flex: "none", padding: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {e.photo && <img src={e.photo} alt="Receipt" />}
                  </div>
                  <div className="grow">
                    <div className="bold">{kindLabel[e.kind]}{e.litres ? ` · ${e.litres} L` : ""}</div>
                    <div className="small muted">{e.at}{e.synced ? "" : " · on this phone"}</div>
                  </div>
                  <div className="bold">{usd(e.amountUsd)}</div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </DriverHome>
  );
}
