import indiaMap from '@svg-maps/india';
import usaMap from '@svg-maps/usa';
import {
  AnalysisSummary,
  CityCoordinate,
  DemandMetric,
  ExpansionRecommendation,
  GeoGranularity,
  PresenceMetric,
  QuadrantCategory,
  RegionCountry,
  RegionMetrics,
  SalesRecord,
} from '../types/analytics';

const INDIA_STATE_ALIASES: Record<string, string> = {
  'nct of delhi': 'dl',
  'new delhi': 'dl',
  delhi: 'dl',
  orissa: 'or',
  odisha: 'or',
  uttaranchal: 'ut',
  uttarakhand: 'ut',
  chattisgarh: 'ct',
  chhattisgarh: 'ct',
  pondicherry: 'py',
  puducherry: 'py',
  'jammu & kashmir': 'jk',
  'jammu and kashmir': 'jk',
  ladakh: 'jk',
  telengana: 'tg',
  telangana: 'tg',
  'andaman & nicobar': 'an',
  'andaman and nicobar islands': 'an',
  'dadra & nagar haveli': 'dn',
  'dadra and nagar haveli': 'dn',
  'daman & diu': 'dd',
  'daman and diu': 'dd',
};

const USA_ABBR_TO_ID: Record<string, string> = {
  al: 'al', alabama: 'al', ak: 'ak', alaska: 'ak', az: 'az', arizona: 'az',
  ar: 'ar', arkansas: 'ar', ca: 'ca', california: 'ca', co: 'co', colorado: 'co',
  ct: 'ct', connecticut: 'ct', de: 'de', delaware: 'de', dc: 'dc', 'district of columbia': 'dc',
  fl: 'fl', florida: 'fl', ga: 'ga', georgia: 'ga', hi: 'hi', hawaii: 'hi',
  id: 'id', idaho: 'id', il: 'il', illinois: 'il', in: 'in', indiana: 'in',
  ia: 'ia', iowa: 'ia', ks: 'ks', kansas: 'ks', ky: 'ky', kentucky: 'ky',
  la: 'la', louisiana: 'la', me: 'me', maine: 'me', md: 'md', maryland: 'md',
  ma: 'ma', massachusetts: 'ma', mi: 'mi', michigan: 'mi', mn: 'mn', minnesota: 'mn',
  ms: 'ms', mississippi: 'ms', mo: 'mo', missouri: 'mo', mt: 'mt', montana: 'mt',
  ne: 'ne', nebraska: 'ne', nv: 'nv', nevada: 'nv', nh: 'nh', 'new hampshire': 'nh',
  nj: 'nj', 'new jersey': 'nj', nm: 'nm', 'new mexico': 'nm', ny: 'ny', 'new york': 'ny',
  nc: 'nc', 'north carolina': 'nc', nd: 'nd', 'north dakota': 'nd', oh: 'oh', ohio: 'oh',
  ok: 'ok', oklahoma: 'ok', or: 'or', oregon: 'or', pa: 'pa', pennsylvania: 'pa',
  ri: 'ri', 'rhode island': 'ri', sc: 'sc', 'south carolina': 'sc', sd: 'sd', 'south dakota': 'sd',
  tn: 'tn', tennessee: 'tn', tx: 'tx', texas: 'tx', ut: 'ut', utah: 'ut',
  vt: 'vt', vermont: 'vt', va: 'va', virginia: 'va', wa: 'wa', washington: 'wa',
  wv: 'wv', 'west virginia': 'wv', wi: 'wi', wisconsin: 'wi', wy: 'wy', wyoming: 'wy',
};

export function matchIndiaSvgId(stateName: string): string | undefined {
  const norm = stateName.trim().toLowerCase();
  if (INDIA_STATE_ALIASES[norm]) return INDIA_STATE_ALIASES[norm];
  const loc = indiaMap.locations.find((l) => l.name.toLowerCase() === norm);
  return loc?.id;
}

export function matchUsaSvgId(stateName: string): string | undefined {
  const norm = stateName.trim().toLowerCase();
  if (USA_ABBR_TO_ID[norm]) return USA_ABBR_TO_ID[norm];
  const loc = usaMap.locations.find((l) => l.name.toLowerCase() === norm);
  return loc?.id;
}

