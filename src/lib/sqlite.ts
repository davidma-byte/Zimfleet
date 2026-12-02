import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export type Sql = Pick<Client, "execute">;
let opening: Promise<Client> | undefined;
let localWriter: Promise<unknown> = Promise.resolve();

const schema = `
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
`;

async function openDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (url && !authToken) throw new Error("Configure TURSO_AUTH_TOKEN for the hosted database.");
  if (!url && (process.env.VERCEL || process.env.VERCEL_ENV || authToken)) {
    throw new Error("Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for hosted storage.");
  }
  const path = url ? undefined : resolve(/* turbopackIgnore: true */ process.env.ZIMFLEET_DB || ".data/zimfleet.sqlite");
  if (path) mkdirSync(dirname(path), { recursive: true });
  const client = createClient({ url: url?.replace(/^libsql:/, "https:") ?? pathToFileURL(path!).href, authToken });
  try {
    if (path) await client.execute("PRAGMA journal_mode = WAL");
    await client.batch([
      ...schema.split(";").map((item) => item.trim()).filter(Boolean),
      { sql: "UPDATE trips SET body = json_set(body, '$.trackingExpiresAt', ?) WHERE json_type(body, '$.trackingExpiresAt') IS NULL",
        args: [Date.now() + 30 * 86_400_000] },
    ], "write");
    return client;
  } catch (error) {
    client.close();
    throw error;
  }
}

export function database() {
  opening ??= openDatabase().catch((error) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

export async function row(db: Sql, sql: string, ...args: InValue[]) {
  return (await db.execute({ sql, args })).rows[0];
}

export function run(db: Sql, sql: string, ...args: InValue[]) {
  return db.execute({ sql, args });
}

export async function write<T>(work: (db: Sql) => Promise<T>): Promise<T> {
  const execute = async () => {
    const client = await database();
    const transaction = await client.transaction("write");
    try {
      const result = await work(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      if (!transaction.closed) await transaction.rollback();
      throw error;
    } finally {
      transaction.close();
    }
  };
  if (process.env.TURSO_DATABASE_URL) return execute();
  const result = localWriter.then(execute, execute);
  localWriter = result;
  return result;
}
