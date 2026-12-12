// Built-in realistic retail dataset matching store_sales_india.csv and city_coordinates.csv schemas.
// Designed to demonstrate clear geographic variation in demand (sales per customer & H2 growth) vs. presence (unique customers).

export const SAMPLE_CITY_COORDINATES_CSV = `city,state,latitude,longitude
Mumbai,Maharashtra,19.0760,72.8777
Pune,Maharashtra,18.5204,73.8567
Nagpur,Maharashtra,21.1458,79.0882
Bengaluru,Karnataka,12.9716,77.5946
Mysuru,Karnataka,12.2958,76.6394
New Delhi,Delhi,28.6139,77.2090
Chennai,Tamil Nadu,13.0827,80.2707
Coimbatore,Tamil Nadu,11.0168,76.9558
Ahmedabad,Gujarat,23.0225,72.5714
Surat,Gujarat,21.1702,72.8311
Vadodara,Gujarat,22.3072,73.1812
Hyderabad,Telangana,17.3850,78.4867
Warangal,Telangana,17.9689,79.5941
Jaipur,Rajasthan,26.9124,75.7873
Udaipur,Rajasthan,24.5854,73.7125
Kolkata,West Bengal,22.5726,88.3639
Siliguri,West Bengal,26.7271,88.3953
Lucknow,Uttar Pradesh,26.8467,80.9462
Kanpur,Uttar Pradesh,26.4499,80.3319
Noida,Uttar Pradesh,28.5355,77.3910
Patna,Bihar,25.5941,85.1376
Gaya,Bihar,24.7914,85.0002
Kochi,Kerala,9.9312,76.2673
Thiruvananthapuram,Kerala,8.5241,76.9366
Chandigarh,Punjab,30.7333,76.7794
Ludhiana,Punjab,30.9010,75.8573
Indore,Madhya Pradesh,22.7196,75.8577
Bhopal,Madhya Pradesh,23.2599,77.4126
Bhubaneswar,Odisha,20.2961,85.8245
Guwahati,Assam,26.1445,91.7362
Visakhapatnam,Andhra Pradesh,17.6868,83.2185
Vijayawada,Andhra Pradesh,16.5062,80.6480
Gurugram,Haryana,28.4595,77.0266
Raipur,Chhattisgarh,21.2514,81.6296
Ranchi,Jharkhand,23.3441,85.3096
Dehradun,Uttarakhand,30.3165,78.0322`;

interface StateSeed {
  state: string;
  cities: string[];
  customers: number;
  ordersPerCustomer: number;
  avgBasketH1: number;
  avgBasketH2: number;
  marginRate: number;
  h2OrderBoost: number; // >1 means H2 growth
  topCategories: string[];
}

