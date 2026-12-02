"use client";

import { CheckIcon, DownloadIcon } from "@/components/Icons";
import type { trackingTrip } from "@/lib/database";

const STEPS = ["Scheduled", "Dispatched", "In transit", "Delivered"];

export function ClientTrack({ trip: t, operator }: { trip: Awaited<ReturnType<typeof trackingTrip>>; operator: string }) {

  if (!t) {
    return (
      <div className="phone">
        <div className="phone-body" style={{ paddingTop: 32 }}>
          <div className="card"><h2>We could not find that consignment</h2><p className="muted" style={{ margin: 0 }}>This link may have expired or been replaced. Ask your haulier for a current tracking link.</p></div>
        </div>
      </div>
    );
  }

  const delivered = t.status === "Delivered" || t.status === "Closed";
  const reached = delivered ? 4 : t.status === "In transit" ? 3 : 1;
  const hero = delivered
    ? { bg: "var(--green)", tag: "Delivered", title: `Your ${t.cargo.toLowerCase()} has arrived`, line: `${t.tons} t · ${t.from} → ${t.to}${t.pod ? ` · ${t.pod.at}` : ""}` }
    : t.status === "In transit"
      ? { bg: "var(--ink)", tag: "On the way", title: `Your ${t.cargo.toLowerCase()} is on the road`, line: `${t.tons} t · ${t.from} → ${t.to} · due ${t.dueBy}` }
      : { bg: "var(--ink-2)", tag: "Scheduled", title: `Your ${t.cargo.toLowerCase()} leaves ${t.leaves}`, line: `${t.tons} t · ${t.from} → ${t.to}` };

  return (
    <div className="phone">
      <div className="phone-head">
        <span className="display" style={{ fontSize: 18 }}>{operator}</span>
        <span className="xs muted">Consignment {t.id}</span>
      </div>
      <div className="phone-body" style={{ paddingTop: 0 }}>
        <div className="track-hero" style={{ background: hero.bg }}>
          <div className="row">
            {delivered && (
              <span style={{ width: 36, height: 36, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CheckIcon size={20} color="var(--green)" strokeWidth={3} />
              </span>
            )}
            <span className="overline" style={{ color: "#fff" }}>{hero.tag}</span>
          </div>
          <div className="display" style={{ fontSize: 30, lineHeight: 1.1, marginTop: 14 }}>{hero.title}</div>
          <div style={{ marginTop: 8, fontSize: 14 }}>{hero.line}</div>
        </div>

        <div className="card" style={{ borderRadius: 20, padding: "16px 12px" }}>
          <ol style={{ display: "flex", listStyle: "none", margin: 0, padding: 0 }}>
            {STEPS.map((s, i) => (
              <li key={s} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <span style={{ width: 20, height: 20, borderRadius: "50%", background: i < reached ? "var(--green)" : "#fff", border: i < reached ? "none" : "2px solid var(--field)" }} />
                <span className="xs bold" style={{ textAlign: "center", color: i < reached ? "var(--ink)" : "var(--muted)" }}>{s}</span>
              </li>
            ))}
          </ol>
        </div>

        {t.pod ? (
          <div className="card" style={{ borderRadius: 20 }}>
            <div className="overline">Proof of delivery</div>
            <div className="row between small" style={{ marginTop: 12 }}><span className="muted">Received by</span><span className="bold">{t.pod.receivedBy}</span></div>
            <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Condition</span><span className="bold">{t.pod.condition}</span></div>
            <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Driver</span><span className="bold">{t.driver} · {t.truck}</span></div>
            <div className="row gap8" style={{ marginTop: 14 }}>
              <div className="grow" style={{ height: 84, borderRadius: 12, border: "1px solid var(--field)", background: "var(--silver-light)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {t.pod.signature ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.pod.signature} alt="Receiver's signature" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                ) : (
                  <span className="xs muted">Signature on file</span>
                )}
              </div>
              <div className={"thumb grow" + (t.pod.photo ? " has-img" : "")} style={{ height: 84 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.pod.photo ? <img src={t.pod.photo} alt="Offloaded goods" /> : <span className="xs bold" style={{ background: "var(--ink)", color: "#fff", padding: "3px 7px", borderRadius: 6 }}>Cargo photo</span>}
              </div>
            </div>
          </div>
        ) : (
          <div className="card muted" style={{ borderRadius: 20 }}>Your signed proof of delivery will appear here once the goods are handed over.</div>
        )}
      </div>

      {t.pod && (
        <div className="phone-foot noprint">
          <button className="btn btn-dark btn-big btn-block" style={{ fontSize: 17 }} onClick={() => window.print()}>
            <DownloadIcon /> Save signed ePOD (PDF)
          </button>
          <div className="xs muted" style={{ textAlign: "center", marginTop: 8 }}>This link shows this consignment only.</div>
        </div>
      )}
    </div>
  );
}
