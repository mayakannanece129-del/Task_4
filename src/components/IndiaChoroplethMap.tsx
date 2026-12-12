import React, { useMemo, useRef, useState } from 'react';
import indiaMap from '@svg-maps/india';
import usaMap from '@svg-maps/usa';
import { Download, MapPin, Layers } from 'lucide-react';
import {
  AnalysisSummary,
  CityCoordinate,
  MapColorMetric,
  QuadrantCategory,
  RegionMetrics,
} from '../types/analytics';
import { formatCurrency, formatPercent } from '../utils/analytics';

interface GeoMapProps {
  summary: AnalysisSummary;
  coordinates: CityCoordinate[];
  selectedRegionKey: string | null;
  onSelectRegion: (key: string | null) => void;
  colorMetric: MapColorMetric;
  onChangeColorMetric: (metric: MapColorMetric) => void;
}

const SEQUENTIAL_COLORS = ['#eff6ff', '#bfdbfe', '#60a5fa', '#2563eb', '#1e3a8a'];
const PROFIT_SCALE_COLORS = ['#dc2626', '#fca5a5', '#e2e8f0', '#6ee7b7', '#059669'];
const QUADRANT_COLORS: Record<QuadrantCategory, string> = {
  expand: '#16a34a',
  core: '#2563eb',
  saturated: '#d97706',
  avoid: '#dc2626',
};

const QUADRANT_LABELS: Record<QuadrantCategory, string> = {
  expand: 'Expand (High Demand, Low Presence)',
  core: 'Core Stronghold (High Demand, High Presence)',
  saturated: 'Saturated (Low Demand, High Presence)',
  avoid: 'Avoid (Low Demand, Weak Economics)',
};

function projectIndiaCoord(lat: number, lon: number): { x: number; y: number } {
  const merc = (deg: number) => Math.log(Math.tan(Math.PI / 4 + (deg * Math.PI) / 360));
  const mN = merc(37.08);
  const mS = merc(8.07);
  const x = ((lon - 68.18) / (97.41 - 68.18)) * 611.86;
  const y = ((mN - merc(lat)) / (mN - mS)) * 667.77;
  return { x, y };
}

function getSequentialColor(value: number, min: number, max: number): string {
  if (max <= min) return SEQUENTIAL_COLORS[2];
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const idx = Math.min(SEQUENTIAL_COLORS.length - 1, Math.floor(ratio * SEQUENTIAL_COLORS.length));
  return SEQUENTIAL_COLORS[idx];
}

function getProfitColor(value: number, minNeg: number, maxPos: number): string {
  if (value < 0) {
    const ratio = minNeg < 0 ? Math.min(1, Math.abs(value / minNeg)) : 1;
    return ratio > 0.5 ? PROFIT_SCALE_COLORS[0] : PROFIT_SCALE_COLORS[1];
  }
  if (value === 0) return PROFIT_SCALE_COLORS[2];
  const ratio = maxPos > 0 ? Math.min(1, value / maxPos) : 0.5;
  return ratio > 0.45 ? PROFIT_SCALE_COLORS[4] : PROFIT_SCALE_COLORS[3];
}

