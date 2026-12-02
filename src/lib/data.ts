// Sample data for the ZimFleet demo. Every name, plate and amount here is made up.

export type Currency = "USD" | "ZiG";
export type ExpenseKind = "FUEL" | "TOLL" | "ALLOWANCE" | "REPAIR";
export type TripStatus = "Scheduled" | "In transit" | "Delivered" | "Closed";
export type Condition = "All good" | "Short" | "Damaged";

// Shown at the top of the client tracking page. Change this to the prospect's company name before a demo.
export const OPERATOR_NAME = "Your Company Name";

// Demo exchange rate. In the real product each company sets its own daily rate.
export const DEMO_ZIG_RATE = 26;

export type Expense = {
  id: string;
  kind: ExpenseKind;
  amountUsd: number;
  litres?: number;
  odometer?: number;
  at: string; // HH:MM
  check: "matches" | "fixed" | "pending";
  synced: boolean;
  photo?: string; // small thumbnail data URL
  photoKb?: number;
};

export type Pod = {
  receivedBy: string;
  condition: Condition;
  at: string;
  signature?: string; // data URL
  photo?: string; // small thumbnail data URL
  photoKb?: number;
  synced: boolean;
};

export type Trip = {
  id: string;
  from: string;
  to: string;
  client: string;
  cargo: string;
  tons: number;
  truck: string;
  driver: string;
  freightUsd: number;
  floatUsd: number;
  status: TripStatus;
  leaves: string;
  dueBy: string;
  startOdo: number;
  departedAt?: string;
  expenses: Expense[];
  pod?: Pod;
  seen: string;
  seenAlert?: boolean;
  fuelFlag?: string;
  closingOdo?: number;
};

export type Truck = {
  plate: string;
  model: string;
  tankLitres: number;
  odometer: number;
  docs: { doc: string; daysLeft: number }[];
  serviceInKm: number;
};

export const FLEET: Truck[] = [
  {
    plate: "ABX 4120",
    model: "15 t flatbed",
    tankLitres: 400,
    odometer: 84210,
    docs: [
      { doc: "ZINARA licence", daysLeft: 3 },
      { doc: "VID certificate of fitness", daysLeft: 120 },
      { doc: "Goods-in-transit insurance", daysLeft: 88 },
    ],
    serviceInKm: 2300,
  },
  {
    plate: "AEC 7731",
    model: "10 t rigid",
    tankLitres: 300,
    odometer: 152340,
    docs: [
      { doc: "ZINARA licence", daysLeft: 201 },
      { doc: "VID certificate of fitness", daysLeft: 14 },
      { doc: "Goods-in-transit insurance", daysLeft: 150 },
    ],
    serviceInKm: 1800,
  },
  {
    plate: "AFG 2208",
    model: "Horse and trailer",
    tankLitres: 600,
    odometer: 301775,
    docs: [
      { doc: "ZINARA licence", daysLeft: 95 },
      { doc: "VID certificate of fitness", daysLeft: 210 },
      { doc: "Goods-in-transit insurance", daysLeft: 30 },
    ],
    serviceInKm: 5200,
  },
  {
    plate: "ACN 5590",
    model: "8 t rigid",
    tankLitres: 250,
    odometer: 98420,
    docs: [
      { doc: "ZINARA licence", daysLeft: 160 },
      { doc: "VID certificate of fitness", daysLeft: 175 },
      { doc: "Goods-in-transit insurance", daysLeft: 240 },
    ],
    serviceInKm: 420,
  },
  {
    plate: "ABT 1186",
    model: "5 t van",
    tankLitres: 120,
    odometer: 61200,
    docs: [
      { doc: "ZINARA licence", daysLeft: 300 },
      { doc: "VID certificate of fitness", daysLeft: 280 },
      { doc: "Goods-in-transit insurance", daysLeft: 330 },
    ],
    serviceInKm: 3900,
  },
];

export const DRIVERS = ["T. Moyo", "P. Dube", "K. Sibanda", "L. Phiri", "S. Mlambo"];
export const CLIENTS = ["AgriMart", "BuildRight Hardware", "Fresh Valley Foods", "Highveld Distributors"];

export const DRIVER_NAME = "T. Moyo"; // who is "logged in" on the driver phone

// A tiny stand-in receipt picture for the sample trips (real receipts are photos taken by the driver).
const sampleReceipt = (title: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#f1eee5"/><rect x="34" y="12" width="92" height="136" fill="#fff" stroke="#cfcabd"/><text x="80" y="34" font-family="sans-serif" font-size="10" font-weight="700" text-anchor="middle" fill="#15181e">${title}</text><g stroke="#cfcabd" stroke-width="3"><path d="M46 52h68M46 66h50M46 80h60M46 94h40"/></g><path d="M46 118h68" stroke="#15181e" stroke-width="3"/></svg>`,
  );

