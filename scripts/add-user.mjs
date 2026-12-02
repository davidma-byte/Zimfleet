import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [role, login, name] = process.argv.slice(2);
const username = login?.toLowerCase();
if (!["dispatcher", "driver"].includes(role) || !/^[a-z0-9._-]{1,64}$/.test(username ?? "") || !name?.trim()) {
  console.error('Usage: node scripts/add-user.mjs dispatcher|driver username "Display name"');
  process.exit(1);
}
const path = resolve(process.env.ZIMFLEET_DB || ".data/zimfleet.sqlite");
mkdirSync(dirname(path), { recursive: true });
const db = new DatabaseSync(path);
db.exec(`
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS staff (
    username TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
    salt TEXT NOT NULL, hash TEXT NOT NULL
  );
`);
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");
const result = db.prepare("INSERT OR IGNORE INTO staff VALUES (?, ?, ?, ?, ?)").run(username, name.trim(), role, salt, hash);
db.close();
if (!result.changes) {
  console.error("That username already exists.");
  process.exit(1);
}
console.log("Username:", username);
console.log("Password:", password);
