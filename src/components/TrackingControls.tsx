"use client";

import Link from "next/link";
import { useState } from "react";
import type { Trip } from "@/lib/data";
import { useStore } from "@/lib/store";

export function TrackingControls({ trip }: { trip: Trip }) {
  const { changeTracking, saving, online } = useStore();
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");
  const active = trip.trackingExpiresAt > Date.now();
  const trackingPath = "/track/" + trip.tracking;
  const trackingLink = () => new URL(trackingPath, window.location.origin).href;

  async function copy() {
    const link = trackingLink();
    try {
      await navigator.clipboard.writeText(link);
      setManualLink("");
      setMessage("Tracking link copied.");
    } catch {
      setManualLink(link);
      setMessage("Select and copy the tracking link below.");
    }
  }

  function share() {
    const delivery = `Hello, your delivery (${trip.cargo}, trip ${trip.id})`;
    const update = trip.status === "Delivered" || trip.status === "Closed"
      ? " has arrived. See the signed proof of delivery here: "
      : trip.status === "Scheduled" ? " is scheduled. Follow it here: " : " is on its way. Follow it here: ";
    window.open("https://wa.me/?text=" + encodeURIComponent(delivery + update + trackingLink()), "_blank", "noopener");
  }

  return <section className="card">
    <div className="row between wrap gap8">
      <h2 style={{ margin: 0 }}>Customer tracking</h2>
      <span className={"chip " + (active ? "chip-green" : "chip-gray")}>
        {active ? "Active" : trip.trackingExpiresAt === 0 ? "Revoked" : "Expired"}
      </span>
    </div>
    <p className="muted small" style={{ margin: "10px 0" }}>
      {active ? "Expires " + new Date(trip.trackingExpiresAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
        : "Create a new link to share tracking with the customer."}
    </p>
    {active && <>
      <div className="row wrap gap8">
        <button className="btn" onClick={copy}>Copy link</button>
        <button className="btn" onClick={share}>Share on WhatsApp</button>
        <Link className="board-link" href={trackingPath} target="_blank" rel="noopener noreferrer" prefetch={false}>Open tracking page</Link>
      </div>
      {message && <p role="status" className="small">{message}</p>}
      {manualLink && <input className="input" aria-label="Customer tracking link" value={manualLink} readOnly onFocus={(event) => event.currentTarget.select()} />}
    </>}
    <div className="row wrap gap8" style={{ marginTop: 12 }}>
      <button className="btn" disabled={saving || !online} onClick={() => {
        if (!active || window.confirm("Replace this link? The current link will stop working immediately.")) {
          void changeTracking(trip, "rotateTracking");
        }
      }}>{active ? "Replace link" : "Create new link"}</button>
      {active && <button className="btn" disabled={saving || !online} onClick={() => {
        if (window.confirm("Revoke this link? Anyone using it will immediately lose access to tracking and signed proof.")) {
          void changeTracking(trip, "revokeTracking");
        }
      }}>Revoke link</button>}
    </div>
  </section>;
}
