"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DriverBack } from "@/components/Driver";
import { PinIcon } from "@/components/Icons";
import { PhotoPicker, type Photo } from "@/components/PhotoPicker";
import type { Condition } from "@/lib/data";
import { useStore } from "@/lib/store";
import { nowHHMM } from "@/lib/util";

/** A finger-drawn signature. Returns a small PNG data URL via onChange (null when cleared). */
function SignaturePad({ onChange, sampleRef }: { onChange: (png: string | null) => void; sampleRef: React.MutableRefObject<(() => void) | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [inked, setInked] = useState(false);

  const ctx = () => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    g.lineWidth = 2.6 * (c.width / c.clientWidth);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#15181E";
    return g;
  };

  useEffect(() => {
    const c = canvas.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.clientWidth * dpr;
    c.height = c.clientHeight * dpr;
  }, []);

  const pos = (e: React.PointerEvent) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const finish = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setInked(true);
    onChange(canvas.current!.toDataURL("image/png"));
  };

  sampleRef.current = () => {
    const c = canvas.current!;
    const g = ctx();
    g.clearRect(0, 0, c.width, c.height);
    const w = c.width / 350;
    const p = new Path2D();
    p.moveTo(60 * w, 98 * w);
    p.bezierCurveTo(78 * w, 46 * w, 90 * w, 36 * w, 96 * w, 46 * w);
    p.bezierCurveTo(102 * w, 56 * w, 78 * w, 104 * w, 88 * w, 102 * w);
    p.bezierCurveTo(98 * w, 100 * w, 112 * w, 58 * w, 122 * w, 58 * w);
    p.bezierCurveTo(132 * w, 58 * w, 116 * w, 98 * w, 128 * w, 96 * w);
    p.bezierCurveTo(140 * w, 94 * w, 150 * w, 66 * w, 160 * w, 66 * w);
    p.bezierCurveTo(170 * w, 66 * w, 156 * w, 92 * w, 168 * w, 90 * w);
    p.bezierCurveTo(180 * w, 88 * w, 198 * w, 74 * w, 214 * w, 66 * w);
    g.stroke(p);
    setInked(true);
    onChange(c.toDataURL("image/png"));
  };

  return (
    <div className="sigpad">
      <canvas
        ref={canvas}
        aria-label="Signature pad. Draw the receiver's signature with a finger."
        onPointerDown={(e) => {
          canvas.current!.setPointerCapture(e.pointerId);
          drawing.current = true;
          last.current = pos(e);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !last.current) return;
          const g = ctx();
          const p = pos(e);
          g.beginPath();
          g.moveTo(last.current.x, last.current.y);
          g.lineTo(p.x, p.y);
          g.stroke();
          last.current = p;
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      {!inked && <div className="hint">Receiver signs here</div>}
      <button
        type="button"
        className="btn-link"
        style={{ position: "absolute", top: 4, right: 8, fontSize: 13 }}
        onClick={() => {
          const c = canvas.current!;
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
          setInked(false);
          onChange(null);
        }}
      >
        Clear
      </button>
    </div>
  );
}

export default function PodPage() {
  const router = useRouter();
  const { activeTrip, confirmDelivery, online } = useStore();
  const [name, setName] = useState("R. Ncube, store clerk");
  const [condition, setCondition] = useState<Condition>("All good");
  const [signature, setSignature] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [gps, setGps] = useState<"asking" | "ok" | "no">("asking");
  const [time] = useState(nowHHMM);
  const sample = useRef<(() => void) | null>(null);

  // Ask the phone for its position. Works without mobile data because it uses the GPS chip.
  useEffect(() => {
    if (!navigator.geolocation) return setGps("no");
    navigator.geolocation.getCurrentPosition(
      () => setGps("ok"),
      () => setGps("no"),
      { timeout: 8000, maximumAge: 60000 },
    );
  }, []);

  if (!activeTrip) {
    return (
      <div className="phone">
        <DriverBack title="Proof of delivery" />
        <div className="phone-body">
          <div className="card">
            <h2>Nothing to deliver</h2>
            <p className="muted" style={{ margin: 0 }}>There is no trip in progress on this phone.</p>
            <Link className="btn btn-primary" style={{ marginTop: 14 }} href="/driver">Back to trips</Link>
          </div>
        </div>
      </div>
    );
  }

  const canConfirm = name.trim().length > 1 && !!signature;

  return (
    <div className="phone">
      <DriverBack title="Proof of delivery" sub={`Trip ${activeTrip.id} · ${activeTrip.client} · ${activeTrip.to}`} />
      <div className="phone-body" style={{ gap: 16 }}>
        <div className="row wrap gap8">
          {gps === "ok" ? (
            <span className="chip chip-green row" style={{ display: "inline-flex", gap: 6 }}><PinIcon /> Location captured</span>
          ) : gps === "asking" ? (
            <span className="chip chip-gray">Finding location…</span>
          ) : (
            <span className="chip chip-amber">Location not available</span>
          )}
          <span className="chip chip-amber">{time}{online ? "" : " · saved offline"}</span>
        </div>

        <div>
          <label className="label" htmlFor="rname">Who received the goods?</label>
          <input id="rname" className="input input-strong" style={{ minHeight: 54, fontSize: 17 }} value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <div className="label">Condition</div>
          <div className="seg" role="group" aria-label="Delivery condition">
            {(["All good", "Short", "Damaged"] as Condition[]).map((c) => (
              <button key={c} aria-pressed={condition === c} onClick={() => setCondition(c)}>{c}</button>
            ))}
          </div>
        </div>

        <div>
          <div className="row between">
            <span className="label" style={{ margin: 0 }}>Receiver signs here</span>
            <button type="button" className="btn-link xs" onClick={() => sample.current?.()}>Use sample signature</button>
          </div>
          <div style={{ marginTop: 4 }}>
            <SignaturePad onChange={setSignature} sampleRef={sample} />
          </div>
        </div>

        <PhotoPicker label="Offloaded goods photo" caption="Photo of the cargo at the drop-off." value={photo} onChange={setPhoto} />
      </div>

      <div className="phone-foot">
        <button
          className="btn btn-primary btn-big btn-block"
          disabled={!canConfirm}
          onClick={() => {
            confirmDelivery(activeTrip.id, {
              receivedBy: name.trim(),
              condition,
              signature: signature ?? undefined,
              photo: photo?.thumb,
              photoKb: photo?.kb,
            });
            router.push(`/track/${activeTrip.id}`);
          }}
        >
          Confirm delivery
        </button>
        <div className="xs muted" style={{ textAlign: "center", marginTop: 8 }}>
          {canConfirm ? "The client gets their message once this uploads." : "Add the receiver's name and signature to continue."}
        </div>
      </div>
    </div>
  );
}