export function detectCountry(records: SalesRecord[]): RegionCountry {
  let indiaHits = 0;
  let usaHits = 0;
  const sample = records.slice(0, 120);

  for (const r of sample) {
    if (matchIndiaSvgId(r.state)) indiaHits++;
    if (matchUsaSvgId(r.state)) usaHits++;
  }

  if (indiaHits >= usaHits && indiaHits > 0) return 'india';
  if (usaHits > indiaHits && usaHits > 0) return 'usa';
  return 'other';
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function parseTimestamp(dateStr: string): number | null {
  if (!dateStr) return null;
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) return parsed;
  // Support DD/MM/YYYY or DD-MM-YYYY
  const m = dateStr.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(year, month, day).getTime();
    return Number.isNaN(d) ? null : d;
  }
  return null;
}

export function formatCurrency(value: number, symbol: string, compact = false): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (compact) {
    if (symbol === '₹') {
      if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
      if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
      if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
    } else {
      if (abs >= 1e6) return `${sign}${symbol}${(abs / 1e6).toFixed(2)}M`;
      if (abs >= 1e3) return `${sign}${symbol}${(abs / 1e3).toFixed(1)}K`;
    }
  }
  return `${sign}${symbol}${Math.round(abs).toLocaleString(symbol === '₹' ? 'en-IN' : 'en-US')}`;
}

