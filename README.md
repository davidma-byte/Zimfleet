# ZimFleet

An installable fleet dispatch web app. Dispatchers assign trips, drivers log expenses and signed delivery, and customers follow their own shipment using a private link.

## Local setup

Use Node.js 24 or later. From the project folder:

```powershell
npm.cmd ci
node scripts/add-user.mjs dispatcher dispatch "Dispatch team"
node scripts/add-user.mjs driver driver1 "Driver One"
npm.cmd run dev
```

Each account command prints a generated password once. Open the URL shown by Next.js and choose **Log in**. Drivers can choose **Sign up** and create an account with their name, username, and password. Dispatchers can see registered drivers and disable or restore their access under **Staff**. Disabling access ends their sessions and excludes them from new assignments. Use the account command for dispatchers and run `node scripts/reset-password.mjs username` locally if an account needs a new password. Resetting a password also ends existing sessions. Use separate browser profiles when testing two accounts on one device. Driver assignments refresh every five seconds while the driver page is open.

To test on a phone on the same Wi-Fi network, start Next.js with `npm.cmd run dev -- --hostname 0.0.0.0` and open the laptop's network URL on the phone. Use test data on local HTTP. Use HTTPS for real credentials and data.

## Run a pilot

Build with `npm.cmd run build` and start with `npm.cmd start`. Use a Node host with a persistent local disk and HTTPS. Set these environment variables before provisioning accounts or starting the app:

- `ZIMFLEET_DB` is the path to the SQLite database. It defaults to `.data/zimfleet.sqlite`. Keep it and its WAL files on the persistent disk. Run `node scripts/backup.mjs` to take and verify a live SQLite snapshot. It defaults to a timestamped file in `backups` beside the database. For a restore check, point a separate ZimFleet instance at a copy of the snapshot. Keep production backups on separately protected storage.
- `ZIMFLEET_SECURE_COOKIE=1` requires HTTPS for the staff session cookie. Set it on a production host, including when a reverse proxy terminates TLS.
- `ZIMFLEET_OPERATOR` is the name shown on customer tracking pages.
- `ZIMFLEET_DRIVER_SIGNUP=closed` disables self-service sign-up for a closed pilot. Provision drivers with the account command in that mode.

Each pilot instance serves one operator with a single persistent database. Customer links expire 30 days after creation and grant access to consignment details and signed proof. Share them only with the intended recipient. Dispatchers can revoke or replace a link from the trip detail page. ZimFleet opens a prefilled WhatsApp message. A staff member chooses the recipient and sends it.

Add vehicles and expiry dates under **Vehicles and compliance** before dispatching. Set a ZiG rate under **Settings** if you need ZiG entry. USD is available without a rate. Existing USD records keep their amounts. Browser-only demo records are not imported.

## Vercel deployment

Import the private `davidma-byte/Zimfleet` repository into a Vercel project and use Node.js 24. Add the [Turso Marketplace integration](https://vercel.com/marketplace/tursocloud/database) to the project. It provides `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Scope the Production database credentials to Production and give Preview a separate database if you need preview deployments. Deploy once the database variables are in place.

Vercel deployments use secure session cookies and close driver sign-up by default. Set `ZIMFLEET_OPERATOR` to the company name. Visit `/api/health` on the deployment to initialize storage and check readiness. A healthy response is `{"ok":true}`.

To provision accounts, load the Production Turso URL and auth token into an ignored local file such as `.env.vercel.local`, then use a private terminal:

```powershell
node --env-file=.env.vercel.local scripts/cloud-staff.mjs add dispatch dispatcher "Dispatch Team"
node --env-file=.env.vercel.local scripts/cloud-staff.mjs add driver1 driver "Driver One"
```

Use `node --env-file=.env.vercel.local scripts/cloud-staff.mjs reset username` to reset a hosted account password and end its sessions. Keep generated passwords and the database token private. A new Turso database starts empty. Your local SQLite records and test accounts stay on your computer. Use the database provider’s backups for Turso.

## Container deployment

Build the image with `docker build -t zimfleet:pilot .`. It runs as an unprivileged user, uses `/data/zimfleet.sqlite`, requires secure session cookies, and starts with public driver sign-up closed.

On a single host running an HTTPS reverse proxy, bind the app to loopback and mount a persistent volume:

```sh
docker volume create zimfleet-data
docker run -d --name zimfleet --restart unless-stopped -p 127.0.0.1:3000:3000 -v zimfleet-data:/data -e ZIMFLEET_OPERATOR=ZimFleet zimfleet:pilot
docker exec zimfleet node scripts/add-user.mjs dispatcher dispatch "Dispatch Team"
docker exec zimfleet node scripts/add-user.mjs driver driver1 "Driver One"
```

Configure the proxy to redirect HTTP to HTTPS and forward the original host and HTTPS scheme. On a managed container host, mount a writable persistent volume at `/data` and route HTTPS traffic to port 3000. Use one replica with this SQLite database. A platform that mounts volumes with custom permissions must give the container user (UID 1000) write access.

Use `/api/health` as the readiness probe. It returns HTTP 200 when the database is ready and 503 if it cannot open the database. After deployment, verify HTTPS, staff logins, an assigned trip across two devices, an airplane-mode delivery, and a backup restored to a separate instance. Run backups with `docker exec zimfleet node scripts/backup.mjs` and copy them to protected storage away from the host.

## Offline driver entries

Log in and open the active trip while connected. On that open driver screen you can log receipts and signed proof without a signal. Unsynced entries are saved to IndexedDB in the current browser. They upload when the same driver is signed in and connected with the app open. If an entry is rejected, use the retry or discard controls shown in the driver workspace.

Starting trips, signing in, and reloading the trip list require a connection. Unsynced entries survive a reload. Reconnect and open the app again to sync them. Use a device with a screen lock and keep the browser data intact until the queue is empty. Offline entries are stored in the browser profile. Background GPS and uploads while the app is closed are outside this pilot.
