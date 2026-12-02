import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { proofLinks } from "./trip-media";
import type { Trip } from "./data";
import { database, row, write, type Sql } from "./sqlite";

export type Staff = { username: string; name: string; role: "dispatcher" | "driver" };
export type DriverAccount = Pick<Staff, "username" | "name"> & { enabled: boolean };

export const sessionCookie = "zimfleet_session";
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const token = () => randomBytes(32).toString("base64url");
export const trackingExpiry = () => Date.now() + 30 * 86_400_000;

export async function staffFor(session: string | undefined, db?: Sql) {
  if (!session) return undefined;
  const account = await row(db ?? await database(), `
    SELECT staff.username, staff.name, staff.role FROM staff
    JOIN sessions ON sessions.username = staff.username
    WHERE token = ? AND expires > ?
      AND NOT EXISTS (SELECT 1 FROM disabled_drivers WHERE username = staff.username)
  `, digest(session), Date.now());
  return account as unknown as Staff | undefined;
}

export function login(username: string, password: string, role?: Staff["role"]) {
  return write(async (db) => {
    const now = Date.now();
    const account = await row(db, `
      SELECT salt, hash, (SELECT count FROM attempts WHERE username = staff.username AND until > ?) AS attempts
      FROM staff WHERE username = ? AND (? IS NULL OR role = ?)
        AND NOT EXISTS (SELECT 1 FROM disabled_drivers WHERE username = staff.username)
    `, now, username, role ?? null, role ?? null);
    if (!account) {
      scryptSync(password, "zimfleet-invalid-account", 64);
      return undefined;
    }
    if (Number(account.attempts) >= 8) return undefined;
    const supplied = scryptSync(password, String(account.salt), 64);
    if (!timingSafeEqual(supplied, Buffer.from(String(account.hash), "hex"))) {
      await db.execute({
        sql: `INSERT INTO attempts VALUES (?, 1, ?)
          ON CONFLICT(username) DO UPDATE SET
            count = CASE WHEN until <= ? THEN 1 ELSE count + 1 END,
            until = CASE WHEN until <= ? THEN excluded.until ELSE until END`,
        args: [username, now + 900_000, now, now],
      });
      return undefined;
    }
    const session = token();
    await db.execute({ sql: "DELETE FROM attempts WHERE username = ?", args: [username] });
    await db.execute({ sql: "DELETE FROM sessions WHERE expires <= ?", args: [now] });
    await db.execute({ sql: "INSERT INTO sessions VALUES (?, ?, ?)", args: [digest(session), username, now + 28_800_000] });
    return session;
  });
}

export async function logout(session: string | undefined) {
  if (session) await write((db) => db.execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [digest(session)] }));
}

export async function customerTrip(tracking: string) {
  if (!/^[\w-]{43}$/.test(tracking)) return undefined;
  const record = await row(await database(), "SELECT body FROM trips WHERE tracking = ?", tracking);
  if (!record) return undefined;
  const trip = JSON.parse(String(record.body)) as Trip;
  return trip.trackingExpiresAt > Date.now() ? trip : undefined;
}

export async function trackingTrip(tracking: string) {
  const trip = await customerTrip(tracking);
  if (!trip) return undefined;
  const { id, from, to, cargo, tons, status, leaves, dueBy, pod, driver, truck } = trip;
  const base = "/track/" + tracking + "/media";
  return { id, from, to, cargo, tons, status, leaves, dueBy, pod: proofLinks(pod, base), driver, truck };
}

export function registerDriver({ username, name, password }: Pick<Staff, "username" | "name"> & { password: string }) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return write(async (db) => (await db.execute({
    sql: "INSERT INTO staff VALUES (?, ?, 'driver', ?, ?) ON CONFLICT(username) DO NOTHING",
    args: [username, name, salt, hash],
  })).rowsAffected > 0);
}

export async function listDrivers(db: Sql): Promise<DriverAccount[]> {
  const result = await db.execute(`
    SELECT staff.username, name, disabled_drivers.username IS NULL AS enabled
    FROM staff LEFT JOIN disabled_drivers ON disabled_drivers.username = staff.username
    WHERE role = 'driver' ORDER BY name, staff.username
  `);
  return result.rows.map((account) => ({
    username: String(account.username), name: String(account.name), enabled: Boolean(account.enabled),
  }));
}

export function setDriverAccess(username: string, enabled: boolean) {
  return write(async (db) => {
    if (!await row(db, "SELECT 1 FROM staff WHERE username = ? AND role = 'driver'", username)) return false;
    if (enabled) {
      await db.execute({ sql: "DELETE FROM disabled_drivers WHERE username = ?", args: [username] });
    } else {
      await db.execute({ sql: "INSERT INTO disabled_drivers VALUES (?) ON CONFLICT DO NOTHING", args: [username] });
      await db.execute({ sql: "DELETE FROM sessions WHERE username = ?", args: [username] });
    }
    return true;
  });
}