const STATE_SEEDS: StateSeed[] = [
  // CORE STRONGHOLDS (High Presence, High/Solid Demand)
  {
    state: 'Maharashtra',
    cities: ['Mumbai', 'Pune', 'Nagpur'],
    customers: 38,
    ordersPerCustomer: 2.2,
    avgBasketH1: 16800,
    avgBasketH2: 18400,
    marginRate: 0.185,
    h2OrderBoost: 1.12,
    topCategories: ['Electronics', 'Office Supplies', 'Furniture'],
  },
  {
    state: 'Karnataka',
    cities: ['Bengaluru', 'Mysuru'],
    customers: 32,
    ordersPerCustomer: 2.1,
    avgBasketH1: 17400,
    avgBasketH2: 19200,
    marginRate: 0.195,
    h2OrderBoost: 1.15,
    topCategories: ['Electronics', 'Furniture', 'Office Supplies'],
  },
  {
    state: 'Delhi',
    cities: ['New Delhi'],
    customers: 29,
    ordersPerCustomer: 2.0,
    avgBasketH1: 16200,
    avgBasketH2: 17100,
    marginRate: 0.162,
    h2OrderBoost: 1.06,
    topCategories: ['Office Supplies', 'Electronics', 'Furniture'],
  },
  {
    state: 'Tamil Nadu',
    cities: ['Chennai', 'Coimbatore'],
    customers: 26,
    ordersPerCustomer: 1.9,
    avgBasketH1: 14900,
    avgBasketH2: 16100,
    marginRate: 0.172,
    h2OrderBoost: 1.09,
    topCategories: ['Electronics', 'Furniture', 'Office Supplies'],
  },

  // TOP 3 EXPANSION TARGETS (High Demand / Sales per Customer & Growth, Low Presence)
  {
    state: 'Gujarat',
    cities: ['Ahmedabad', 'Surat', 'Vadodara'],
    customers: 11,
    ordersPerCustomer: 2.5,
    avgBasketH1: 19800,
    avgBasketH2: 24900,
    marginRate: 0.214,
    h2OrderBoost: 1.32,
    topCategories: ['Electronics', 'Furniture', 'Office Supplies'],
  },
  {
    state: 'Telangana',
    cities: ['Hyderabad', 'Warangal'],
    customers: 12,
    ordersPerCustomer: 2.4,
    avgBasketH1: 18900,
    avgBasketH2: 23400,
    marginRate: 0.208,
    h2OrderBoost: 1.28,
    topCategories: ['Electronics', 'Office Supplies', 'Furniture'],
  },
  {
    state: 'Rajasthan',
    cities: ['Jaipur', 'Udaipur'],
    customers: 9,
    ordersPerCustomer: 2.3,
    avgBasketH1: 17200,
    avgBasketH2: 21500,
    marginRate: 0.179,
    h2OrderBoost: 1.26,
    topCategories: ['Furniture', 'Electronics', 'Office Supplies'],
  },

  // ADDITIONAL HIGH-GROWTH / EMERGING STATES
  {
    state: 'Haryana',
    cities: ['Gurugram'],
    customers: 14,
    ordersPerCustomer: 1.9,
    avgBasketH1: 16100,
    avgBasketH2: 18500,
    marginRate: 0.168,
    h2OrderBoost: 1.18,
    topCategories: ['Electronics', 'Office Supplies'],
  },
  {
    state: 'Kerala',
    cities: ['Kochi', 'Thiruvananthapuram'],
    customers: 13,
    ordersPerCustomer: 1.8,
    avgBasketH1: 15200,
    avgBasketH2: 16900,
    marginRate: 0.175,
    h2OrderBoost: 1.11,
    topCategories: ['Furniture', 'Electronics'],
  },
  {
    state: 'Punjab',
    cities: ['Chandigarh', 'Ludhiana'],
    customers: 12,
    ordersPerCustomer: 1.7,
    avgBasketH1: 14400,
    avgBasketH2: 15800,
    marginRate: 0.155,
    h2OrderBoost: 1.09,
    topCategories: ['Office Supplies', 'Furniture'],
  },
  {
    state: 'Andhra Pradesh',
    cities: ['Visakhapatnam', 'Vijayawada'],
    customers: 10,
    ordersPerCustomer: 1.7,
    avgBasketH1: 13900,
    avgBasketH2: 15100,
    marginRate: 0.148,
    h2OrderBoost: 1.10,
    topCategories: ['Electronics', 'Office Supplies'],
  },
  {
    state: 'Uttarakhand',
    cities: ['Dehradun'],
    customers: 6,
    ordersPerCustomer: 1.6,
    avgBasketH1: 13200,
    avgBasketH2: 14100,
    marginRate: 0.139,
    h2OrderBoost: 1.07,
    topCategories: ['Office Supplies', 'Furniture'],
  },

  // SATURATED / MODERATE-TO-LOW DEMAND WITH HIGHER PRESENCE
  {
    state: 'Uttar Pradesh',
    cities: ['Lucknow', 'Kanpur', 'Noida'],
    customers: 27,
    ordersPerCustomer: 1.4,
    avgBasketH1: 9600,
    avgBasketH2: 9900,
    marginRate: 0.088,
    h2OrderBoost: 1.02,
    topCategories: ['Office Supplies', 'Furniture'],
  },
  {
    state: 'Madhya Pradesh',
    cities: ['Indore', 'Bhopal'],
    customers: 20,
    ordersPerCustomer: 1.35,
    avgBasketH1: 9800,
    avgBasketH2: 9600,
    marginRate: 0.072,
    h2OrderBoost: 0.98,
    topCategories: ['Office Supplies', 'Electronics'],
  },
  {
    state: 'Odisha',
    cities: ['Bhubaneswar'],
    customers: 11,
    ordersPerCustomer: 1.4,
    avgBasketH1: 9400,
    avgBasketH2: 9100,
    marginRate: 0.064,
    h2OrderBoost: 0.96,
    topCategories: ['Office Supplies', 'Furniture'],
  },
  {
    state: 'Assam',
    cities: ['Guwahati'],
    customers: 8,
    ordersPerCustomer: 1.3,
    avgBasketH1: 8900,
    avgBasketH2: 9200,
    marginRate: 0.058,
    h2OrderBoost: 1.03,
    topCategories: ['Office Supplies'],
  },
  {
    state: 'Chhattisgarh',
    cities: ['Raipur'],
    customers: 8,
    ordersPerCustomer: 1.25,
    avgBasketH1: 8600,
    avgBasketH2: 8300,
    marginRate: 0.045,
    h2OrderBoost: 0.96,
    topCategories: ['Office Supplies'],
  },
  {
    state: 'Jharkhand',
    cities: ['Ranchi'],
    customers: 9,
    ordersPerCustomer: 1.2,
    avgBasketH1: 8100,
    avgBasketH2: 7700,
    marginRate: 0.032,
    h2OrderBoost: 0.94,
    topCategories: ['Office Supplies'],
  },

  // 2 CLEAR AREAS TO AVOID (Negative Margins, Weak Unit Economics & Shrinking Growth)
  {
    state: 'West Bengal',
    cities: ['Kolkata', 'Siliguri'],
    customers: 25,
    ordersPerCustomer: 1.3,
    avgBasketH1: 8900,
    avgBasketH2: 7900,
    marginRate: -0.042,
    h2OrderBoost: 0.89,
    topCategories: ['Furniture', 'Office Supplies'],
  },
  {
    state: 'Bihar',
    cities: ['Patna', 'Gaya'],
    customers: 10,
    ordersPerCustomer: 1.2,
    avgBasketH1: 7200,
    avgBasketH2: 6100,
    marginRate: -0.086,
    h2OrderBoost: 0.84,
    topCategories: ['Office Supplies', 'Furniture'],
  },
];

