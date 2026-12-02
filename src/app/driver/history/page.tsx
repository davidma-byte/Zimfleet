"use client";

import { DriverHome } from "@/components/Driver";
import { DRIVER_NAME } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function History() {
  const { trips } = useStore();
  const done = trips.filter((t) => t.driver === DRIVER_NAME && (t.status === "Delivered" || t.status === "Closed"));
  return (
    <DriverHome>
      <div className="phone-body">
        <h1 className="display" style={{ fontSize: 24 }}>Past trips</h1>
        {done.length === 0 && <p className="muted">Trips you have delivered will show here.</p>}
        {done.map((t) => (
          <div className="card" key={t.id} style={{ padding: "14px 16px" }}>
            <div className="row between">
              <span className="bold">{t.from} → {t.to}</span>
              <span className={"chip " + (t.status === "Closed" ? "chip-green" : "chip-amber")}>
                {t.status === "Closed" ? "Closed" : "Being checked"}
              </span>
            </div>
            <div className="small muted" style={{ marginTop: 4 }}>
              Trip {t.id} · {t.client} · {t.pod ? `received by ${t.pod.receivedBy} at ${t.pod.at}` : ""}
            </div>
          </div>
        ))}
      </div>
    </DriverHome>
  );
}
