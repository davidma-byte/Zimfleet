"use client";

import { useEffect, useState } from "react";

/** Registers the offline service worker (production only, so `next dev` stays simple). */
export function SwRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install app" button. Chrome on Android and desktop offers a prompt; iPhones need the Share sheet. */
export function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <div className="card install">
        <strong>Installed.</strong> You are running ZimFleet as an app. It also opens with no signal once you have used it online.
      </div>
    );
  }

  return (
    <div className="card install">
      <div>
        <strong>Put ZimFleet on this device</strong>
        <p className="muted" style={{ margin: "4px 0 0" }}>
          {evt
            ? "Gets its own icon and opens full screen, even with no signal."
            : ios
              ? "On iPhone: tap the Share button in Safari, then Add to Home Screen."
              : "In Chrome, open the menu (three dots) and choose Install app or Add to Home screen."}
        </p>
      </div>
      {evt && (
        <button
          className="btn btn-primary"
          onClick={async () => {
            await evt.prompt();
            await evt.userChoice;
            setEvt(null);
          }}
        >
          Install app
        </button>
      )}
    </div>
  );
}