// Deterministic pseudo-random generator for reproducible CSV generation
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSampleIndiaSalesCsv(): string {
  const rand = mulberry32(20261211);
  const rows: string[] = [
    'order_id,order_date,customer_id,state,city,category,sales,profit,quantity',
  ];

  let orderNum = 1001;
  let custCounter = 1;

  for (const seed of STATE_SEEDS) {
    const customerIds: string[] = [];
    for (let c = 0; c < seed.customers; c++) {
      const code = seed.state.slice(0, 2).toUpperCase();
      customerIds.push(`CUST-${code}-${String(custCounter++).padStart(3, '0')}`);
    }

    const totalOrders = Math.round(seed.customers * seed.ordersPerCustomer);
    const h1Count = Math.max(1, Math.round(totalOrders / (1 + seed.h2OrderBoost)));
    const h2Count = Math.max(1, totalOrders - h1Count);

    for (let i = 0; i < totalOrders; i++) {
      const isH2 = i >= h1Count;
      const month = isH2
        ? 7 + Math.floor(rand() * 6)
        : 1 + Math.floor(rand() * 6);
      const day = 1 + Math.floor(rand() * 28);
      const orderDate = `2025-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      // Assign customers with slight weight so all customers appear at least once first
      const custIdx = i < customerIds.length ? i : Math.floor(rand() * customerIds.length);
      const customerId = customerIds[custIdx];

      const city = seed.cities[Math.min(seed.cities.length - 1, Math.floor(Math.pow(rand(), 1.45) * seed.cities.length))];
      const category = seed.topCategories[Math.floor(rand() * seed.topCategories.length)];

      const baseSales = isH2 ? seed.avgBasketH2 : seed.avgBasketH1;
      const variance = 0.8 + rand() * 0.4;
      const sales = Math.round(baseSales * variance);

      const marginJitter = (rand() - 0.5) * 0.05;
      const profit = Math.round(sales * (seed.marginRate + marginJitter));
      const quantity = 1 + Math.floor(rand() * 5);

      rows.push(
        `ORD-2025-${orderNum++},${orderDate},${customerId},${seed.state},${city},${category},${sales},${profit},${quantity}`
      );
    }

    // Ensure h2Count is used without unused warning
    void h2Count;
  }

  return rows.join('\n');
}

export const SAMPLE_INDIA_SALES_CSV = generateSampleIndiaSalesCsv();
