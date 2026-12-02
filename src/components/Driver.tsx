"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";
import { BackIcon, HistoryIcon, NoSignalIcon, ReceiptIcon, TripIcon, TruckIcon } from "./Icons";

export function OfflineBanner() {
  const { online } = useStore();
  if (online) return null;
  return (
    <div className="banner" role="status">
      <NoSignalIcon color="var(--amber-ink)" />
      <div>
        <strong>Connection unavailable.</strong> You can save receipts and signed proof now. They upload when you reconnect.
      </div>
    </div>
  );
}

export function DriverHome({ children }: { children: ReactNode }) {
  const name = useStore().staff?.name ?? "Driver";
  const initials = name.split(/[ .]+/).map((s) => s[0]).join("");
  return (
    <div className="phone">
      <div className="phone-head">
        <Link href="/driver" className="logo">
          <span className="logo-mark"><TruckIcon size={18} color="var(--amber)" strokeWidth={2.4} /></span>
          <span className="display" style={{ fontSize: 20 }}>ZimFleet</span>
        </Link>
        <div className="row">
          <span className="bold">{name}</span>
          <span className="avatar" aria-hidden="true">{initials}</span>
        </div>
      </div>
      <OfflineBanner />
      {children}
      <DriverTabs />
    </div>
  );
}

export function DriverBack({ title, sub, onBack }: { title: string; sub?: string; onBack?: () => void }) {
  return (
    <>
      <div className="row" style={{ padding: "14px 12px 6px" }}>
        {onBack ? <button className="back btn" type="button" aria-label="Back to trip" onClick={onBack}><BackIcon /></button>
          : <Link href="/driver" className="back" aria-label="Back to trip"><BackIcon /></Link>}
        <div>
          <div className="display" style={{ fontSize: 22 }}>{title}</div>
          {sub && <div className="small muted">{sub}</div>}
        </div>
      </div>
      <OfflineBanner />
    </>
  );
}

export function DriverTabs() {
  const path = usePathname();
  const tab = (href: string, label: string, icon: ReactNode) => (
    <Link href={href} aria-current={path === href ? "page" : undefined}>
      {icon}
      {label}
    </Link>
  );
  return (
    <nav className="tabs" aria-label="Driver navigation">
      {tab("/driver", "Trip", <TripIcon />)}
      {tab("/driver/receipts", "Receipts", <ReceiptIcon />)}
      {tab("/driver/history", "Past trips", <HistoryIcon />)}
    </nav>
  );
}
