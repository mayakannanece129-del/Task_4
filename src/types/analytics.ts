export type RegionCountry = 'india' | 'usa' | 'other';
export type GeoGranularity = 'state' | 'city';
export type DemandMetric = 'salesPerCustomer' | 'salesGrowth';
export type PresenceMetric = 'customers' | 'orders';
export type MapColorMetric = 'sales' | 'profit' | 'salesPerCustomer' | 'customers' | 'quadrant';

export type QuadrantCategory =
  | 'expand'
  | 'core'
  | 'saturated'
  | 'avoid';

export interface SalesRecord {
  orderId: string;
  orderDate: string;
  customerId: string;
  state: string;
  city: string;
  category: string;
  sales: number;
  profit: number;
  quantity: number;
}

export interface CityCoordinate {
  city: string;
  state: string;
  latitude: number;
  longitude: number;
}

export interface RegionMetrics {
  key: string;
  name: string;
  state: string;
  city?: string;
  svgId?: string;
  latitude?: number;
  longitude?: number;
  sales: number;
  profit: number;
  profitMargin: number;
  orders: number;
  customers: number;
  quantity: number;
  salesPerCustomer: number;
  avgOrderValue: number;
  h1Sales: number;
  h2Sales: number;
  salesGrowth: number | null;
  demandValue: number;
  presenceValue: number;
  quadrant: QuadrantCategory;
  opportunityScore: number;
  topCategory: string;
}

export interface ExpansionRecommendation {
  region: RegionMetrics;
  type: 'expand' | 'avoid';
  rank: number;
  headline: string;
  rationale: string;
}

export interface AnalysisSummary {
  country: RegionCountry;
  currencySymbol: string;
  granularity: GeoGranularity;
  demandMetric: DemandMetric;
  presenceMetric: PresenceMetric;
  totalSales: number;
  totalProfit: number;
  overallMargin: number;
  totalOrders: number;
  totalCustomers: number;
  demandThreshold: number;
  presenceThreshold: number;
  hasDateGrowth: boolean;
  regions: RegionMetrics[];
  expandRecommendations: ExpansionRecommendation[];
  avoidRecommendations: ExpansionRecommendation[];
  lowSampleRegions: RegionMetrics[];
  missingCoordCities: number;
  dateRangeLabel: string;
}

export interface ColumnMapping {
  state: string;
  city: string;
  sales: string;
  profit: string;
  orderId: string;
  customerId: string;
  orderDate: string;
  category: string;
  quantity: string;
}
