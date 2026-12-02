"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDriverOutbox } from "./driver-outbox";
import type { DriverAccount, Staff } from "./database";
import type { Expense, Pod, Trip, Vehicle } from "./data";

type NewTripInput = Pick<Trip, "from" | "to" | "client" | "cargo" | "tons" | "truck" | "driver" | "freightUsd" | "floatUsd" | "leaves" | "dueBy">;
type Snapshot = { staff: Staff; trips: Trip[]; drivers: DriverAccount[]; vehicles: Vehicle[]; zigRate: number | null };
type Store = {
  trips: Trip[];
  drivers: Snapshot["drivers"];
  vehicles: Vehicle[];
  zigRate: number | null;
  reload: () => Promise<void>;
  staff: Staff | undefined;
  ready: boolean;
  online: boolean;
  saving: boolean;
  getTrip: (id: string) => Trip | undefined;
  activeTrip: Trip | undefined;
  nextTrip: Trip | undefined;
  addTrip: (input: NewTripInput) => Promise<string | undefined>;
  startTrip: (id: string, odometer: number) => Promise<boolean>;
  addExpense: (id: string, expense: Omit<Expense, "id" | "at" | "synced" | "check">) => Promise<boolean>;
  confirmDelivery: (id: string, pod: Omit<Pod, "at" | "synced">) => Promise<boolean>;
  deliveryQueued: (id: string) => boolean;
  reassignTrip: (id: string, driver: string, expectedDriver: string) => Promise<boolean>;
  changeTracking: (trip: Trip, action: "rotateTracking" | "revokeTracking") => Promise<boolean>;
  closeTrip: (id: string, odometer?: number) => Promise<boolean>;
  signOut: () => Promise<void>;
};

const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const role = path === "/dispatch" || path.startsWith("/dispatch/") ? "dispatcher"
    : path === "/driver" || path.startsWith("/driver/") ? "driver" : undefined;
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const revision = useRef(0);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    const request = ++revision.current;
    try {
      const response = await fetch("/api/trips", { cache: "no-store", signal: AbortSignal.timeout(4500) });
      if (!response.ok && response.status !== 401) throw new Error();
      const data = response.ok ? await response.json() as Snapshot : undefined;
      if (request !== revision.current) return;
      setSnapshot(data);
      setOnline(true);
      setReady(true);
    } catch {
      if (request !== revision.current) return;
      setOnline(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!role) return;
    void refresh();
    const period = window.setInterval(refresh, 5000);
    const disconnect = () => setOnline(false);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", disconnect);
    return () => {
      window.clearInterval(period);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", disconnect);
    };
  }, [refresh, role]);

  const offline = useDriverOutbox(role === "driver" && snapshot?.staff.role === "driver" ? snapshot.staff.username : undefined, online, refresh);

  async function mutate(input: object) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/trips", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) await refresh();
        setMessage(data.error ?? "The trip could not be saved.");
        return;
      }
      const trip = data as Trip;
      ++revision.current;
      setSnapshot((current) => current && ({
        ...current,
        trips: current.trips.some((entry) => entry.id === trip.id)
          ? current.trips.map((entry) => entry.id === trip.id ? trip : entry)
          : [trip, ...current.trips],
      }));
      return trip;
    } catch {
      setMessage("The server could not confirm your change. Check your connection and refresh before retrying.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function signOut() {
    try {
      const response = await fetch("/api/staff", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }),
      });
      if (!response.ok) throw new Error();
      ++revision.current;
      setSnapshot(undefined);
      setMessage("");
    } catch {
      setMessage("Could not sign out. Check your connection and try again.");
    }
  }

  const trips = snapshot?.trips ?? [];
  const value: Store = {
    trips, drivers: snapshot?.drivers ?? [], vehicles: snapshot?.vehicles ?? [], zigRate: snapshot?.zigRate ?? null, reload: refresh, staff: snapshot?.staff, ready, online, saving, signOut,
    getTrip: (id) => trips.find((trip) => trip.id === id),
    activeTrip: trips.find((trip) => trip.status === "In transit"),
    nextTrip: trips.filter((trip) => trip.status === "Scheduled").at(-1),
    addTrip: async (input) => (await mutate({ action: "create", ...input }))?.id,
    startTrip: async (id, odometer) => Boolean(await mutate({ action: "start", id, odometer })),
    addExpense: (id, expense) => offline.enqueue({ action: "expense", id, expense }),
    confirmDelivery: (id, pod) => offline.enqueue({ action: "deliver", id, pod }),
    deliveryQueued: (id) => offline.pending.some((item) => item.change.id === id && item.change.action === "deliver"),
    reassignTrip: async (id, driver, expectedDriver) => Boolean(await mutate({ action: "reassign", id, driver, expectedDriver })),
    changeTracking: async (trip, action) => Boolean(await mutate({
      action, id: trip.id, expectedTracking: trip.tracking, expectedExpiry: trip.trackingExpiresAt,
    })),
    closeTrip: async (id, odometer) => Boolean(await mutate({ action: "close", id, odometer })),
  };

  if (role && !ready) return <main className="launch"><p role="status">Connecting to ZimFleet…</p></main>;
  if (role && snapshot?.staff.role !== role) {
    return <main className="launch">
      <div className="card">
        <h1>{role === "driver" ? "Driver workspace" : "Dispatcher workspace"}</h1>
        <p className="muted">{!online ? "ZimFleet is unavailable. Check your connection and try again."
          : snapshot?.staff ? "Your account belongs to a different workspace." : "Log in to open this workspace."}</p>
        <div className="row wrap gap8">
          {snapshot?.staff && <Link className="btn" href={snapshot.staff.role === "driver" ? "/driver" : "/dispatch"}>Open my workspace</Link>}
          <Link className="btn btn-primary" href="/login">{snapshot?.staff ? "Log in with another account" : "Log in"}</Link>
          {!snapshot?.staff && <Link className="btn" href="/signup">Sign up</Link>}
        </div>
      </div>
    </main>;
  }

  return (
    <Context.Provider value={value}>
      {role === "driver" && <div className="workspace-bar">
        <div className="row between">
          <span className="small">{snapshot?.staff.name}</span>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
        {message && <p role="alert" className="notice notice-amber">{message}</p>}
        {offline.storageError && <p role="alert" className="notice notice-amber">{offline.storageError}</p>}
        {offline.pending.length > 0 && <p role="status" className="notice notice-amber">{offline.pending.length} {offline.pending.length === 1 ? "entry waiting" : "entries waiting"} to sync.</p>}
        {offline.pending[0]?.error && <div className="notice notice-red">
          <p>Trip {offline.pending[0].change.id}. {offline.pending[0].error}</p>
          <div className="row wrap gap8">
            <button className="btn" onClick={() => offline.resolveBlocked(offline.pending[0], false)}>Retry entry</button>
            <button className="btn" onClick={() => {
              if (window.confirm("Discard this unsynced entry from this device?")) void offline.resolveBlocked(offline.pending[0], true);
            }}>Discard entry</button>
          </div>
        </div>}
      </div>}
      {role === "dispatcher" && message && <p role="alert" className="notice notice-amber workspace-notice">{message}</p>}
      {children}
    </Context.Provider>
  );
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error("useStore requires StoreProvider.");
  return store;
}
