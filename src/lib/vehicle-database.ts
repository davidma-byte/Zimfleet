import { database } from "./database";
import type { Vehicle } from "./data";

const columns = "plate, model, tank_litres AS tankLitres, odometer, service_odometer AS serviceOdometer, licence, fitness, insurance";

export function listVehicles() {
  return database().prepare(`SELECT ${columns} FROM vehicles ORDER BY plate`).all() as unknown as Vehicle[];
}

export function findVehicle(plate: string) {
  return database().prepare(`SELECT ${columns} FROM vehicles WHERE plate = ?`).get(plate) as Vehicle | undefined;
}

export function createVehicle(vehicle: Vehicle) {
  const { plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance } = vehicle;
  return database().prepare(`
    INSERT INTO vehicles (plate, model, tank_litres, odometer, service_odometer, licence, fitness, insurance)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(plate) DO NOTHING
  `).run(plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance).changes > 0;
}

export function updateVehicle(vehicle: Vehicle) {
  const { plate, model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance } = vehicle;
  return database().prepare(`
    UPDATE vehicles SET model = ?, tank_litres = ?, odometer = ?, service_odometer = ?,
      licence = ?, fitness = ?, insurance = ?
    WHERE plate = ? AND odometer <= ?
  `).run(model, tankLitres, odometer, serviceOdometer, licence, fitness, insurance, plate, odometer).changes > 0;
}

export function recordOdometer(plate: string, odometer: number) {
  database().prepare("UPDATE vehicles SET odometer = MAX(odometer, ?) WHERE plate = ?").run(odometer, plate);
}
