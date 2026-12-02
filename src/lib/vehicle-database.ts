import { row, write, type Sql } from "./sqlite";
import type { Vehicle } from "./data";

const columns = "plate, model, tank_litres AS tankLitres, odometer, service_odometer AS serviceOdometer, licence, fitness, insurance";

export async function listVehicles(db: Sql) {
  return (await db.execute(`SELECT ${columns} FROM vehicles ORDER BY plate`)).rows as unknown as Vehicle[];
}

export async function findVehicle(db: Sql, plate: string) {
  return await row(db, `SELECT ${columns} FROM vehicles WHERE plate = ?`, plate) as unknown as Vehicle | undefined;
}

export function createVehicle(vehicle: Vehicle) {
  const { plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance } = vehicle;
  return write(async (db) => (await db.execute({
    sql: `INSERT INTO vehicles (plate, model, tank_litres, odometer, service_odometer, licence, fitness, insurance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(plate) DO NOTHING`,
    args: [plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance],
  })).rowsAffected > 0);
}

export function updateVehicle(vehicle: Vehicle) {
  const { plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance } = vehicle;
  return write(async (db) => (await db.execute({
    sql: `UPDATE vehicles SET model = ?, tank_litres = ?, odometer = ?, service_odometer = ?,
      licence = ?, fitness = ?, insurance = ? WHERE plate = ? AND odometer <= ?`,
    args: [model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance, plate, odometer],
  })).rowsAffected > 0);
}

export function recordOdometer(db: Sql, plate: string, odometer: number) {
  return db.execute({ sql: "UPDATE vehicles SET odometer = MAX(odometer, ?) WHERE plate = ?", args: [odometer, plate] });
}
