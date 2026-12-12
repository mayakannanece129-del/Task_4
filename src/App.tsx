import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import {
  SAMPLE_CITY_COORDINATES_CSV,
  SAMPLE_INDIA_SALES_CSV,
} from './data/sampleIndiaSales';
import {
  buildSalesRecords,
  detectSalesColumnMapping,
  parseCityCoordinatesCsv,
  parseCsvText,
} from './utils/csvParser';
import { computeRegionalAnalysis, formatCurrency } from './utils/analytics';
import {
  CityCoordinate,
  ColumnMapping,
  DemandMetric,
  GeoGranularity,
  MapColorMetric,
  PresenceMetric,
  SalesRecord,
} from './types/analytics';
import { IndiaChoroplethMap } from './components/IndiaChoroplethMap';
import { DemandPresenceMatrix } from './components/DemandPresenceMatrix';
import { RecommendationsPanel } from './components/RecommendationsPanel';
import { RegionalDataTable } from './components/RegionalDataTable';
import { ReportExportModal } from './components/ReportExportModal';
import { DataImportPanel } from './components/DataImportPanel';

function loadDefaultData(): { records: SalesRecord[]; coordinates: CityCoordinate[] } {
  const parsedSales = parseCsvText(SAMPLE_INDIA_SALES_CSV);
  const mapping = detectSalesColumnMapping(parsedSales.headers);
  const records = buildSalesRecords(parsedSales.rows, mapping);
  const coordinates = parseCityCoordinatesCsv(SAMPLE_CITY_COORDINATES_CSV);
  return { records, coordinates };
}

