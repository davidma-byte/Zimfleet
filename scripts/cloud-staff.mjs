import { randomBytes, scryptSync } from "node:crypto";
import { createClient } from "@libsql/client/web";

const [action, usernameArg, role, nameArg] = process.argv.slice(2);
const username = usernameArg?.trim().toLowerCase();
const name = nameArg?.trim();
const creating = action === "add";
if ((!creating && action !== "reset") || !/^[a-z0-9._-]{1,64}$/.test(username ?? "") ||
  (creating && (!["dispatcher", "driver"].includes(role) || !name || name.length > 100))) {
  console.error('Usage: node scripts/cloud-staff.mjs add username dispatcher|driver "Display Name"');
  console.error("       node scripts/cloud-staff.mjs reset username");
  process.exit(1);
}

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in your terminal or an ignored env file.");
  process.exit(1);
}

const db = createClient({ url: url.replace(/^libsql:/, "https:"), authToken });
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");

try {
  // The deployment initializes the full schema on its first successful readiness check.
  const transaction = await db.transaction("write");
  try {
    const result = creating
      ? await transaction.execute({
        sql: "INSERT INTO staff VALUES (?, ?, ?, ?, ?) ON CONFLICT(username) DO NOTHING",
        args: [username, name, role, salt, hash],
      })
      : await transaction.execute({
        sql: "UPDATE staff SET salt = ?, hash = ? WHERE username = ?", args: [salt, hash, username],
      });
    if (!result.rowsAffected) {
      await transaction.rollback();
      console.error(creating ? "That username already exists." : "Account not found.");
      process.exitCode = 1;
    } else {
      if (!creating) {
        await transaction.execute({ sql: "DELETE FROM sessions WHERE username = ?", args: [username] });
        await transaction.execute({ sql: "DELETE FROM attempts WHERE username = ?", args: [username] });
      }
      await transaction.commit();
      console.log("Username:", username);
      console.log("Password:", password);
    }
  } finally {
    transaction.close();
  }
} catch {
  console.error("Could not update the cloud database. Check the credentials and confirm /api/health is ready.");
  process.exitCode = 1;
} finally {
  db.close();
}
