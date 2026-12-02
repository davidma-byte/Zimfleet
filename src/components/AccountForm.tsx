"use client";

import Link from "next/link";
import { useState } from "react";

export function AccountForm({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <main className="launch">
      <Link href="/" className="bold">ZimFleet</Link>
      <form className="card account-card" onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        const fields = new FormData(event.currentTarget);
        setMessage("");
        setPending(true);
        try {
          const response = await fetch("/api/staff", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...Object.fromEntries(fields), action: mode }),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            setMessage(result.error ?? "The server could not complete your request. Try again.");
            return;
          }
          if (result.destination !== "/dispatch" && result.destination !== "/driver") {
            setMessage("Your account page could not be opened. Refresh the page and try again.");
            return;
          }
          window.location.assign(result.destination);
        } catch {
          setMessage("Could not reach ZimFleet. Check your connection and try again.");
        } finally {
          setPending(false);
        }
      }}>
        <h1>{signup ? "Sign up" : "Log in"}</h1>
        {signup && <>
          <p className="muted">Create your driver account to receive trips from dispatch.</p>
          <label className="label" htmlFor="name">Full name</label>
          <input className="input" id="name" name="name" autoComplete="name" maxLength={100} required />
        </>}
        <label className="label" htmlFor="username">Username</label>
        <input className="input" id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={64} required />
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 12 : undefined} maxLength={128} required />
        {message && <p className="notice notice-amber" role="alert">{message}</p>}
        <div className="row wrap gap8" style={{ marginTop: 16 }}>
          <button className="btn btn-primary" disabled={pending}>{pending ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
          <Link className="btn" href={signup ? "/login" : "/signup"}>{signup ? "Back to log in" : "Sign up"}</Link>
        </div>
      </form>
    </main>
  );
}
