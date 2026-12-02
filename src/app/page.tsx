"use client";

import Link from "next/link";
import { InstallCard } from "@/components/PwaBits";
import { ArrowRight } from "@/components/Icons";
import { useStore } from "@/lib/store";

export default function Home() {
  const { resetDemo } = useStore();
  return (
    <div className="launch">
      <div>
        <div className="overline">Demo</div>
        <h1>ZimFleet</h1>
        <p className="muted" style={{ fontSize: 18, maxWidth: 620, margin: "10px 0 0" }}>
          Dispatch trucks, collect signed proof of delivery and see what every trip really earns, even where there is no phone signal.
        </p>
      </div>

      <div className="entries">
        <Link href="/driver" className="entry">
          <span className="overline">On a phone</span>
          <span className="display" style={{ fontSize: 26 }}>Driver app</span>
          <span className="muted">Log fuel and tolls with receipt photos, then get the receiver&apos;s signature at drop-off.</span>
          <span className="go row">Open <ArrowRight /></span>
        </Link>
        <Link href="/dispatch" className="entry">
          <span className="overline">On a laptop</span>
          <span className="display" style={{ fontSize: 26 }}>Dispatcher</span>
          <span className="muted">Create trips, watch the live board, check receipts and see net profit per trip.</span>
          <span className="go row">Open <ArrowRight /></span>
        </Link>
        <Link href="/track/0412" className="entry">
          <span className="overline">Sent over WhatsApp</span>
          <span className="display" style={{ fontSize: 26 }}>Client link</span>
          <span className="muted">What your customer sees: delivery status and the signed proof of delivery.</span>
          <span className="go row">Open <ArrowRight /></span>
        </Link>
      </div>

      <InstallCard />

      <div className="card">
        <h2>Walk through the demo</h2>
        <ol className="steps">
          <li>Open <strong>Dispatcher</strong> and press <strong>+ New trip</strong>, then <strong>Dispatch trip</strong>.</li>
          <li>Open the <strong>Driver app</strong> (on a phone is best). Log a fuel stop, then press <strong>I&apos;ve arrived</strong>.</li>
          <li>Take a photo, get a signature and confirm delivery. The client page opens.</li>
          <li>Back in <strong>Dispatcher</strong>, open the trip, check the receipts and see the net profit.</li>
        </ol>
        <p className="muted small" style={{ margin: "12px 0 0" }}>
          Everything you enter is saved in this browser only. Turn on airplane mode in the driver app to see how it behaves with no signal.
        </p>
        <div style={{ marginTop: 14 }}>
          <button className="btn" onClick={() => { if (confirm("Reset the demo back to its starting data?")) resetDemo(); }}>
            Reset demo data
          </button>
        </div>
      </div>
    </div>
  );
}
