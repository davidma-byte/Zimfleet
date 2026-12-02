"use client";

import { useRef, useState } from "react";
import { compressPhoto } from "@/lib/util";
import { CameraIcon } from "./Icons";

export type Photo = { thumb: string; kb: number };

/** Opens the phone camera (or a file chooser on a laptop) and shrinks the picture on the device. */
export function PhotoPicker({
  label,
  caption,
  value,
  onChange,
}: {
  label: string;
  caption: string;
  value: Photo | null;
  onChange: (p: Photo) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div>
      <div className="label">{label}</div>
      <div className="row gap12" style={{ alignItems: "stretch" }}>
        <div className={"thumb" + (value ? " has-img" : "")} style={{ width: 112, height: 112, flex: "none" }}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value.thumb} alt={`${label} preview`} />
          ) : (
            <span className="xs bold" style={{ background: "var(--ink)", color: "#fff", padding: "3px 7px", borderRadius: 6 }}>No photo</span>
          )}
        </div>
        <div className="col grow" style={{ justifyContent: "space-between", gap: 8 }}>
          <div className="small muted" style={{ lineHeight: 1.45 }}>
            {busy ? "Shrinking photo…" : value ? `Shrunk to about ${value.kb} KB on this phone so it uses very little data.` : caption}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError("");
              try {
                onChange(await compressPhoto(file));
              } catch {
                setError("Could not read that photo. Try again.");
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
          <button type="button" className="btn" style={{ minHeight: 48, borderRadius: 12 }} onClick={() => input.current?.click()}>
            <CameraIcon /> {value ? "Retake photo" : "Take photo"}
          </button>
          {error && <div className="err">{error}</div>}
        </div>
      </div>
    </div>
  );
}