export const IndiaChoroplethMap: React.FC<GeoMapProps> = ({
  summary,
  coordinates,
  selectedRegionKey,
  onSelectRegion,
  colorMetric,
  onChangeColorMetric,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<RegionMetrics | null>(null);
  const [hoveredLocationName, setHoveredLocationName] = useState<string | null>(null);
  const [showCityPins, setShowCityPins] = useState<boolean>(true);
  const [exportingPng, setExportingPng] = useState<boolean>(false);

  const isIndia = summary.country === 'india';
  const isUsa = summary.country === 'usa';
  const baseMap = isIndia ? indiaMap : isUsa ? usaMap : null;

  // Map svgId -> aggregated state metrics (even when viewing cities, shade states by state totals)
  const stateLookupBySvgId = useMemo(() => {
    const map = new Map<string, RegionMetrics>();
    if (summary.granularity === 'state') {
      for (const r of summary.regions) {
        if (r.svgId) map.set(r.svgId, r);
      }
    } else {
      // Aggregate city regions up to state level for background choropleth
      const stateBuckets = new Map<string, RegionMetrics>();
      for (const r of summary.regions) {
        if (!r.svgId) continue;
        const existing = stateBuckets.get(r.svgId);
        if (!existing) {
          stateBuckets.set(r.svgId, { ...r, name: r.state });
        } else {
          existing.sales += r.sales;
          existing.profit += r.profit;
          existing.orders += r.orders;
          existing.customers += r.customers;
          existing.salesPerCustomer = existing.customers > 0 ? existing.sales / existing.customers : 0;
          existing.profitMargin = existing.sales !== 0 ? (existing.profit / existing.sales) * 100 : 0;
        }
      }
      return stateBuckets;
    }
    return map;
  }, [summary]);

  const metricStats = useMemo(() => {
    const regions = summary.regions;
    const vals = regions.map((r) => {
      if (colorMetric === 'sales') return r.sales;
      if (colorMetric === 'profit') return r.profit;
      if (colorMetric === 'salesPerCustomer') return r.salesPerCustomer;
      if (colorMetric === 'customers') return r.customers;
      return r.opportunityScore;
    });
    const min = vals.length ? Math.min(...vals) : 0;
    const max = vals.length ? Math.max(...vals) : 1;
    const minNeg = vals.some((v) => v < 0) ? Math.min(...vals.filter((v) => v < 0)) : 0;
    const maxPos = vals.some((v) => v > 0) ? Math.max(...vals.filter((v) => v > 0)) : 1;
    return { min, max, minNeg, maxPos };
  }, [summary.regions, colorMetric]);

  const getRegionFill = (region: RegionMetrics | undefined): string => {
    if (!region) return '#f1f5f9';
    if (colorMetric === 'quadrant') return QUADRANT_COLORS[region.quadrant];
    if (colorMetric === 'profit') return getProfitColor(region.profit, metricStats.minNeg, metricStats.maxPos);
    const val =
      colorMetric === 'sales'
        ? region.sales
        : colorMetric === 'salesPerCustomer'
          ? region.salesPerCustomer
          : region.customers;
    return getSequentialColor(val, metricStats.min, metricStats.max);
  };

  // Projected city markers for India
  const cityPins = useMemo(() => {
    if (!isIndia || !showCityPins) return [];
    const coordIndex = new Map<string, CityCoordinate>();
    for (const c of coordinates) {
      coordIndex.set(`${c.city.toLowerCase()}|${c.state.toLowerCase()}`, c);
      if (!coordIndex.has(c.city.toLowerCase())) {
        coordIndex.set(c.city.toLowerCase(), c);
      }
    }

    if (summary.granularity === 'city') {
      const maxCitySales = Math.max(...summary.regions.map((r) => r.sales), 1);
      return summary.regions
        .map((r) => {
          const lat = r.latitude;
          const lon = r.longitude;
          if (lat === undefined || lon === undefined) return null;
          const { x, y } = projectIndiaCoord(lat, lon);
          const radius = 4.5 + Math.sqrt(r.sales / maxCitySales) * 11;
          return { region: r, x, y, radius };
        })
        .filter((p): p is { region: RegionMetrics; x: number; y: number; radius: number } => p !== null);
    }

    // In state view, plot matched cities from coordinates that belong to states in the dataset
    const activeStates = new Set(summary.regions.map((r) => r.state.toLowerCase()));
    return coordinates
      .filter((c) => activeStates.has(c.state.toLowerCase()))
      .map((c) => {
        const { x, y } = projectIndiaCoord(c.latitude, c.longitude);
        const parentState = summary.regions.find(
          (r) => r.state.toLowerCase() === c.state.toLowerCase()
        );
        return {
          city: c,
          region: parentState,
          x,
          y,
        };
      });
  }, [isIndia, showCityPins, coordinates, summary]);

  const legendStops = useMemo(() => {
    if (colorMetric === 'quadrant') {
      return [
        { color: QUADRANT_COLORS.expand, label: 'Expand (High Demand · Low Presence)' },
        { color: QUADRANT_COLORS.core, label: 'Core (High Demand · High Presence)' },
        { color: QUADRANT_COLORS.saturated, label: 'Saturated (Low Demand · High Presence)' },
        { color: QUADRANT_COLORS.avoid, label: 'Avoid (Low Demand · Weak Margin)' },
      ];
    }
    if (colorMetric === 'profit') {
      return [
        { color: PROFIT_SCALE_COLORS[0], label: `< 0 (Net Loss)` },
        { color: PROFIT_SCALE_COLORS[1], label: `Near Break-even` },
        { color: PROFIT_SCALE_COLORS[3], label: `Moderate Profit` },
        { color: PROFIT_SCALE_COLORS[4], label: `High Profit (${formatCurrency(metricStats.maxPos, summary.currencySymbol, true)})` },
      ];
    }

    const step = (metricStats.max - metricStats.min) / 4;
    const fmt = (v: number) =>
      colorMetric === 'customers'
        ? `${Math.round(v)}`
        : formatCurrency(v, summary.currencySymbol, true);

    return SEQUENTIAL_COLORS.map((color, i) => {
      const low = metricStats.min + step * i;
      const high = metricStats.min + step * (i + 1);
      if (i === 0) return { color, label: `${fmt(metricStats.min)} – ${fmt(high)}` };
      if (i === SEQUENTIAL_COLORS.length - 1) return { color, label: `${fmt(low)}+` };
      return { color, label: `${fmt(low)} – ${fmt(high)}` };
    });
  }, [colorMetric, metricStats, summary.currencySymbol]);

  const handleDownloadMapPng = () => {
    if (!svgRef.current) return;
    setExportingPng(true);
    try {
      const svgEl = svgRef.current;
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2;
        canvas.width = 1200 * scale;
        canvas.height = 960 * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);

          // Title header in exported image
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 22px system-ui, sans-serif';
          const metricTitle =
            colorMetric === 'sales'
              ? 'Total Sales'
              : colorMetric === 'profit'
                ? 'Net Profit'
                : colorMetric === 'salesPerCustomer'
                  ? 'Demand (Sales per Customer)'
                  : colorMetric === 'customers'
                    ? 'Presence (Unique Customers)'
                    : 'Expansion Priority Quadrant';
          ctx.fillText(`Regional ${metricTitle} by ${summary.granularity === 'state' ? 'State' : 'City'}`, 36, 44);
          ctx.fillStyle = '#475569';
          ctx.font = '14px system-ui, sans-serif';
          ctx.fillText(`${summary.dateRangeLabel} · ${summary.regions.length} regions analyzed`, 36, 68);

          // Draw map
          ctx.drawImage(img, 40, 88, 760, 830);

          // Draw legend panel inside PNG
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.fillRect(830, 120, 330, 320);
          ctx.strokeRect(830, 120, 330, 320);

          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 15px system-ui, sans-serif';
          ctx.fillText('Color Scale Legend', 854, 154);

          legendStops.forEach((stop, idx) => {
            const y = 186 + idx * 36;
            ctx.fillStyle = stop.color;
            ctx.fillRect(854, y, 22, 18);
            ctx.strokeStyle = '#94a3b8';
            ctx.strokeRect(854, y, 22, 18);
            ctx.fillStyle = '#334155';
            ctx.font = '13px system-ui, sans-serif';
            ctx.fillText(stop.label, 888, y + 14);
          });

          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `regional-sales-map-${colorMetric}.png`;
          a.click();
        }
        URL.revokeObjectURL(url);
        setExportingPng(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setExportingPng(false);
      };
      img.src = url;
    } catch {
      setExportingPng(false);
    }
  };

  const activeDetailRegion = useMemo(() => {
    if (hoveredRegion) return hoveredRegion;
    if (selectedRegionKey) {
      return summary.regions.find((r) => r.key === selectedRegionKey) ?? null;
    }
    return summary.expandRecommendations[0]?.region ?? summary.regions[0] ?? null;
  }, [hoveredRegion, selectedRegionKey, summary]);

  return (
    <section id="geo-map" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Geographic Distribution by {summary.granularity === 'state' ? 'State' : 'City'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isIndia
              ? 'Choropleth state map with projected city coordinates overlay'
              : isUsa
                ? 'US state choropleth distribution'
                : 'Coordinate-based regional sales map'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'sales', label: 'Total Sales' },
                { id: 'salesPerCustomer', label: 'Demand' },
                { id: 'customers', label: 'Presence' },
                { id: 'profit', label: 'Profit' },
                { id: 'quadrant', label: 'Quadrant' },
              ] as { id: MapColorMetric; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeColorMetric(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorMetric === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isIndia && (
            <button
              type="button"
              onClick={() => setShowCityPins((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showCityPins
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              City Coordinates
            </button>
          )}

          {baseMap && (
            <button
              type="button"
              onClick={handleDownloadMapPng}
              disabled={exportingPng}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {exportingPng ? 'Exporting...' : 'Save Map PNG'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
        {/* Map Viewport */}
        <div className="lg:col-span-8 relative bg-slate-50 border border-slate-200 rounded-lg p-4 min-h-[520px] flex items-center justify-center overflow-hidden">
          {baseMap ? (
            <svg
              ref={svgRef}
              viewBox={baseMap.viewBox}
              className="w-full max-h-[560px] h-auto select-none"
              role="img"
              aria-label={`Choropleth map of ${isIndia ? 'India' : 'United States'} showing ${colorMetric}`}
            >
              <g>
                {baseMap.locations.map((loc: { id: string; name: string; path: string }) => {
                  const region = stateLookupBySvgId.get(loc.id);
                  const isSelected = region && selectedRegionKey === region.key;
                  const fill = getRegionFill(region);

                  return (
                    <path
                      key={loc.id}
                      d={loc.path}
                      fill={fill}
                      stroke={isSelected ? '#0f172a' : '#64748b'}
                      strokeWidth={isSelected ? 1.8 : 0.65}
                      className="transition-colors duration-150 cursor-pointer hover:opacity-85"
                      onMouseEnter={() => {
                        setHoveredLocationName(loc.name);
                        setHoveredRegion(region ?? null);
                      }}
                      onMouseLeave={() => {
                        setHoveredLocationName(null);
                        setHoveredRegion(null);
                      }}
                      onClick={() => {
                        if (region) {
                          onSelectRegion(selectedRegionKey === region.key ? null : region.key);
                        }
                      }}
                    />
                  );
                })}
              </g>

              {/* City Coordinates Overlay */}
              {isIndia && showCityPins && summary.granularity === 'city' &&
                (cityPins as { region: RegionMetrics; x: number; y: number; radius: number }[]).map(
                  (pin) => {
                    const isSelected = selectedRegionKey === pin.region.key;
                    const fill =
                      colorMetric === 'quadrant'
                        ? QUADRANT_COLORS[pin.region.quadrant]
                        : '#0f172a';
                    return (
                      <g
                        key={pin.region.key}
                        className="cursor-pointer"
                        onMouseEnter={() => {
                          setHoveredLocationName(`${pin.region.name}, ${pin.region.state}`);
                          setHoveredRegion(pin.region);
                        }}
                        onMouseLeave={() => {
                          setHoveredLocationName(null);
                          setHoveredRegion(null);
                        }}
                        onClick={() =>
                          onSelectRegion(selectedRegionKey === pin.region.key ? null : pin.region.key)
                        }
                      >
                        <circle
                          cx={pin.x}
                          cy={pin.y}
                          r={pin.radius}
                          fill={fill}
                          fillOpacity={0.82}
                          stroke="#ffffff"
                          strokeWidth={isSelected ? 2 : 1.2}
                        />
                        {(isSelected || pin.region.quadrant === 'expand') && (
                          <text
                            x={pin.x + pin.radius + 4}
                            y={pin.y + 3}
                            fontSize="10"
                            fontWeight="600"
                            fill="#0f172a"
                            stroke="#ffffff"
                            strokeWidth="2.5"
                            paintOrder="stroke"
                          >
                            {pin.region.name}
                          </text>
                        )}
                      </g>
                    );
                  }
                )}

              {isIndia && showCityPins && summary.granularity === 'state' &&
                (cityPins as { city: CityCoordinate; region?: RegionMetrics; x: number; y: number }[]).map(
                  (pin) => (
                    <g key={`${pin.city.city}-${pin.city.state}`} pointerEvents="none">
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={3.2}
                        fill="#0f172a"
                        fillOpacity={0.75}
                        stroke="#ffffff"
                        strokeWidth={1}
                      />
                    </g>
                  )
                )}
            </svg>
          ) : (
            <div className="text-center max-w-md py-12">
              <Layers className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-800">
                Custom Region Dataset Loaded
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Choropleth shapes support Indian states and US states. All regional demand, presence,
                and expansion metrics below remain fully calculated for your custom CSV.
              </p>
            </div>
          )}

          {/* Floating Tooltip on Hover */}
          {hoveredLocationName && (
            <div className="pointer-events-none absolute top-3 left-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs max-w-[240px]">
              <div className="font-semibold text-slate-900">{hoveredLocationName}</div>
              {hoveredRegion ? (
                <div className="mt-1.5 space-y-1 text-slate-600 font-mono tabular-nums">
                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-slate-500">Sales:</span>
                    <span className="text-slate-900 font-medium">
                      {formatCurrency(hoveredRegion.sales, summary.currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-slate-500">Profit:</span>
                    <span
                      className={
                        hoveredRegion.profit < 0 ? 'text-red-600 font-medium' : 'text-emerald-700 font-medium'
                      }
                    >
                      {formatCurrency(hoveredRegion.profit, summary.currencySymbol)} ({hoveredRegion.profitMargin.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-slate-500">Customers / Orders:</span>
                    <span className="text-slate-900">
                      {hoveredRegion.customers} / {hoveredRegion.orders}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-slate-500">Sales / Customer:</span>
                    <span className="text-slate-900">
                      {formatCurrency(hoveredRegion.salesPerCustomer, summary.currencySymbol)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-1 text-slate-400">No recorded sales in dataset</div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Legend + Active Region Inspector */}
        <div className="lg:col-span-4 space-y-5">
          {/* Explicit Legend & Color Scale */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Map Legend & Color Scale
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {colorMetric === 'sales' && `Total revenue (${summary.currencySymbol}) by ${summary.granularity}`}
              {colorMetric === 'salesPerCustomer' && `Demand intensity: average sales per unique customer`}
              {colorMetric === 'customers' && `Market presence: unique active customers`}
              {colorMetric === 'profit' && `Net profit (${summary.currencySymbol}) showing profitable vs. loss-making regions`}
              {colorMetric === 'quadrant' && `Strategic classification based on Demand vs. Presence thresholds`}
            </p>
            <div className="mt-3 space-y-2">
              {legendStops.map((stop, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs text-slate-700">
                  <span
                    className="w-4 h-3.5 rounded-xs border border-slate-300 shrink-0"
                    style={{ backgroundColor: stop.color }}
                  />
                  <span className="font-mono tabular-nums text-[12px]">{stop.label}</span>
                </div>
              ))}
              {colorMetric !== 'quadrant' && (
                <div className="flex items-center gap-2.5 text-xs text-slate-500 pt-1">
                  <span className="w-4 h-3.5 rounded-xs border border-slate-300 bg-slate-100 shrink-0" />
                  <span>No recorded transactions</span>
                </div>
              )}
            </div>
          </div>

          {/* Selected / Highlighted Region Inspector */}
          {activeDetailRegion && (
            <div className="border border-slate-200 rounded-lg p-4 bg-white">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">
                    {hoveredRegion ? 'Hover Preview' : selectedRegionKey ? 'Selected Region' : 'Top Opportunity Spotlight'}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    {activeDetailRegion.name}
                    {activeDetailRegion.city ? `, ${activeDetailRegion.state}` : ''}
                  </h3>
                </div>
                {selectedRegionKey && (
                  <button
                    type="button"
                    onClick={() => onSelectRegion(null)}
                    className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="mt-2 text-xs font-medium" style={{ color: QUADRANT_COLORS[activeDetailRegion.quadrant] }}>
                {QUADRANT_LABELS[activeDetailRegion.quadrant]}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs border-t border-slate-100 pt-3">
                <div>
                  <dt className="text-slate-500">Total Sales</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900 text-sm mt-0.5">
                    {formatCurrency(activeDetailRegion.sales, summary.currencySymbol)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Net Profit (Margin)</dt>
                  <dd
                    className={`font-mono tabular-nums font-semibold text-sm mt-0.5 ${
                      activeDetailRegion.profit < 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(activeDetailRegion.profit, summary.currencySymbol)} ({activeDetailRegion.profitMargin.toFixed(1)}%)
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Presence (Customers)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900 text-sm mt-0.5">
                    {activeDetailRegion.customers} ({activeDetailRegion.orders} orders)
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Demand (Sales / Cust)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900 text-sm mt-0.5">
                    {formatCurrency(activeDetailRegion.salesPerCustomer, summary.currencySymbol)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">H2 vs. H1 Growth</dt>
                  <dd
                    className={`font-mono tabular-nums font-medium mt-0.5 ${
                      (activeDetailRegion.salesGrowth ?? 0) >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatPercent(activeDetailRegion.salesGrowth, true)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Top Category</dt>
                  <dd className="font-medium text-slate-800 mt-0.5 truncate">
                    {activeDetailRegion.topCategory}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
