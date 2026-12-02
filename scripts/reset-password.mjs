import { randomBytes, scryptSync } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const username = process.argv[2]?.trim().toLowerCase();
const path = resolve(process.env.ZIMFLEET_DB || ".data/zimfleet.sqlite");
if (!username || !existsSync(path)) {
  console.error("Usage: node scripts/reset-password.mjs username (with the active ZimFleet database)");
  process.exit(1);
}

const db = new DatabaseSync(path);
db.exec("PRAGMA busy_timeout = 5000");
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");

db.exec("BEGIN IMMEDIATE");
try {
  const result = db.prepare("UPDATE staff SET salt = ?, hash = ? WHERE username = ?").run(salt, hash, username);
  if (result.changes === 0) {
    db.exec("ROLLBACK");
    db.close();
    console.error("Account not found.");
    process.exit(1);
  }
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sessions'").get()) {
    db.prepare("DELETE FROM sessions WHERE username = ?").run(username);
    db.prepare("DELETE FROM attempts WHERE username = ?").run(username);
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
} finally {
  db.close();
}
console.log("Username:", username);
console.log("New password:", password);
