import { jest, describe, test, expect } from '@jest/globals';
import {
  mulberry32,
  pickPhoneSeries,
  generateCustomers,
  Customer,
  Technician,
  ServiceCenter,
  PhoneSeries,
  SleepFn,
} from '../main.js';

// Immediate sleep for fast tests (no real waiting)
const immediateSleep: SleepFn = () => Promise.resolve();

describe('Seeded RNG', () => {
  test('mulberry32 produces deterministic sequence for same seed', () => {
    const rng1 = mulberry32(42);
    const rng2 = mulberry32(42);

    const sequence1 = Array.from({ length: 10 }, () => rng1());
    const sequence2 = Array.from({ length: 10 }, () => rng2());

    expect(sequence1).toEqual(sequence2);
  });

  test('different seeds produce different sequences', () => {
    const rng1 = mulberry32(42);
    const rng2 = mulberry32(99);

    const sequence1 = Array.from({ length: 5 }, () => rng1());
    const sequence2 = Array.from({ length: 5 }, () => rng2());

    expect(sequence1).not.toEqual(sequence2);
  });
});

describe('pickPhoneSeries', () => {
  test('returns valid PhoneSeries values', () => {
    const rng = mulberry32(123);
    const validSeries: PhoneSeries[] = ['Jaguar', 'Leopard', 'Lion'];

    for (let i = 0; i < 100; i++) {
      const series = pickPhoneSeries(rng);
      expect(validSeries).toContain(series);
    }
  });

  test('same seed produces same series sequence', () => {
    const rng1 = mulberry32(456);
    const rng2 = mulberry32(456);

    const series1 = Array.from({ length: 10 }, () => pickPhoneSeries(rng1));
    const series2 = Array.from({ length: 10 }, () => pickPhoneSeries(rng2));

    expect(series1).toEqual(series2);
  });
});

describe('generateCustomers', () => {
  test('generates correct number of customers', () => {
    const customers = generateCustomers(10, 12345);
    expect(customers).toHaveLength(10);
  });

  test('customers have correct names', () => {
    const customers = generateCustomers(5, 99);

    expect(customers[0].name).toBe('Customer 0');
    expect(customers[1].name).toBe('Customer 1');
    expect(customers[4].name).toBe('Customer 4');
  });

  test('all customers have valid phone series', () => {
    const validSeries: PhoneSeries[] = ['Jaguar', 'Leopard', 'Lion'];
    const customers = generateCustomers(10, 777);

    for (const customer of customers) {
      expect(validSeries).toContain(customer.phoneSeries);
    }
  });

  test('same seed produces same customer list', () => {
    const customers1 = generateCustomers(10, 12345);
    const customers2 = generateCustomers(10, 12345);

    const series1 = customers1.map((c) => c.phoneSeries);
    const series2 = customers2.map((c) => c.phoneSeries);

    expect(series1).toEqual(series2);
  });
});

describe('Technician', () => {
  test('repairing returns the customer after delay', async () => {
    const technician = new Technician('TestTech', 5);
    const customer = new Customer('TestCustomer', 'Jaguar');

    const result = await technician.repairing(customer, immediateSleep);

    expect(result).toBe(customer);
  });

  test('name getter/setter works correctly', () => {
    const technician = new Technician('Initial', 10);
    expect(technician.name).toBe('Initial');

    technician.name = 'Changed';
    expect(technician.name).toBe('Changed');
  });

  test('averageRepairTime getter/setter works correctly', () => {
    const technician = new Technician('Tech', 15);
    expect(technician.averageRepairTime).toBe(15);

    technician.averageRepairTime = 20;
    expect(technician.averageRepairTime).toBe(20);
  });
});

describe('Customer', () => {
  test('constructor sets name and phoneSeries correctly', () => {
    const customer = new Customer('John', 'Leopard');

    expect(customer.name).toBe('John');
    expect(customer.phoneSeries).toBe('Leopard');
  });

  test('setters work correctly', () => {
    const customer = new Customer('John', 'Leopard');

    customer.name = 'Jane';
    customer.phoneSeries = 'Lion';

    expect(customer.name).toBe('Jane');
    expect(customer.phoneSeries).toBe('Lion');
  });
});

describe('ServiceCenter', () => {
  test('startOperating processes all customers', async () => {
    const dalton = new Technician('Dalton', 15);
    const wapol = new Technician('Wapol', 25);
    const customers = generateCustomers(10, 12345);

    const serviceCenter = new ServiceCenter(
      'Test SC',
      'Test Address',
      [dalton, wapol],
      customers
    );

    // Suppress console output during test
    const originalLog = console.log;
    const originalTable = console.table;
    console.log = jest.fn();
    console.table = jest.fn();

    const log = await serviceCenter.startOperating(immediateSleep);

    console.log = originalLog;
    console.table = originalTable;

    expect(log).toHaveLength(10);
  });

  test('each customer appears exactly once in service log', async () => {
    const dalton = new Technician('Dalton', 15);
    const wapol = new Technician('Wapol', 25);
    const customers = generateCustomers(10, 999);

    const serviceCenter = new ServiceCenter(
      'Test SC',
      'Test Address',
      [dalton, wapol],
      customers
    );

    console.log = jest.fn();
    console.table = jest.fn();

    const log = await serviceCenter.startOperating(immediateSleep);

    const customerNames = log.map((entry) => entry.customerName);
    const uniqueNames = new Set(customerNames);

    expect(uniqueNames.size).toBe(10);
    for (let i = 0; i < 10; i++) {
      expect(customerNames).toContain(`Customer ${i}`);
    }
  });

  test('phoneRepairedBy is either Dalton or Wapol', async () => {
    const dalton = new Technician('Dalton', 15);
    const wapol = new Technician('Wapol', 25);
    const customers = generateCustomers(10, 555);

    const serviceCenter = new ServiceCenter(
      'Test SC',
      'Test Address',
      [dalton, wapol],
      customers
    );

    console.log = jest.fn();
    console.table = jest.fn();

    const log = await serviceCenter.startOperating(immediateSleep);

    for (const entry of log) {
      expect(['Dalton', 'Wapol']).toContain(entry.phoneRepairedBy);
    }
  });

  test('service log entries have correct phone series from customers', async () => {
    const dalton = new Technician('Dalton', 15);
    const wapol = new Technician('Wapol', 25);
    const customers = generateCustomers(10, 12345);

    const serviceCenter = new ServiceCenter(
      'Test SC',
      'Test Address',
      [dalton, wapol],
      customers
    );

    console.log = jest.fn();
    console.table = jest.fn();

    const log = await serviceCenter.startOperating(immediateSleep);

    // Create a map of customer name to phone series
    const customerPhoneMap = new Map(
      customers.map((c) => [c.name, c.phoneSeries])
    );

    for (const entry of log) {
      expect(entry.phone).toBe(customerPhoneMap.get(entry.customerName));
    }
  });

  test('serviceLog getter returns the log', async () => {
    const dalton = new Technician('Dalton', 15);
    const wapol = new Technician('Wapol', 25);
    const customers = generateCustomers(5, 123);

    const serviceCenter = new ServiceCenter(
      'Test SC',
      'Test Address',
      [dalton, wapol],
      customers
    );

    console.log = jest.fn();
    console.table = jest.fn();

    await serviceCenter.startOperating(immediateSleep);

    expect(serviceCenter.serviceLog).toHaveLength(5);
  });
});

