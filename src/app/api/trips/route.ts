import { createHash } from "node:crypto";
import { isSameOrigin } from "@/lib/origin";
import { NextRequest, NextResponse } from "next/server";
import { database, listDrivers, sessionCookie, staffFor, token, trackingExpiry, type Staff } from "@/lib/database";
import type { Expense, Pod, Trip } from "@/lib/data";
import { findVehicle, listVehicles, recordOdometer } from "@/lib/vehicle-database";

const error = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const decode = (body: unknown) => JSON.parse(String(body)) as Trip;
const text = (value: unknown, max = 120): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const number = (value: unknown, min = 0): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= 1e9;
const image = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 1_500_000 && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(value);
const now = (timestamp = Date.now()) => new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Harare", hour: "2-digit", minute: "2-digit",
}).format(new Date(timestamp));
const auth = (request: NextRequest) => staffFor(request.cookies.get(sessionCookie)?.value);

export function GET(request: NextRequest) {
  const staff = auth(request);
  if (!staff) return error("Sign in to view trips.", 401);
  const db = database();
  const rows = staff.role === "dispatcher"
    ? db.prepare("SELECT body, driver FROM trips ORDER BY id DESC").all()
    : db.prepare("SELECT body, driver FROM trips WHERE driver = ? ORDER BY id DESC").all(staff.username);
  const drivers = staff.role === "dispatcher" ? listDrivers() : [];
  const trips = rows.map((row) => {
    const trip = decode(row.body);
    trip.driverUsername = String(row.driver);
    if (staff.role === "driver" && trip.status === "Scheduled") {
      trip.startOdo = Math.max(trip.startOdo, findVehicle(trip.truck)?.odometer ?? 0);
    }
    return trip;
  });
  const vehicles = staff.role === "dispatcher" ? listVehicles() : [];
  const value = db.prepare("SELECT value FROM settings WHERE name = 'zigRate'").get()?.value;
  const zigRate = typeof value === "number" ? value : null;
  return NextResponse.json({ staff, trips, drivers, vehicles, zigRate }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

function driverAccount(username: string) {
  return database().prepare("SELECT name FROM staff WHERE username = ? AND role = 'driver' AND NOT EXISTS (SELECT 1 FROM disabled_drivers WHERE username = staff.username)").get(username);
}

function create(staff: Staff, input: Record<string, unknown>) {
  if (staff.role !== "dispatcher") return error("Dispatcher access required.", 403);
  const { from, to, client, cargo, tons, truck, driver, freightUsd, floatUsd, leaves, dueBy } = input;
  const vehicle = typeof truck === "string" ? findVehicle(truck) : undefined;
  if (!vehicle || !text(driver, 64) || !text(from) || !text(to) || !text(client) || !text(cargo) ||
      !text(leaves) || !text(dueBy) || !number(tons, 0.01) || !number(freightUsd, 0.01) || !number(floatUsd)) {
    return error("Enter a valid load, schedule, freight amount, truck and driver.");
  }
  const db = database();
  const assigned = driverAccount(driver);
  if (!assigned) return error("Select an enabled driver account.");
  const id = String(db.prepare("SELECT COALESCE(MAX(id), 0) + 1 AS id FROM trips").get()?.id).padStart(4, "0");
  const tracking = token();
  const trip: Trip = {
    id, tracking, trackingExpiresAt: trackingExpiry(), from: from.trim(), to: to.trim(), client: client.trim(), cargo: cargo.trim(),
    tons, truck: vehicle.plate, driver: String(assigned.name), driverUsername: driver, freightUsd, floatUsd,
    leaves: leaves.trim(), dueBy: dueBy.trim(), startOdo: vehicle.odometer, tankLitres: vehicle.tankLitres,
    status: "Scheduled", expenses: [], seen: "Leaves " + leaves.trim(),
  };
  db.prepare("INSERT INTO trips VALUES (?, ?, ?, ?)").run(Number(id), driver, tracking, JSON.stringify(trip));
  return NextResponse.json(trip, { status: 201 });
}

function update(staff: Staff, input: Record<string, unknown>) {
  const { action, id, odometer, expense, pod } = input;
  const recordedAt = input.operation && typeof input.recordedAt === "number" &&
    input.recordedAt > Date.now() - 30 * 86_400_000 && input.recordedAt <= Date.now() + 300_000 ? input.recordedAt : undefined;
  if (typeof id !== "string" || !/^\d{4,12}$/.test(id)) return error("Trip not found.", 404);
  const db = database();
  const row = db.prepare("SELECT body, driver FROM trips WHERE id = ?").get(Number(id));
  if (!row || (staff.role === "driver" && row.driver !== staff.username)) return error("Trip not found.", 404);
  const trip = decode(row.body);
  trip.driverUsername = String(row.driver);

  if (action === "rotateTracking" || action === "revokeTracking") {
    if (staff.role !== "dispatcher") return error("Dispatcher access required.", 403);
    if (input.expectedTracking !== trip.tracking || input.expectedExpiry !== trip.trackingExpiresAt) {
      return error("The tracking link changed. Review its current status and try again.", 409);
    }
    if (action === "rotateTracking") {
      trip.tracking = token();
      trip.trackingExpiresAt = trackingExpiry();
    } else {
      trip.trackingExpiresAt = 0;
    }
    db.prepare("UPDATE trips SET tracking = ?, body = ? WHERE id = ?").run(trip.tracking, JSON.stringify(trip), Number(id));
    return NextResponse.json(trip);
  }

  if (action === "reassign") {
    if (staff.role !== "dispatcher") return error("Dispatcher access required.", 403);
    if (trip.status !== "Scheduled") return error("Only scheduled trips can be reassigned.", 409);
    if (input.expectedDriver !== row.driver) return error("The assigned driver has changed. Check the current assignment and try again.", 409);
    if (!text(input.driver, 64)) return error("Select an enabled driver account.");
    const assigned = driverAccount(input.driver);
    if (!assigned) return error("Select an enabled driver account.");
    trip.driver = String(assigned.name);
    trip.driverUsername = input.driver;
    db.prepare("UPDATE trips SET driver = ?, body = ? WHERE id = ?").run(input.driver, JSON.stringify(trip), Number(id));
    return NextResponse.json(trip);
  }

  if (action === "close") {
    if (staff.role !== "dispatcher") return error("Dispatcher access required.", 403);
    if (trip.status !== "Delivered") return error("Only a delivered trip can be closed.", 409);
    const minimum = Math.max(trip.startOdo, ...trip.expenses.map((entry) => entry.odometer ?? 0));
    if (odometer !== undefined && (!number(odometer, minimum) || !Number.isInteger(odometer))) return error("The closing reading must be at or above the last trip odometer.");
    if (odometer !== undefined) recordOdometer(trip.truck, odometer);
    trip.status = "Closed";
    trip.closingOdo = odometer;
    trip.expenses = trip.expenses.map((entry) => entry.check === "pending" ? { ...entry, check: "matches" } : entry);
    trip.seen = "Closed " + now();
  } else {
    if (staff.role !== "driver") return error("Driver access required.", 403);
    if (action === "start") {
      if (trip.status !== "Scheduled") return error("Only a scheduled trip can be started.", 409);
      const minimum = Math.max(trip.startOdo, findVehicle(trip.truck)?.odometer ?? 0);
      if (!number(odometer, minimum) || !Number.isInteger(odometer)) return error("Enter a starting odometer of at least " + minimum + " km.");
      const busy = db.prepare(`
        SELECT 1 FROM trips WHERE json_extract(body, '$.status') = 'In transit'
          AND (driver = ? OR json_extract(body, '$.truck') = ?)
      `).get(staff.username, trip.truck);
      if (busy) return error("The driver or truck is already on a trip.", 409);
      trip.status = "In transit";
      trip.startOdo = odometer;
      recordOdometer(trip.truck, odometer);
      trip.departedAt = now();
    } else {
      if (trip.status !== "In transit") return error("The trip must be in transit.", 409);
      if (action === "expense" && expense && typeof expense === "object") {
        const entry = expense as Expense;
        if (!["FUEL", "TOLL", "ALLOWANCE", "REPAIR"].includes(entry.kind) || !number(entry.amountUsd, 0.01) ||
            (entry.photo !== undefined && !image(entry.photo))) return error("Enter a valid expense.");
        const tank = trip.tankLitres;
        if (entry.kind === "FUEL" && (!number(entry.litres, 0.01) || (tank && entry.litres > tank) ||
            (!number(entry.odometer, trip.startOdo) || !Number.isInteger(entry.odometer)))) return error("Enter valid fuel and odometer readings.");
        if (entry.kind === "FUEL" && entry.odometer !== undefined) recordOdometer(trip.truck, entry.odometer);
        trip.expenses.push({
          id: token(), kind: entry.kind, amountUsd: entry.amountUsd, at: now(recordedAt), synced: true, check: "pending",
          photo: entry.photo, photoKb: number(entry.photoKb) ? entry.photoKb : undefined,
          litres: entry.kind === "FUEL" ? entry.litres : undefined,
          odometer: entry.kind === "FUEL" ? entry.odometer : undefined,
        });
      } else if (action === "deliver" && pod && typeof pod === "object") {
        const proof = pod as Pod;
        if (!text(proof.receivedBy) || !["All good", "Short", "Damaged"].includes(proof.condition) ||
            !image(proof.signature) || (proof.photo !== undefined && !image(proof.photo))) {
          return error("Enter the receiver's name, condition and signature.");
        }
        trip.status = "Delivered";
        trip.pod = {
          receivedBy: proof.receivedBy.trim(), condition: proof.condition, signature: proof.signature,
          photo: proof.photo, photoKb: number(proof.photoKb) ? proof.photoKb : undefined, at: now(recordedAt), synced: true,
        };
      } else {
        return error("Unknown action.");
      }
    }
    trip.seen = now();
  }

  db.prepare("UPDATE trips SET body = ? WHERE id = ?").run(JSON.stringify(trip), Number(id));
  return NextResponse.json(trip);
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return error("Request origin rejected.", 403);
  const raw = await request.text();
  if (raw.length > 3_100_000) return error("The upload is too large.", 413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return error("Invalid request.");
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) return error("Invalid request.");
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const staff = auth(request);
    const result = !staff ? error("Sign in to update trips.", 401)
      : input.operation !== undefined ? applyDriverOperation(staff, input, raw)
      : input.action === "create" ? create(staff, input) : update(staff, input);
    db.exec("COMMIT");
    return result;
  } catch (cause) {
    db.exec("ROLLBACK");
    throw cause;
  }
}

function applyDriverOperation(staff: Staff, input: Record<string, unknown>, raw: string) {
  const { operation, queuedBy, id, action } = input;
  if (staff.role !== "driver" || queuedBy !== staff.username) return error("Log in as the driver who saved this entry.", 403);
  if (typeof operation !== "string" || !/^[0-9a-f]{32}$/.test(operation) ||
      typeof id !== "string" || !/^\d{4,12}$/.test(id) || (action !== "expense" && action !== "deliver")) {
    return error("Invalid offline entry.");
  }

  const db = database();
  const hash = createHash("sha256").update(raw).digest("hex");
  const previous = db.prepare("SELECT trip_id, payload_hash FROM driver_operations WHERE owner = ? AND operation = ?")
    .get(staff.username, operation);
  if (previous) {
    if (previous.trip_id !== Number(id) || previous.payload_hash !== hash) return error("This entry conflicts with a previously synced entry.", 409);
    const trip = db.prepare("SELECT body FROM trips WHERE id = ? AND driver = ?").get(Number(id), staff.username);
    return trip ? NextResponse.json(decode(trip.body)) : error("Trip not found.", 404);
  }

  const result = update(staff, input);
  if (result.ok) {
    db.prepare("INSERT INTO driver_operations VALUES (?, ?, ?, ?)").run(staff.username, operation, Number(id), hash);
  }
  return result;
}
