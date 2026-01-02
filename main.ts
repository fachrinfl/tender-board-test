export type PhoneSeries = "Jaguar" | "Leopard" | "Lion";

export type ServiceLogEntry = {
  customerName: string;
  phone: PhoneSeries;
  phoneRepairedBy: string;
};

export type SleepFn = (seconds: number) => Promise<void>;

export const defaultSleep: SleepFn = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PHONE_SERIES: PhoneSeries[] = ["Jaguar", "Leopard", "Lion"];

export function pickPhoneSeries(rng: () => number): PhoneSeries {
  const index = Math.floor(rng() * PHONE_SERIES.length);
  return PHONE_SERIES[index];
}

export class Technician {
  private _name: string;
  private _averageRepairTime: number;

  constructor(name: string, averageRepairTime: number) {
    this._name = name;
    this._averageRepairTime = averageRepairTime;
  }

  public set name(name: string) {
    this._name = name;
  }

  public get name() {
    return this._name;
  }

  public set averageRepairTime(averageRepairTime: number) {
    this._averageRepairTime = averageRepairTime;
  }

  public get averageRepairTime() {
    return this._averageRepairTime;
  }

  public async repairing(
    customer: Customer,
    sleep: SleepFn = defaultSleep
  ): Promise<Customer> {
    await sleep(this._averageRepairTime);
    return customer;
  }
}

export class Customer {
  private _name: string;
  private _phoneSeries: PhoneSeries;

  constructor(name: string, phoneSeries: PhoneSeries) {
    this._name = name;
    this._phoneSeries = phoneSeries;
  }

  public set name(name: string) {
    this._name = name;
  }

  public get name() {
    return this._name;
  }

  public set phoneSeries(phoneSeries: PhoneSeries) {
    this._phoneSeries = phoneSeries;
  }

  public get phoneSeries() {
    return this._phoneSeries;
  }
}

export class ServiceCenter {
  private _name: string;
  private _address: string;
  private _technicians: Technician[];
  private _customers: Customer[];
  private _serviceLog: ServiceLogEntry[] = [];

  constructor(
    name: string,
    address: string,
    technicians: Technician[],
    customers: Customer[]
  ) {
    this._name = name;
    this._address = address;
    this._technicians = technicians;
    this._customers = customers;
  }

  public get name() {
    return this._name;
  }

  public get serviceLog(): ServiceLogEntry[] {
    return this._serviceLog;
  }

  public async startOperating(
    sleep: SleepFn = defaultSleep
  ): Promise<ServiceLogEntry[]> {
    const queue: Customer[] = [...this._customers];
    this._serviceLog = [];

    const work = async (technician: Technician): Promise<void> => {
      const customer = queue.shift();
      if (!customer) return;

      console.log(
        `>> Technician ${technician.name} is repairing ${customer.name}'s phone. Customer phone is ${customer.phoneSeries} series <<`
      );

      await technician.repairing(customer, sleep);

      console.log(
        `\tREPAIRING DONE: ${technician.name} FIXED ${customer.name}'s phone!`
      );

      this._serviceLog.push({
        customerName: customer.name,
        phone: customer.phoneSeries,
        phoneRepairedBy: technician.name,
      });

      if (queue.length > 0) {
        console.log(`${technician.name} available, call another customer...`);
      }

      await work(technician);
    };

    await Promise.all(this._technicians.map((tech) => work(tech)));

    console.log("\nService Center Log for today:");
    console.table(this._serviceLog);

    return this._serviceLog;
  }
}

export function generateCustomers(count: number, seed: number): Customer[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, index) => {
    const phoneSeries = pickPhoneSeries(rng);
    return new Customer(`Customer ${index}`, phoneSeries);
  });
}

export async function runCli(seed: number = 12345): Promise<void> {
  const dalton = new Technician("Dalton", 15);
  const wapol = new Technician("Wapol", 25);
  const technicians = [dalton, wapol];

  const customers = generateCustomers(10, seed);

  const serviceCenter = new ServiceCenter(
    "First SC",
    "Long Ring Long Land Street",
    technicians,
    customers
  );

  console.log("Customer on queue:");
  console.table(
    customers.map((c) => ({ customerName: c.name, phone: c.phoneSeries }))
  );
  console.log("\n");

  console.log(`${serviceCenter.name} start operating today:`);

  const startTime = Date.now();
  await serviceCenter.startOperating();
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log(`\nDone in ${elapsed}s.`);
}

const isMainModule =
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("main.js") || process.argv[1].endsWith("main.ts"));

if (isMainModule) {
  runCli().catch((err) => console.error(err));
}
