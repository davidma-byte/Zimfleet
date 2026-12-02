"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CheckIcon } from "@/components/Icons";
import { PhotoPicker, type Photo } from "@/components/PhotoPicker";
import { type Currency } from "@/lib/data";
import { useStore } from "@/lib/store";
import { toUsd, usd2 } from "@/lib/util";

export function ExpenseForm({ initialKind, onDone }: { initialKind: "FUEL" | "TOLL"; onDone: () => void }) {
  const { activeTrip, addExpense, deliveryQueued, zigRate: currentRate } = useStore();
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);

  const [kind, setKind] = useState(initialKind);
  const [zigRate] = useState(currentRate);
  const [currency, setCurrency] = useState<Currency>("USD");
  const [litres, setLitres] = useState("");
  const [amount, setAmount] = useState("");
  const lastOdo = activeTrip ? Math.max(activeTrip.startOdo, ...activeTrip.expenses.map((e) => e.odometer ?? 0)) : 0;
  const [odo, setOdo] = useState(String(lastOdo));
  const [photo, setPhoto] = useState<Photo | null>(null);

  if (!activeTrip) {
    return (
      <div className="phone-body">
        <div className="card">
          <h2>No trip in progress</h2>
          <p className="muted" style={{ margin: 0 }}>Start a trip first, then you can log fuel and tolls.</p>
          <Link className="btn btn-primary" style={{ marginTop: 14 }} href="/driver">Back to trips</Link>
        </div>
      </div>
    );
  }

  const tank = activeTrip.tankLitres ?? 0;
  const L = parseFloat(litres);
  const amt = parseFloat(amount);
  const odoN = parseInt(odo.replace(/\D/g, ""), 10);
  const amountUsd = Math.round(toUsd(amt, currency, zigRate) * 100) / 100;
  const amountOk = Number.isFinite(amountUsd) && amountUsd >= 0.01 && amountUsd <= 1e9;
  const litresOk = kind === "TOLL" || L > 0;
  const overTank = kind === "FUEL" && tank > 0 && L > tank;
  const odoLow = kind === "FUEL" && (!Number.isFinite(odoN) || odoN < activeTrip.startOdo || odoN > 1e9);
  const canSave = amountOk && litresOk && !overTank && !odoLow && !deliveryQueued(activeTrip.id);

  return (
    <>
      <div className="phone-body" style={{ gap: 16 }}>
        <div>
          <div className="label">What are you logging?</div>
          <div className="seg" role="group" aria-label="Expense type">
            <button aria-pressed={kind === "FUEL"} onClick={() => { setKind("FUEL"); setLitres("60"); setAmount("60.00"); }}>Fuel</button>
            <button aria-pressed={kind === "TOLL"} onClick={() => { setKind("TOLL"); setAmount("15.00"); }}>Toll</button>
          </div>
        </div>

        <div>
          <div className="label">Paid in</div>
          <div className="seg" role="group" aria-label="Currency">
            <button aria-pressed={currency === "USD"} onClick={() => setCurrency("USD")}>USD</button>
            <button aria-pressed={currency === "ZiG"} disabled={zigRate === null} onClick={() => setCurrency("ZiG")}>ZiG</button>
          </div>
        </div>

        <div className="row gap12" style={{ alignItems: "flex-start" }}>
          {kind === "FUEL" && (
            <div className="grow">
              <label className="label" htmlFor="litres">Litres</label>
              <div className="input-affix">
                <input id="litres" className="input input-xl pr" inputMode="decimal" value={litres} onChange={(e) => setLitres(e.target.value)} />
                <span className="affix affix-r">L</span>
              </div>
            </div>
          )}
          <div className="grow">
            <label className="label" htmlFor="amount">Amount paid</label>
            <div className="input-affix">
              <input id="amount" className="input input-xl pl" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ paddingLeft: currency === "USD" ? 30 : 52 }} />
              <span className="affix affix-l">{currency === "USD" ? "$" : "ZiG"}</span>
            </div>
          </div>
        </div>
        {currency === "ZiG" && amountOk && (
          <div className="small muted" style={{ marginTop: -6 }}>
            About {usd2(toUsd(amt, "ZiG", zigRate))} at the company rate (1 USD = {zigRate} ZiG).
          </div>
        )}

        {kind === "FUEL" && (
          <>
            <div>
              <label className="label" htmlFor="odo">Odometer now</label>
              <div className="input-affix">
                <input id="odo" className="input" style={{ minHeight: 56, fontSize: 18, fontWeight: 600 }} inputMode="numeric" value={odo} onChange={(e) => setOdo(e.target.value)} />
                <span className="affix affix-r">km</span>
              </div>
              {odoLow && <div className="err">This is lower than where the trip started ({activeTrip.startOdo.toLocaleString("en-US")} km).</div>}
            </div>
            {overTank ? (
              <div className="notice notice-red small">{L} L is more than this truck&apos;s {tank} L tank. Check the number.</div>
            ) : L > 0 ? (
              <div className="notice notice-green small row" style={{ alignItems: "flex-start" }}>
                <CheckIcon size={18} color="var(--green)" />
                <span>{L} L fits your truck&apos;s {tank} L tank.</span>
              </div>
            ) : null}
          </>
        )}

        <PhotoPicker
          label="Receipt photo"
          caption="Photo of the till slip or toll receipt."
          value={photo}
          onChange={setPhoto}
        />
      </div>

      <div className="phone-foot">
        <button
          className="btn btn-primary btn-big btn-block"
          disabled={!canSave || saving}
          onClick={async () => {
            if (submitting.current) return;
            submitting.current = true;
            setSaving(true);
            const saved = await addExpense(activeTrip.id, {
              kind,
              amountUsd,
              litres: kind === "FUEL" ? L : undefined,
              odometer: kind === "FUEL" ? odoN : undefined,
              photo: photo?.thumb,
              photoKb: photo?.kb,
            });
            submitting.current = false;
            if (saved) onDone();
            else setSaving(false);
          }}
        >
          Save {kind === "FUEL" ? "fuel" : "toll"} entry
        </button>
        <div className="xs muted" style={{ textAlign: "center", marginTop: 8 }}>
          Entries are saved on this device and sent to dispatch when connected.
        </div>
      </div>
    </>
  );
}
