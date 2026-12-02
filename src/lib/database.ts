import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Trip } from "./data";

export type Staff = { username: string; name: string; role: "dispatcher" | "driver" };
export type DriverAccount = Pick<Staff, "username" | "name"> & { enabled: boolean };
let connection: DatabaseSync | undefined;

export function database() {
  if (connection) return connection;
  const path = resolve(/* turbopackIgnore: true */ process.env.ZIMFLEET_DB || ".data/zimfleet.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS staff (
      username TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
      salt TEXT NOT NULL, hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS disabled_drivers (username TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, username TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      username TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS driver_operations (
      owner TEXT NOT NULL, operation TEXT NOT NULL, trip_id INTEGER NOT NULL, payload_hash TEXT NOT NULL,
      PRIMARY KEY (owner, operation)
    );
    CREATE TABLE IF NOT EXISTS vehicles (
      plate TEXT PRIMARY KEY, model TEXT NOT NULL, tank_litres REAL NOT NULL,
      odometer INTEGER NOT NULL, service_odometer INTEGER, licence TEXT, fitness TEXT, insurance TEXT
    );
    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY, driver TEXT NOT NULL, tracking TEXT NOT NULL UNIQUE,
      body TEXT NOT NULL
    );
  `);
  // Give links created before expiry support the same lifetime from the first upgraded startup.
  db.prepare("UPDATE trips SET body = json_set(body, '$.trackingExpiresAt', ?) WHERE json_type(body, '$.trackingExpiresAt') IS NULL")
    .run(trackingExpiry());
  connection = db;
  return db;
}

export const sessionCookie = "zimfleet_session";
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const token = () => randomBytes(32).toString("base64url");
export const trackingExpiry = () => Date.now() + 30 * 86_400_000;

export function staffFor(session: string | undefined) {
  if (!session) return undefined;
  return database().prepare(`
    SELECT staff.username, staff.name, staff.role FROM staff
    JOIN sessions ON sessions.username = staff.username
    WHERE token = ? AND expires > ?
      AND NOT EXISTS (SELECT 1 FROM disabled_drivers WHERE username = staff.username)
  `).get(digest(session), Date.now()) as Staff | undefined;
}

export function login(username: string, password: string, role?: Staff["role"]) {
  const db = database();
  const now = Date.now();
  db.prepare("DELETE FROM attempts WHERE until <= ?").run(now);
  const row = db.prepare("SELECT salt, hash FROM staff WHERE username = ? AND (? IS NULL OR role = ?) AND NOT EXISTS (SELECT 1 FROM disabled_drivers WHERE username = staff.username)").get(username, role ?? null, role ?? null) as
    { salt: string; hash: string } | undefined;
  if (!row) {
    scryptSync(password, "zimfleet-invalid-account", 64);
    return undefined;
  }
  const attempt = db.prepare("SELECT count FROM attempts WHERE username = ?").get(username);
  if (Number(attempt?.count) >= 8) return undefined;
  const supplied = scryptSync(password, row.salt, 64);
  if (!timingSafeEqual(supplied, Buffer.from(row.hash, "hex"))) {
    db.prepare(`INSERT INTO attempts VALUES (?, 1, ?)
      ON CONFLICT(username) DO UPDATE SET count = count + 1`).run(username, now + 900_000);
    return undefined;
  }
  const session = token();
  db.prepare("DELETE FROM attempts WHERE username = ?").run(username);
  db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now);
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(session), username, now + 28_800_000);
  return session;
}

export function logout(session: string | undefined) {
  if (session) database().prepare("DELETE FROM sessions WHERE token = ?").run(digest(session));
}

export function trackingTrip(tracking: string) {
  if (!/^[\w-]{43}$/.test(tracking)) return undefined;
  const row = database().prepare("SELECT body FROM trips WHERE tracking = ?").get(tracking);
  if (!row) return undefined;
  const { id, from, to, cargo, tons, status, leaves, dueBy, pod, driver, truck, trackingExpiresAt } = JSON.parse(String(row.body)) as Trip;
  if (!(trackingExpiresAt > Date.now())) return undefined;
  return { id, from, to, cargo, tons, status, leaves, dueBy, pod, driver, truck };
}

export function registerDriver({ username, name, password }: Pick<Staff, "username" | "name"> & { password: string }) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  const result = database().prepare(
    "INSERT INTO staff VALUES (?, ?, 'driver', ?, ?) ON CONFLICT(username) DO NOTHING",
  ).run(username, name, salt, hash);
  return result.changes > 0;
}

export function listDrivers(): DriverAccount[] {
  return database().prepare(`
    SELECT staff.username, name, disabled_drivers.username IS NULL AS enabled
    FROM staff LEFT JOIN disabled_drivers ON disabled_drivers.username = staff.username
    WHERE role = 'driver' ORDER BY name, staff.username
  `).all().map((row) => ({
    username: String(row.username), name: String(row.name), enabled: Boolean(row.enabled),
  }));
}

export function setDriverAccess(username: string, enabled: boolean) {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (!db.prepare("SELECT 1 FROM staff WHERE username = ? AND role = 'driver'").get(username)) {
      db.exec("ROLLBACK");
      return false;
    }
    if (enabled) {
      db.prepare("DELETE FROM disabled_drivers WHERE username = ?").run(username);
    } else {
      db.prepare("INSERT INTO disabled_drivers VALUES (?) ON CONFLICT DO NOTHING").run(username);
      db.prepare("DELETE FROM sessions WHERE username = ?").run(username);
    }
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
