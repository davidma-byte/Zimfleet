import { NextRequest, NextResponse } from "next/server";
import { sessionCookie, staffFor } from "@/lib/database";
import { database } from "@/lib/sqlite";
import { isSameOrigin } from "@/lib/origin";
import { createVehicle, findVehicle, updateVehicle } from "@/lib/vehicle-database";

const error = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const odometerValue = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000;
const validDate = (value: unknown): value is string | null => {
  if (value === null) return true;
  if (typeof value !== "string" || !/^[12]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return error("Request origin rejected.", 403);
  const staff = await staffFor(request.cookies.get(sessionCookie)?.value);
  if (!staff) return error("Log in to manage vehicles.", 401);
  if (staff.role !== "dispatcher") return error("Only dispatchers can manage vehicles.", 403);
  const body = await request.json().catch(() => null);
  if (!body || (body.action !== "add" && body.action !== "edit")) return error("Invalid vehicle request.");

  const plate = typeof body.plate === "string" ? body.plate.trim().toUpperCase().replace(/\s+/g, " ") : "";
  const model = typeof body.model === "string" ? body.model.trim() : "";
  const { tankLitres, odometer, serviceOdometer, licence, fitness, insurance } = body;
  if (!/^[A-Z0-9][A-Z0-9 -]{1,19}$/.test(plate) || !model || model.length > 100) return error("Enter a valid registration plate and vehicle model.");
  if (typeof tankLitres !== "number" || !Number.isFinite(tankLitres) || tankLitres < 1 || tankLitres > 20_000 ||
      !odometerValue(odometer) || (serviceOdometer !== null && !odometerValue(serviceOdometer))) {
    return error("Enter a valid tank capacity, odometer and service reading.");
  }
  if (!validDate(licence) || !validDate(fitness) || !validDate(insurance)) return error("Enter valid expiry dates.");
  const vehicle = { plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance };
  if (body.action === "add") {
    if (!await createVehicle(vehicle)) return error("A vehicle with this registration plate already exists.", 409);
    return NextResponse.json(vehicle, { status: 201 });
  }
  if (!await updateVehicle(vehicle)) {
    if (!await findVehicle(await database(), plate)) return error("Vehicle not found.", 404);
    return error("Enter an odometer reading at or above the vehicle’s latest reading.", 409);
  }
  return NextResponse.json(vehicle);
}
