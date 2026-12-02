import { backup, DatabaseSync } from "node:sqlite";
import { closeSync, existsSync, mkdirSync, openSync, unlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const source = resolve(process.env.ZIMFLEET_DB || ".data/zimfleet.sqlite");
if (!existsSync(source)) {
  console.error("ZimFleet database not found.");
  process.exit(1);
}

const date = new Date().toISOString().replaceAll(":", "-");
const target = resolve(process.argv[2] || join(dirname(source), "backups", "zimfleet-" + date + ".sqlite"));
mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
closeSync(openSync(target, "wx", 0o600));

try {
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    await backup(db, target);
  } finally {
    db.close();
  }
  const copy = new DatabaseSync(target, { readOnly: true });
  try {
    const check = copy.prepare("PRAGMA quick_check").get();
    if (check?.quick_check !== "ok") throw new Error("Backup integrity check failed.");
  } finally {
    copy.close();
  }
} catch (error) {
  unlinkSync(target);
  throw error;
}

console.log("Verified backup:", target);
