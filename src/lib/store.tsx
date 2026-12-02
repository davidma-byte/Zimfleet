"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DRIVER_NAME, SEED_TRIPS, type Expense, type Pod, type Trip } from "./data";
import { nowHHMM } from "./util";

const KEY = "zimfleet-demo-v1";

type NewTripInput = Pick<
  Trip,
  "from" | "to" | "client" | "cargo" | "tons" | "truck" | "driver" | "freightUsd" | "floatUsd" | "leaves" | "dueBy" | "startOdo"
>;

type Store = {
  trips: Trip[];
  ready: boolean;
  online: boolean;
  getTrip: (id: string) => Trip | undefined;
  /** The trip the driver is on right now, and the one queued after it. */
  activeTrip: Trip | undefined;
  nextTrip: Trip | undefined;
  addTrip: (input: NewTripInput) => string;
  startTrip: (id: string, odometer: number) => void;
  addExpense: (tripId: string, e: Omit<Expense, "id" | "at" | "synced" | "check">) => void;
  confirmDelivery: (tripId: string, pod: Omit<Pod, "at" | "synced">) => void;
  closeTrip: (tripId: string, closingOdo?: number) => void;
  resetDemo: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [trips, setTrips] = useState<Trip[]>(SEED_TRIPS);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);

  // Load saved demo state once the browser is available.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setTrips(JSON.parse(raw));
    } catch {
      /* private window or blocked storage: keep the seed data */
    }
    setOnline(navigator.onLine);
    setReady(true);
  }, []);

  // Save after every change (but not before we have loaded).
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(trips));
    } catch {
      /* storage full: demo keeps working in memory */
    }
  }, [trips, ready]);

  // When signal returns, everything saved on the phone "uploads".
  useEffect(() => {
    const up = () => {
      setOnline(true);
      setTrips((ts) =>
        ts.map((t) => ({
          ...t,
          expenses: t.expenses.map((e) => (e.synced ? e : { ...e, synced: true })),
          pod: t.pod && !t.pod.synced ? { ...t.pod, synced: true } : t.pod,
        })),
      );
    };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  const update = useCallback((id: string, fn: (t: Trip) => Trip) => {
    setTrips((ts) => ts.map((t) => (t.id === id ? fn(t) : t)));
  }, []);

  const value = useMemo<Store>(() => {
    const mine = trips.filter((t) => t.driver === DRIVER_NAME);
    return {
      trips,
      ready,
      online,
      getTrip: (id) => trips.find((t) => t.id === id),
      activeTrip: mine.find((t) => t.status === "In transit"),
      nextTrip: mine.find((t) => t.status === "Scheduled"),
      addTrip: (input) => {
        const next = Math.max(...trips.map((t) => parseInt(t.id, 10))) + 1;
        const id = next.toString().padStart(4, "0");
        setTrips((ts) => [{ ...input, id, status: "Scheduled", expenses: [], seen: "Leaves " + input.leaves }, ...ts]);
        return id;
      },
      startTrip: (id, odometer) =>
        update(id, (t) => ({ ...t, status: "In transit", startOdo: odometer, departedAt: nowHHMM(), seen: "Just now" })),
      addExpense: (tripId, e) =>
        update(tripId, (t) => ({
          ...t,
          expenses: [
            ...t.expenses,
            { ...e, id: "e" + (t.expenses.length + 1) + "-" + Date.now(), at: nowHHMM(), synced: navigator.onLine, check: "pending" },
          ],
        })),
      confirmDelivery: (tripId, pod) =>
        update(tripId, (t) => ({
          ...t,
          status: "Delivered",
          pod: { ...pod, at: nowHHMM(), synced: navigator.onLine },
          seen: "Just now",
        })),
      closeTrip: (tripId, closingOdo) =>
        update(tripId, (t) => ({
          ...t,
          status: "Closed",
          closingOdo,
          // Dispatcher has looked at every receipt.
          expenses: t.expenses.map((e) => (e.check === "pending" ? { ...e, check: "matches" } : e)),
          seen: "Closed " + nowHHMM(),
        })),
      resetDemo: () => {
        setTrips(SEED_TRIPS);
        try {
          localStorage.removeItem(KEY);
        } catch {
          /* ignore */
        }
      },
    };
  }, [trips, ready, online, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
