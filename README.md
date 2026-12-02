# ZimFleet demo

A clickable, installable prototype of ZimFleet for showing to a logistics company.
It uses sample data only. Everything you do is saved in the browser you are using, not on a server.

## Run it on your computer

```bash
npm install
npm run dev          # http://localhost:3000
```

To try the install and offline behaviour, use a production build instead (the offline service worker only runs in production):

```bash
npm run build
npm start            # http://localhost:3000
```

## Put it online (free) so you can send one link

1. Create a GitHub repository and push this folder to it.
2. Go to vercel.com, sign in with GitHub, choose **Add New → Project**, and pick the repository.
3. Press **Deploy**. Vercel gives you an `https://…vercel.app` address. HTTPS is required for installing the app.

## Install it as an app

- **Android (Chrome):** open the link, then menu (three dots) → **Install app**, or press the **Install app** button on the home screen of the demo.
- **iPhone (Safari):** tap Share → **Add to Home Screen**.
- **Laptop (Chrome or Edge):** click the install icon at the right of the address bar.

Open the app once with signal. After that it opens without signal too.

## Before you show it to a company

- Change `OPERATOR_NAME` in `src/lib/data.ts` to their company name. It appears at the top of the client page.
- The demo exchange rate is in `src/lib/data.ts` (`DEMO_ZIG_RATE`). Set it to a realistic figure.
- Sample trips, trucks and drivers are in `src/lib/data.ts`.
- Press **Reset demo data** on the home screen to go back to the starting state.

## Demo script (about 3 minutes)

1. **Dispatcher** (laptop): press **+ New trip**, then **Dispatch trip**. Note the ZINARA licence warning.
2. **Driver app** (phone): log a fuel stop with a receipt photo. Turn on airplane mode and log a toll to show it still saves.
3. Press **I've arrived**, take a photo, sign with a finger, and **Confirm delivery**. The client page opens.
4. **Dispatcher**: open trip 0412, look at the receipts, then **Verify and close trip** to see net profit and fuel use.

## What this prototype does not do yet

- **No server or shared data.** The driver phone and the dispatcher laptop each keep their own copy, so a trip created on one laptop does not appear on a different phone. For a live demo, use one device for everything, or the same browser profile.
- **Client link on another phone shows sample data.** The WhatsApp button builds a real `wa.me` message with a link, but the client's phone only knows the sample trips.
- **No real sign-in.** Anyone with the link can open any screen.
- **No live GPS tracking.** A web app can't track a truck reliably in the background, so the product shows checkpoints instead (departed, receipts, arrived). The phone's location is captured at delivery when the driver allows it.

## Next step: the real product

Replace the browser storage in `src/lib/store.tsx` with a Postgres database (Prisma), real sign-in with roles, and a sync queue that uploads what the driver saved offline. The screens stay the same.

## Project layout

- `src/lib/data.ts`: sample trips, trucks and settings
- `src/lib/store.tsx`: the demo's data store (browser storage)
- `src/app/driver/*`: driver phone screens
- `src/app/dispatch/*`: dispatcher screens
- `src/app/track/[id]`: client page
- `public/sw.js`, `src/app/manifest.ts`, `public/icons/*`: install and offline support
