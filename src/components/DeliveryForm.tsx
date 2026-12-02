"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DriverBack } from "@/components/Driver";
import { PhotoPicker, type Photo } from "@/components/PhotoPicker";
import type { Condition } from "@/lib/data";
import { useStore } from "@/lib/store";
import { nowHHMM } from "@/lib/util";

/** A finger-drawn signature. Returns a small PNG data URL via onChange (null when cleared). */
function SignaturePad({ onChange }: { onChange: (png: string | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const stroke = useRef(false);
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
    if (!stroke.current) return;
    setInked(true);
    onChange(canvas.current!.toDataURL("image/png"));
  };

  return (
    <div className="sigpad">
      <canvas
        ref={canvas}
        aria-label="Signature pad. Draw the receiver's signature with a finger."
        onPointerDown={(e) => {
          canvas.current!.setPointerCapture(e.pointerId);
          drawing.current = true;
          stroke.current = false;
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
          stroke.current = true;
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

export function DeliveryForm({ onDone, onBack }: { onDone: () => void; onBack?: () => void }) {
  const { activeTrip, confirmDelivery, deliveryQueued } = useStore();
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [condition, setCondition] = useState<Condition>("All good");
  const [signature, setSignature] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [time] = useState(nowHHMM);

  if (!activeTrip) {
    return (
      <div className="phone">
        <DriverBack onBack={onBack} title="Proof of delivery" />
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

  const canConfirm = name.trim().length > 1 && name.trim().length <= 120 && !!signature && !deliveryQueued(activeTrip.id);

  return (
    <div className="phone">
      <DriverBack onBack={onBack} title="Proof of delivery" sub={`Trip ${activeTrip.id} · ${activeTrip.client} · ${activeTrip.to}`} />
      <div className="phone-body" style={{ gap: 16 }}>
        <div className="row wrap gap8">
          <span className="chip chip-amber">{time}</span>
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

          </div>
          <div style={{ marginTop: 4 }}>
            <SignaturePad onChange={setSignature} />
          </div>
        </div>

        <PhotoPicker label="Offloaded goods photo" caption="Photo of the cargo at the drop-off." value={photo} onChange={setPhoto} />
      </div>

      <div className="phone-foot">
        <button
          className="btn btn-primary btn-big btn-block"
          disabled={!canConfirm || saving}
          onClick={async () => {
            if (submitting.current) return;
            submitting.current = true;
            setSaving(true);
            const saved = await confirmDelivery(activeTrip.id, {
              receivedBy: name.trim(),
              condition,
              signature: signature ?? undefined,
              photo: photo?.thumb,
              photoKb: photo?.kb,
            });
            submitting.current = false;
            if (saved) onDone();
            else setSaving(false);
          }}
        >
          Confirm delivery
        </button>
        <div className="xs muted" style={{ textAlign: "center", marginTop: 8 }}>
          {canConfirm ? "Signed proof is saved on this device and uploaded when connected." : "Add the receiver's name and signature to continue."}
        </div>
      </div>
    </div>
  );
}