export const SEED_TRIPS: Trip[] = [
  {
    id: "0412",
    from: "Harare",
    to: "Chinhoyi",
    client: "AgriMart",
    cargo: "Fertilizer",
    tons: 15,
    truck: "ABX 4120",
    driver: "T. Moyo",
    freightUsd: 450,
    floatUsd: 120,
    status: "In transit",
    leaves: "06:30",
    dueBy: "09:30",
    startOdo: 84210,
    departedAt: "06:40",
    expenses: [
      { id: "e1", kind: "FUEL", amountUsd: 60, litres: 60, odometer: 84262, at: "07:15", check: "matches", synced: true, photo: sampleReceipt("FUEL SLIP"), photoKb: 180 },
      { id: "e2", kind: "TOLL", amountUsd: 15, at: "07:52", check: "matches", synced: true, photo: sampleReceipt("TOLL RECEIPT"), photoKb: 180 },
      { id: "e3", kind: "ALLOWANCE", amountUsd: 40, at: "06:40", check: "fixed", synced: true },
    ],
    seen: "Synced 2 min ago",
  },
  {
    id: "0413",
    from: "Harare",
    to: "Mutare",
    client: "BuildRight Hardware",
    cargo: "Cement",
    tons: 10,
    truck: "AEC 7731",
    driver: "P. Dube",
    freightUsd: 620,
    floatUsd: 150,
    status: "In transit",
    leaves: "07:00",
    dueBy: "13:10",
    startOdo: 152340,
    departedAt: "07:05",
    expenses: [
      { id: "e1", kind: "FUEL", amountUsd: 85, litres: 85, odometer: 152400, at: "08:10", check: "matches", synced: true, photo: sampleReceipt("FUEL SLIP"), photoKb: 180 },
      { id: "e2", kind: "ALLOWANCE", amountUsd: 40, at: "07:05", check: "fixed", synced: true },
    ],
    seen: "Synced 6 min ago",
  },
  {
    id: "0414",
    from: "Harare",
    to: "Beitbridge",
    client: "Highveld Distributors",
    cargo: "Packaged goods",
    tons: 28,
    truck: "AFG 2208",
    driver: "K. Sibanda",
    freightUsd: 1850,
    floatUsd: 280,
    status: "In transit",
    leaves: "18:00 yesterday",
    dueBy: "06:00 tomorrow",
    startOdo: 301775,
    departedAt: "18:10 yesterday",
    expenses: [
      { id: "e1", kind: "FUEL", amountUsd: 210, litres: 210, odometer: 302100, at: "22:30", check: "matches", synced: true, photo: sampleReceipt("FUEL SLIP"), photoKb: 180 },
      { id: "e2", kind: "TOLL", amountUsd: 30, at: "20:15", check: "matches", synced: true, photo: sampleReceipt("TOLL RECEIPT"), photoKb: 180 },
      { id: "e3", kind: "ALLOWANCE", amountUsd: 60, at: "18:10", check: "fixed", synced: true },
    ],
    seen: "No signal for 3 h",
    seenAlert: true,
  },
  {
    id: "0415",
    from: "Bulawayo",
    to: "Harare",
    client: "Fresh Valley Foods",
    cargo: "Fresh produce",
    tons: 8,
    truck: "ACN 5590",
    driver: "L. Phiri",
    freightUsd: 540,
    floatUsd: 130,
    status: "Scheduled",
    leaves: "14:00",
    dueBy: "tomorrow 02:00",
    startOdo: 98420,
    expenses: [],
    seen: "Leaves 14:00",
  },
  {
    id: "0409",
    from: "Harare",
    to: "Chirundu",
    client: "Fresh Valley Foods",
    cargo: "Packaged goods",
    tons: 5,
    truck: "ABT 1186",
    driver: "S. Mlambo",
    freightUsd: 380,
    floatUsd: 110,
    status: "Closed",
    leaves: "03:30",
    dueBy: "07:30",
    startOdo: 61200,
    departedAt: "03:35",
    closingOdo: 61565,
    expenses: [
      { id: "e1", kind: "FUEL", amountUsd: 78, litres: 78, odometer: 61400, at: "05:10", check: "pending", synced: true, photo: sampleReceipt("FUEL SLIP"), photoKb: 180 },
      { id: "e2", kind: "TOLL", amountUsd: 20, at: "05:50", check: "matches", synced: true, photo: sampleReceipt("TOLL RECEIPT"), photoKb: 180 },
      { id: "e3", kind: "ALLOWANCE", amountUsd: 40, at: "03:35", check: "fixed", synced: true },
    ],
    pod: { receivedBy: "M. Banda, warehouse", condition: "All good", at: "07:48", synced: true },
    seen: "Closed 08:12",
    fuelFlag: "Used 18% more diesel than this route usually does. Check the receipts.",
  },
];

export const kindLabel: Record<ExpenseKind, string> = {
  FUEL: "Diesel",
  TOLL: "ZINARA toll",
  ALLOWANCE: "Driver allowance",
  REPAIR: "Repairs",
};