export function formatPercent(value: number | null, showSign = false): string {
  if (value === null || Number.isNaN(value)) return 'N/A';
  const sign = showSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function computeRegionalAnalysis(
  records: SalesRecord[],
  coordinates: CityCoordinate[],
  granularity: GeoGranularity,
  demandMetric: DemandMetric,
  presenceMetric: PresenceMetric,
  customDemandThreshold?: number | null,
  customPresenceThreshold?: number | null
): AnalysisSummary {
  const country = detectCountry(records);
  const currencySymbol = country === 'india' ? '₹' : '$';

  // Determine temporal midpoint for H1 vs H2 growth computation
  const timestamps: number[] = [];
  for (const r of records) {
    const ts = parseTimestamp(r.orderDate);
    if (ts !== null) timestamps.push(ts);
  }
  timestamps.sort((a, b) => a - b);
  const hasDateGrowth = timestamps.length >= 6 && timestamps[timestamps.length - 1] > timestamps[0];
  const minTs = timestamps[0] ?? 0;
  const maxTs = timestamps[timestamps.length - 1] ?? 0;
  const midTs = minTs + (maxTs - minTs) / 2;

  const dateRangeLabel = hasDateGrowth
    ? `${new Date(minTs).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} – ${new Date(maxTs).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
    : 'Single period snapshot';

  // Build coordinate lookup
  const coordMap = new Map<string, CityCoordinate>();
  for (const c of coordinates) {
    coordMap.set(`${c.city.toLowerCase()}|${c.state.toLowerCase()}`, c);
    if (!coordMap.has(c.city.toLowerCase())) {
      coordMap.set(c.city.toLowerCase(), c);
    }
  }

  interface Bucket {
    key: string;
    name: string;
    state: string;
    city?: string;
    sales: number;
    profit: number;
    quantity: number;
    orders: Set<string>;
    customers: Set<string>;
    h1Sales: number;
    h2Sales: number;
    categorySales: Map<string, number>;
  }

  const buckets = new Map<string, Bucket>();
  const globalOrders = new Set<string>();
  const globalCustomers = new Set<string>();

  for (const r of records) {
    globalOrders.add(r.orderId);
    globalCustomers.add(r.customerId);

    const key = granularity === 'state' ? r.state.trim() : `${r.city.trim()}, ${r.state.trim()}`;
    const name = granularity === 'state' ? r.state.trim() : r.city.trim();

    let b = buckets.get(key);
    if (!b) {
      b = {
        key,
        name,
        state: r.state.trim(),
        city: granularity === 'city' ? r.city.trim() : undefined,
        sales: 0,
        profit: 0,
        quantity: 0,
        orders: new Set(),
        customers: new Set(),
        h1Sales: 0,
        h2Sales: 0,
        categorySales: new Map(),
      };
      buckets.set(key, b);
    }

    b.sales += r.sales;
    b.profit += r.profit;
    b.quantity += r.quantity;
    b.orders.add(r.orderId);
    b.customers.add(r.customerId);

    const ts = parseTimestamp(r.orderDate);
    if (hasDateGrowth && ts !== null) {
      if (ts <= midTs) b.h1Sales += r.sales;
      else b.h2Sales += r.sales;
    }

    b.categorySales.set(r.category, (b.categorySales.get(r.category) ?? 0) + r.sales);
  }

  // Average coordinates per state for state-level markers if needed
  const rawRegions: Omit<RegionMetrics, 'quadrant' | 'opportunityScore'>[] = [];
  let missingCoordCities = 0;

  for (const b of buckets.values()) {
    const orderCount = b.orders.size;
    const customerCount = b.customers.size;
    const salesPerCustomer = customerCount > 0 ? b.sales / customerCount : 0;
    const avgOrderValue = orderCount > 0 ? b.sales / orderCount : 0;
    const profitMargin = b.sales !== 0 ? (b.profit / b.sales) * 100 : 0;

    let salesGrowth: number | null = null;
    if (hasDateGrowth && b.h1Sales > 0) {
      salesGrowth = ((b.h2Sales - b.h1Sales) / b.h1Sales) * 100;
    } else if (hasDateGrowth && b.h2Sales > 0) {
      salesGrowth = 100;
    }

    let topCategory = 'General';
    let topCatVal = -Infinity;
    for (const [cat, val] of b.categorySales.entries()) {
      if (val > topCatVal) {
        topCatVal = val;
        topCategory = cat;
      }
    }

    let coord: CityCoordinate | undefined;
    if (granularity === 'city' && b.city) {
      coord =
        coordMap.get(`${b.city.toLowerCase()}|${b.state.toLowerCase()}`) ??
        coordMap.get(b.city.toLowerCase());
      if (!coord) missingCoordCities++;
    } else {
      const stateCoords = coordinates.filter(
        (c) => c.state.toLowerCase() === b.state.toLowerCase()
      );
      if (stateCoords.length > 0) {
        coord = stateCoords[0];
      }
    }

    const svgId =
      country === 'india'
        ? matchIndiaSvgId(b.state)
        : country === 'usa'
          ? matchUsaSvgId(b.state)
          : undefined;

    const demandValue =
      demandMetric === 'salesGrowth' && salesGrowth !== null
        ? salesGrowth
        : salesPerCustomer;

    const presenceValue =
      presenceMetric === 'orders' ? orderCount : customerCount;

    rawRegions.push({
      key: b.key,
      name: b.name,
      state: b.state,
      city: b.city,
      svgId,
      latitude: coord?.latitude,
      longitude: coord?.longitude,
      sales: b.sales,
      profit: b.profit,
      profitMargin,
      orders: orderCount,
      customers: customerCount,
      quantity: b.quantity,
      salesPerCustomer,
      avgOrderValue,
      h1Sales: b.h1Sales,
      h2Sales: b.h2Sales,
      salesGrowth,
      demandValue,
      presenceValue,
      topCategory,
    });
  }

  const demandThreshold =
    customDemandThreshold !== undefined && customDemandThreshold !== null
      ? customDemandThreshold
      : median(rawRegions.map((r) => r.demandValue));

  const presenceThreshold =
    customPresenceThreshold !== undefined && customPresenceThreshold !== null
      ? customPresenceThreshold
      : median(rawRegions.map((r) => r.presenceValue));

  const maxDemand = Math.max(...rawRegions.map((r) => r.demandValue), 1);
  const maxPresence = Math.max(...rawRegions.map((r) => r.presenceValue), 1);

  const regions: RegionMetrics[] = rawRegions.map((r) => {
    const highDemand = r.demandValue >= demandThreshold;
    const highPresence = r.presenceValue >= presenceThreshold;

    let quadrant: QuadrantCategory;
    if (highDemand && !highPresence) quadrant = 'expand';
    else if (highDemand && highPresence) quadrant = 'core';
    else if (!highDemand && highPresence) quadrant = 'saturated';
    else quadrant = 'avoid';

    // Opportunity score balances demand excess above threshold, presence headroom, and healthy margin
    const normDemand = r.demandValue / maxDemand;
    const normPresenceGap = 1 - r.presenceValue / maxPresence;
    const marginFactor = r.profitMargin > 0 ? 1 + Math.min(r.profitMargin, 30) / 100 : 0.4;
    const opportunityScore = (normDemand * 0.6 + normPresenceGap * 0.4) * marginFactor * 100;

    return {
      ...r,
      quadrant,
      opportunityScore,
    };
  });

  regions.sort((a, b) => b.sales - a.sales);

  // Recommend 3 areas for expansion: High Demand + Low Presence + Positive Margin first
  const expandCandidates = [...regions]
    .filter((r) => r.quadrant === 'expand' && r.profit > 0)
    .sort((a, b) => b.opportunityScore - a.opportunityScore);

  const expandFallback = [...regions]
    .filter((r) => !expandCandidates.some((c) => c.key === r.key) && r.profit > 0)
    .sort((a, b) => b.opportunityScore - a.opportunityScore);

  const topExpand = [...expandCandidates, ...expandFallback].slice(0, 3);

  const expandRecommendations: ExpansionRecommendation[] = topExpand.map((region, idx) => ({
    region,
    type: 'expand',
    rank: idx + 1,
    headline: `High-yield expansion opportunity in ${region.name}`,
    rationale: `${formatCurrency(region.salesPerCustomer, currencySymbol)} sales/customer (${
      region.salesGrowth !== null ? `${formatPercent(region.salesGrowth, true)} H2 growth, ` : ''
    }${region.profitMargin.toFixed(1)}% margin) achieved with only ${region.customers} active customers.`,
  }));

  // Recommend 2 areas to avoid: Negative/lowest profit margin and weak demand or declining growth
  const avoidCandidates = [...regions]
    .filter((r) => !topExpand.some((e) => e.key === r.key))
    .sort((a, b) => {
      const aNeg = a.profit < 0 ? -1 : 0;
      const bNeg = b.profit < 0 ? -1 : 0;
      if (aNeg !== bNeg) return aNeg - bNeg;
      const aScore = a.profitMargin + (a.salesGrowth ?? 0) * 0.35 + (a.salesPerCustomer / maxDemand) * 10;
      const bScore = b.profitMargin + (b.salesGrowth ?? 0) * 0.35 + (b.salesPerCustomer / maxDemand) * 10;
      return aScore - bScore;
    })
    .slice(0, 2);

  const avoidRecommendations: ExpansionRecommendation[] = avoidCandidates.map((region, idx) => ({
    region,
    type: 'avoid',
    rank: idx + 1,
    headline:
      region.profit < 0
        ? `Unprofitable unit economics in ${region.name}`
        : `Weak demand & compressed margin in ${region.name}`,
    rationale: `${region.profit < 0 ? 'Net loss of ' : 'Thin profit of '}${formatCurrency(
      region.profit,
      currencySymbol
    )} (${region.profitMargin.toFixed(1)}% margin) with ${formatCurrency(
      region.salesPerCustomer,
      currencySymbol
    )} sales/customer${
      region.salesGrowth !== null ? ` and ${formatPercent(region.salesGrowth, true)} H2 momentum` : ''
    }.`,
  }));

  const totalSales = regions.reduce((acc, r) => acc + r.sales, 0);
  const totalProfit = regions.reduce((acc, r) => acc + r.profit, 0);
  const overallMargin = totalSales !== 0 ? (totalProfit / totalSales) * 100 : 0;

  const lowSampleRegions = regions.filter((r) => r.customers < 10);

  return {
    country,
    currencySymbol,
    granularity,
    demandMetric,
    presenceMetric,
    totalSales,
    totalProfit,
    overallMargin,
    totalOrders: globalOrders.size,
    totalCustomers: globalCustomers.size,
    demandThreshold,
    presenceThreshold,
    hasDateGrowth,
    regions,
    expandRecommendations,
    avoidRecommendations,
    lowSampleRegions,
    missingCoordCities,
    dateRangeLabel,
  };
}

export function generateGoogleDocsReport(summary: AnalysisSummary, datasetName: string): string {
  const sym = summary.currencySymbol;
  const granLabel = summary.granularity === 'state' ? 'State' : 'City';
  const demandLabel =
    summary.demandMetric === 'salesPerCustomer'
      ? `Sales per Customer (${sym})`
      : 'H2 vs. H1 Sales Growth (%)';
  const presenceLabel =
    summary.presenceMetric === 'customers' ? 'Unique Customers' : 'Total Orders';

  const lines: string[] = [
    `REGIONAL SALES & EXPANSION ANALYSIS REPORT`,
    `Dataset: ${datasetName} (${summary.dateRangeLabel})`,
    `Granularity: ${granLabel}-Level Aggregation (${summary.regions.length} ${granLabel.toLowerCase()}s analyzed)`,
    ``,
    `1. EXECUTIVE SUMMARY`,
    `- Total Sales: ${formatCurrency(summary.totalSales, sym)}`,
    `- Total Profit: ${formatCurrency(summary.totalProfit, sym)} (${summary.overallMargin.toFixed(1)}% overall margin)`,
    `- Total Orders: ${summary.totalOrders.toLocaleString()}`,
    `- Total Unique Customers: ${summary.totalCustomers.toLocaleString()}`,
    ``,
    `2. DEFINITIONS OF PRESENCE & DEMAND`,
    `- Presence (${presenceLabel}): Measures our current footprint and market penetration in each ${granLabel.toLowerCase()}. Threshold (median): ${Math.round(summary.presenceThreshold).toLocaleString()} ${presenceLabel.toLowerCase()}.`,
    `- Demand (${demandLabel}): Measures purchasing intensity and unmet appetite among active buyers. Threshold (median): ${
      summary.demandMetric === 'salesPerCustomer'
        ? formatCurrency(summary.demandThreshold, sym)
        : formatPercent(summary.demandThreshold, true)
    }.`,
    `- Expansion Target Definition: High Demand (>= threshold) combined with Low Presence (< threshold) and positive profitability.`,
    ``,
    `3. TOP 3 AREAS RECOMMENDED FOR EXPANSION`,
  ];

  summary.expandRecommendations.forEach((rec) => {
    const r = rec.region;
    lines.push(
      `${rec.rank}. ${r.name}${r.city ? ` (${r.state})` : ''} — Sales: ${formatCurrency(r.sales, sym)} | Profit: ${formatCurrency(r.profit, sym)} (${r.profitMargin.toFixed(1)}%) | Orders: ${r.orders} | Customers: ${r.customers} | Sales/Customer: ${formatCurrency(r.salesPerCustomer, sym)}${r.salesGrowth !== null ? ` | H2 Growth: ${formatPercent(r.salesGrowth, true)}` : ''}`
    );
    lines.push(`   Rationale: ${rec.rationale}`);
  });

  lines.push(``, `4. 2 AREAS RECOMMENDED TO AVOID`);
  summary.avoidRecommendations.forEach((rec) => {
    const r = rec.region;
    lines.push(
      `${rec.rank}. ${r.name}${r.city ? ` (${r.state})` : ''} — Sales: ${formatCurrency(r.sales, sym)} | Profit: ${formatCurrency(r.profit, sym)} (${r.profitMargin.toFixed(1)}%) | Orders: ${r.orders} | Customers: ${r.customers} | Sales/Customer: ${formatCurrency(r.salesPerCustomer, sym)}${r.salesGrowth !== null ? ` | H2 Growth: ${formatPercent(r.salesGrowth, true)}` : ''}`
    );
    lines.push(`   Rationale: ${rec.rationale}`);
  });

  lines.push(
    ``,
    `5. DATA LIMITATIONS`,
    `- Small-Sample Sensitivity & Missing Addressable Market (TAM): Observing high Sales per Customer in low-presence areas (currently ${summary.lowSampleRegions.length} ${granLabel.toLowerCase()}s have fewer than 10 unique customers) can be skewed by a handful of large B2B or repeat orders. Additionally, historical order records do not capture total regional population, competitor store density, or logistics/delivery cost differences outside realized order margins.`
  );

  return lines.join('\n');
}