export default function App() {
  const defaults = useMemo(() => loadDefaultData(), []);

  const [records, setRecords] = useState<SalesRecord[]>(defaults.records);
  const [coordinates, setCoordinates] = useState<CityCoordinate[]>(defaults.coordinates);
  const [datasetName, setDatasetName] = useState<string>('store_sales_india.csv');
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);

  const [granularity, setGranularity] = useState<GeoGranularity>('state');
  const [demandMetric, setDemandMetric] = useState<DemandMetric>('salesPerCustomer');
  const [presenceMetric, setPresenceMetric] = useState<PresenceMetric>('customers');
  const [mapColorMetric, setMapColorMetric] = useState<MapColorMetric>('sales');
  const [customDemandThreshold, setCustomDemandThreshold] = useState<number | null>(null);
  const [customPresenceThreshold, setCustomPresenceThreshold] = useState<number | null>(null);
  const [selectedRegionKey, setSelectedRegionKey] = useState<string | null>(null);

  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [reportOpen, setReportOpen] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [pendingCsv, setPendingCsv] = useState<{
    fileName: string;
    headers: string[];
    rows: Record<string, string>[];
    mapping: ColumnMapping;
  } | null>(null);

  const summary = useMemo(
    () =>
      computeRegionalAnalysis(
        records,
        coordinates,
        granularity,
        demandMetric,
        presenceMetric,
        customDemandThreshold,
        customPresenceThreshold
      ),
    [
      records,
      coordinates,
      granularity,
      demandMetric,
      presenceMetric,
      customDemandThreshold,
      customPresenceThreshold,
    ]
  );

  const handleGranularityChange = (next: GeoGranularity) => {
    setGranularity(next);
    setSelectedRegionKey(null);
    setCustomDemandThreshold(null);
    setCustomPresenceThreshold(null);
  };

  const handleDemandMetricChange = (next: DemandMetric) => {
    setDemandMetric(next);
    setCustomDemandThreshold(null);
  };

  const handlePresenceMetricChange = (next: PresenceMetric) => {
    setPresenceMetric(next);
    setCustomPresenceThreshold(null);
  };

  const handleUploadSalesCsv = (fileName: string, text: string) => {
    setUploadError(null);
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setUploadError('The uploaded CSV appears empty or could not be parsed.');
      return;
    }

    const detected = detectSalesColumnMapping(parsed.headers);
    if (detected.state && detected.sales) {
      const nextRecords = buildSalesRecords(parsed.rows, detected);
      if (nextRecords.length === 0) {
        setUploadError('No valid sales rows were found after parsing.');
        return;
      }
      setRecords(nextRecords);
      setDatasetName(fileName);
      setIsCustomDataset(true);
      setSelectedRegionKey(null);
      setCustomDemandThreshold(null);
      setCustomPresenceThreshold(null);
      setPendingCsv(null);
      setImportOpen(false);
    } else {
      setPendingCsv({
        fileName,
        headers: parsed.headers,
        rows: parsed.rows,
        mapping: detected,
      });
    }
  };

  const handleConfirmMapping = (mapping: ColumnMapping) => {
    if (!pendingCsv) return;
    if (!mapping.state && !mapping.city) {
      setUploadError('Please map at least a State or City column.');
      return;
    }
    if (!mapping.sales) {
      setUploadError('Please map a Sales / Revenue column.');
      return;
    }
    const nextRecords = buildSalesRecords(pendingCsv.rows, mapping);
    if (nextRecords.length === 0) {
      setUploadError('No valid rows matched the selected column mapping.');
      return;
    }
    setRecords(nextRecords);
    setDatasetName(pendingCsv.fileName);
    setIsCustomDataset(true);
    setSelectedRegionKey(null);
    setCustomDemandThreshold(null);
    setCustomPresenceThreshold(null);
    setPendingCsv(null);
    setUploadError(null);
    setImportOpen(false);
  };

  const handleUploadCoordsCsv = (_fileName: string, text: string) => {
    setUploadError(null);
    const parsedCoords = parseCityCoordinatesCsv(text);
    if (parsedCoords.length === 0) {
      setUploadError('Could not detect city, latitude, and longitude columns in coordinates CSV.');
      return;
    }
    setCoordinates(parsedCoords);
    setIsCustomDataset(true);
  };

  const handleResetDefault = () => {
    setRecords(defaults.records);
    setCoordinates(defaults.coordinates);
    setDatasetName('store_sales_india.csv');
    setIsCustomDataset(false);
    setSelectedRegionKey(null);
    setCustomDemandThreshold(null);
    setCustomPresenceThreshold(null);
    setPendingCsv(null);
    setUploadError(null);
  };

  const topExpand = summary.expandRecommendations[0]?.region;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Meridian GeoSales
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#geo-map" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Geo-Map
            </a>
            <a href="#demand-presence" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Demand vs. Presence
            </a>
            <a href="#recommendations" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Recommendations
            </a>
            <a href="#data-table" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Regional Totals
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export Report
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] mx-auto px-6 py-8 space-y-6">
        {/* Overview & Workspace Toolbar */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Regional Sales Mapping & Market Expansion Analysis
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono text-slate-700">{datasetName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{records.length.toLocaleString()} line items</span>
                <span aria-hidden="true">·</span>
                <span>{summary.dateRangeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{summary.regions.length} {summary.granularity === 'state' ? 'states' : 'cities'}</span>
              </div>
            </div>

            {/* Workspace Controls */}
            <div className="flex flex-wrap items-center gap-3 no-print">
              <div className="inline-flex p-1 bg-slate-200/70 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => handleGranularityChange('state')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    granularity === 'state'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By State
                </button>
                <button
                  type="button"
                  onClick={() => handleGranularityChange('city')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    granularity === 'city'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By City
                </button>
              </div>

              <button
                type="button"
                onClick={() => setImportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload CSV / Sample Files
              </button>
            </div>
          </div>

          <DataImportPanel
            open={importOpen}
            onClose={() => setImportOpen(false)}
            isCustomDataset={isCustomDataset}
            onResetDefault={handleResetDefault}
            onUploadSalesCsv={handleUploadSalesCsv}
            onUploadCoordsCsv={handleUploadCoordsCsv}
            pendingHeaders={pendingCsv?.headers ?? null}
            pendingMapping={pendingCsv?.mapping ?? null}
            onConfirmMapping={handleConfirmMapping}
            onCancelMapping={() => setPendingCsv(null)}
            uploadError={uploadError}
          />

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Total Sales</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {formatCurrency(summary.totalSales, summary.currencySymbol)}
              </div>
              <div className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                Across {summary.regions.length} {summary.granularity === 'state' ? 'states' : 'cities'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Total Net Profit</div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                  summary.totalProfit < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(summary.totalProfit, summary.currencySymbol)}
              </div>
              <div className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                {summary.overallMargin.toFixed(1)}% overall profit margin
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Orders & Active Customers</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {summary.totalOrders.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                {summary.totalCustomers.toLocaleString()} unique customers
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Top Expansion Candidate</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 truncate">
                {topExpand ? topExpand.name : '—'}
              </div>
              <div className="text-xs text-emerald-700 mt-1.5 font-mono tabular-nums">
                {topExpand
                  ? `${formatCurrency(topExpand.salesPerCustomer, summary.currencySymbol)}/cust · ${topExpand.customers} customers`
                  : 'No expansion candidates'}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Choropleth & City Coordinates Map */}
        <IndiaChoroplethMap
          summary={summary}
          coordinates={coordinates}
          selectedRegionKey={selectedRegionKey}
          onSelectRegion={setSelectedRegionKey}
          colorMetric={mapColorMetric}
          onChangeColorMetric={setMapColorMetric}
        />

        {/* Demand vs Presence Quadrant Scatter Matrix */}
        <DemandPresenceMatrix
          summary={summary}
          demandMetric={demandMetric}
          presenceMetric={presenceMetric}
          onChangeDemandMetric={handleDemandMetricChange}
          onChangePresenceMetric={handlePresenceMetricChange}
          customDemandThreshold={customDemandThreshold}
          customPresenceThreshold={customPresenceThreshold}
          onChangeDemandThreshold={setCustomDemandThreshold}
          onChangePresenceThreshold={setCustomPresenceThreshold}
          selectedRegionKey={selectedRegionKey}
          onSelectRegion={setSelectedRegionKey}
        />

        {/* 3 Expansion Targets, 2 Avoid Areas & Data Limitations */}
        <RecommendationsPanel
          summary={summary}
          selectedRegionKey={selectedRegionKey}
          onSelectRegion={(key) => setSelectedRegionKey(key)}
        />

        {/* Full Aggregated Summary Table */}
        <div id="data-table">
          <RegionalDataTable
            summary={summary}
            selectedRegionKey={selectedRegionKey}
            onSelectRegion={(key) => setSelectedRegionKey(key)}
          />
        </div>
      </main>

      <footer className="max-w-[1380px] mx-auto px-6 py-6 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
        <span>Meridian GeoSales · Regional Sales & Expansion Analytics</span>
        <span>Built for state and city sales mapping, demand-presence evaluation, and report export</span>
      </footer>

      <ReportExportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        summary={summary}
        datasetName={datasetName}
      />
    </div>
  );
}
