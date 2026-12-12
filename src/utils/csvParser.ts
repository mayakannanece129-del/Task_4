import Papa from 'papaparse';
import { CityCoordinate, ColumnMapping, SalesRecord } from '../types/analytics';

export interface ParsedCsvRaw {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsvText(csvText: string): ParsedCsvRaw {
  const result = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = result.meta.fields ?? [];
  return {
    headers,
    rows: result.data ?? [],
  };
}

function findHeader(headers: string[], candidates: string[]): string {
  const lower = headers.map((h) => ({ raw: h, norm: h.toLowerCase().replace(/[^a-z0-9]/g, '') }));
  for (const candidate of candidates) {
    const exact = lower.find((h) => h.norm === candidate);
    if (exact) return exact.raw;
  }
  for (const candidate of candidates) {
    const partial = lower.find((h) => h.norm.includes(candidate));
    if (partial) return partial.raw;
  }
  return '';
}

export function detectSalesColumnMapping(headers: string[]): ColumnMapping {
  return {
    state: findHeader(headers, ['state', 'statename', 'province', 'region', 'territory']),
    city: findHeader(headers, ['city', 'cityname', 'town', 'district']),
    sales: findHeader(headers, ['sales', 'revenue', 'amount', 'totalsales', 'netsales', 'ordervalue']),
    profit: findHeader(headers, ['profit', 'netprofit', 'margin', 'earnings']),
    orderId: findHeader(headers, ['orderid', 'orderno', 'ordernumber', 'invoiceid', 'id']),
    customerId: findHeader(headers, ['customerid', 'customername', 'custid', 'clientid', 'buyerid', 'customer']),
    orderDate: findHeader(headers, ['orderdate', 'date', 'purchasedate', 'createdat', 'invoicedate']),
    category: findHeader(headers, ['category', 'productcategory', 'segment', 'department']),
    quantity: findHeader(headers, ['quantity', 'qty', 'units', 'count']),
  };
}

function parseNumeric(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val !== 'string') return 0;
  const cleaned = val.replace(/[₹$,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function buildSalesRecords(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): SalesRecord[] {
  const records: SalesRecord[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const state = mapping.state ? (row[mapping.state] ?? '').trim() : '';
    const city = mapping.city ? (row[mapping.city] ?? '').trim() : '';

    if (!state && !city) continue;

    const sales = mapping.sales ? parseNumeric(row[mapping.sales]) : 0;
    const profit = mapping.profit ? parseNumeric(row[mapping.profit]) : 0;
    const quantity = mapping.quantity ? Math.max(1, parseNumeric(row[mapping.quantity])) : 1;

    const orderId = mapping.orderId
      ? (row[mapping.orderId] ?? '').trim() || `ROW-${i + 1}`
      : `ROW-${i + 1}`;
    const customerId = mapping.customerId
      ? (row[mapping.customerId] ?? '').trim() || `CUST-${i + 1}`
      : `CUST-${i + 1}`;
    const orderDate = mapping.orderDate ? (row[mapping.orderDate] ?? '').trim() : '';
    const category = mapping.category ? (row[mapping.category] ?? '').trim() || 'General' : 'General';

    records.push({
      orderId,
      orderDate,
      customerId,
      state: state || city,
      city: city || state,
      category,
      sales,
      profit,
      quantity,
    });
  }

  return records;
}

export function parseCityCoordinatesCsv(csvText: string): CityCoordinate[] {
  const { headers, rows } = parseCsvText(csvText);
  const cityCol = findHeader(headers, ['city', 'cityname', 'name', 'location']);
  const stateCol = findHeader(headers, ['state', 'statename', 'province']);
  const latCol = findHeader(headers, ['latitude', 'lat', 'y']);
  const lonCol = findHeader(headers, ['longitude', 'lon', 'lng', 'long', 'x']);

  if (!cityCol || !latCol || !lonCol) return [];

  const coords: CityCoordinate[] = [];
  for (const row of rows) {
    const city = (row[cityCol] ?? '').trim();
    const state = stateCol ? (row[stateCol] ?? '').trim() : '';
    const latitude = parseNumeric(row[latCol]);
    const longitude = parseNumeric(row[lonCol]);
    if (city && latitude !== 0 && longitude !== 0) {
      coords.push({ city, state, latitude, longitude });
    }
  }
  return coords;
}
