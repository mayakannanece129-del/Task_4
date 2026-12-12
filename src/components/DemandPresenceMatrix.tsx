import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  AnalysisSummary,
  DemandMetric,
  PresenceMetric,
  QuadrantCategory,
  RegionMetrics,
} from '../types/analytics';
import { formatCurrency, formatPercent } from '../utils/analytics';

interface DemandPresenceMatrixProps {
  summary: AnalysisSummary;
  demandMetric: DemandMetric;
  presenceMetric: PresenceMetric;
  onChangeDemandMetric: (metric: DemandMetric) => void;
  onChangePresenceMetric: (metric: PresenceMetric) => void;
  customDemandThreshold: number | null;
  customPresenceThreshold: number | null;
  onChangeDemandThreshold: (val: number | null) => void;
  onChangePresenceThreshold: (val: number | null) => void;
  selectedRegionKey: string | null;
  onSelectRegion: (key: string | null) => void;
}

const QUADRANT_META: Record<
  QuadrantCategory,
  { color: string; shortLabel: string; desc: string }
> = {
  expand: {
    color: '#16a34a',
    shortLabel: 'Expand',
    desc: 'High demand with low existing customer presence',
  },
  core: {
    color: '#2563eb',
    shortLabel: 'Core',
    desc: 'High demand and well-established presence',
  },
  saturated: {
    color: '#d97706',
    shortLabel: 'Saturated',
    desc: 'High customer count but low spend or stagnant demand',
  },
  avoid: {
    color: '#dc2626',
    shortLabel: 'Avoid',
    desc: 'Low demand and weak presence or negative margin',
  },
};

export const DemandPresenceMatrix: React.FC<DemandPresenceMatrixProps> = ({
  summary,
  demandMetric,
  presenceMetric,
  onChangeDemandMetric,
  onChangePresenceMetric,
  customDemandThreshold,
  customPresenceThreshold,
  onChangeDemandThreshold,
  onChangePresenceThreshold,
  selectedRegionKey,
  onSelectRegion,
}) => {
  const [hovered, setHovered] = useState<RegionMetrics | null>(null);

  const width = 720;
  const height = 430;
  const pad = { top: 32, right: 32, bottom: 52, left: 74 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minX, maxX, minY, maxY, xTicks, yTicks } = useMemo(() => {
    const xs = summary.regions.map((r) => r.presenceValue);
    const ys = summary.regions.map((r) => r.demandValue);
    const rawMinX = Math.min(0, ...xs);
    const rawMaxX = Math.max(10, ...xs) * 1.1;
    const rawMinY = demandMetric === 'salesGrowth' ? Math.min(-25, ...ys) - 5 : 0;
    const rawMaxY = Math.max(10, ...ys) * 1.12;

    const xTicksArr = Array.from({ length: 5 }, (_, i) => rawMinX + ((rawMaxX - rawMinX) * i) / 4);
    const yTicksArr = Array.from({ length: 5 }, (_, i) => rawMinY + ((rawMaxY - rawMinY) * i) / 4);

    return {
      minX: rawMinX,
      maxX: rawMaxX,
      minY: rawMinY,
      maxY: rawMaxY,
      xTicks: xTicksArr,
      yTicks: yTicksArr,
    };
  }, [summary.regions, demandMetric]);

  const toX = (val: number) => pad.left + ((val - minX) / (maxX - minX || 1)) * plotW;
  const toY = (val: number) => pad.top + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const threshX = toX(summary.presenceThreshold);
  const threshY = toY(summary.demandThreshold);

  const maxSales = Math.max(...summary.regions.map((r) => r.sales), 1);

  // Label priority regions so text stays clean and readable
  const labeledKeys = useMemo(() => {
    const keys = new Set<string>();
    summary.expandRecommendations.forEach((r) => keys.add(r.region.key));
    summary.avoidRecommendations.forEach((r) => keys.add(r.region.key));
    summary.regions.slice(0, 3).forEach((r) => keys.add(r.key));
    if (selectedRegionKey) keys.add(selectedRegionKey);
    return keys;
  }, [summary, selectedRegionKey]);

  return (
    <section id="demand-presence" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Demand vs. Presence Quadrant Analysis
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Comparing market penetration against buyer intensity to isolate underserved territories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Demand:</span>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeDemandMetric('salesPerCustomer')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  demandMetric === 'salesPerCustomer'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sales / Customer
              </button>
              <button
                type="button"
                disabled={!summary.hasDateGrowth}
                onClick={() => onChangeDemandMetric('salesGrowth')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                  demandMetric === 'salesGrowth'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                H2 Sales Growth %
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Presence:</span>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChangePresenceMetric('customers')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  presenceMetric === 'customers'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Customers
              </button>
              <button
                type="button"
                onClick={() => onChangePresenceMetric('orders')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  presenceMetric === 'orders'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Orders
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
        {/* Scatter Matrix SVG */}
        <div className="lg:col-span-8 relative border border-slate-200 rounded-lg bg-slate-50/50 p-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Scatter plot of Presence versus Demand across regions"
          >
            {/* Expand Quadrant Highlight (Top-Left: High Demand, Low Presence) */}
            <rect
              x={pad.left}
              y={pad.top}
              width={Math.max(0, threshX - pad.left)}
              height={Math.max(0, threshY - pad.top)}
              fill="#dcfce7"
              fillOpacity={0.45}
            />
            {/* Avoid Quadrant Subtle Tint (Bottom-Left) */}
            <rect
              x={pad.left}
              y={threshY}
              width={Math.max(0, threshX - pad.left)}
              height={Math.max(0, pad.top + plotH - threshY)}
              fill="#fee2e2"
              fillOpacity={0.28}
            />

            {/* Grid Lines */}
            {xTicks.map((t, i) => (
              <g key={`xt-${i}`}>
                <line
                  x1={toX(t)}
                  y1={pad.top}
                  x2={toX(t)}
                  y2={pad.top + plotH}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={toX(t)}
                  y={pad.top + plotH + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#64748b"
                  className="font-mono"
                >
                  {Math.round(t)}
                </text>
              </g>
            ))}

            {yTicks.map((t, i) => (
              <g key={`yt-${i}`}>
                <line
                  x1={pad.left}
                  y1={toY(t)}
                  x2={pad.left + plotW}
                  y2={toY(t)}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={toY(t) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                  className="font-mono"
                >
                  {demandMetric === 'salesGrowth'
                    ? `${Math.round(t)}%`
                    : formatCurrency(t, summary.currencySymbol, true)}
                </text>
              </g>
            ))}

            {/* Threshold Crosshairs */}
            <line
              x1={threshX}
              y1={pad.top}
              x2={threshX}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />
            <line
              x1={pad.left}
              y1={threshY}
              x2={pad.left + plotW}
              y2={threshY}
              stroke="#475569"
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />

            {/* Quadrant Corner Labels */}
            <text x={pad.left + 8} y={pad.top + 16} fontSize="11" fontWeight="600" fill="#15803d">
              EXPAND: High Demand · Low Presence
            </text>
            <text
              x={pad.left + plotW - 8}
              y={pad.top + 16}
              textAnchor="end"
              fontSize="11"
              fontWeight="600"
              fill="#1d4ed8"
            >
              CORE: High Demand · High Presence
            </text>
            <text
              x={pad.left + 8}
              y={pad.top + plotH - 8}
              fontSize="11"
              fontWeight="600"
              fill="#b91c1c"
            >
              AVOID: Low Demand · Low Presence
            </text>
            <text
              x={pad.left + plotW - 8}
              y={pad.top + plotH - 8}
              textAnchor="end"
              fontSize="11"
              fontWeight="600"
              fill="#b45309"
            >
              SATURATED: Low Demand · High Presence
            </text>

            {/* Axis Titles */}
            <text
              x={pad.left + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#334155"
            >
              Presence ({presenceMetric === 'customers' ? 'Unique Customers' : 'Total Orders'})
            </text>
            <text
              x={18}
              y={pad.top + plotH / 2}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#334155"
              transform={`rotate(-90 18 ${pad.top + plotH / 2})`}
            >
              Demand (
              {demandMetric === 'salesPerCustomer'
                ? `Sales per Customer (${summary.currencySymbol})`
                : 'H2 vs. H1 Sales Growth (%)'}
              )
            </text>

            {/* Data Bubbles */}
            {summary.regions.map((r) => {
              const cx = toX(r.presenceValue);
              const cy = toY(r.demandValue);
              const radius = 5.5 + Math.sqrt(r.sales / maxSales) * 14;
              const isSelected = selectedRegionKey === r.key;
              const isHovered = hovered?.key === r.key;
              const color = QUADRANT_META[r.quadrant].color;

              return (
                <g
                  key={r.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(r)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelectRegion(selectedRegionKey === r.key ? null : r.key)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill={color}
                    fillOpacity={isSelected || isHovered ? 0.92 : 0.72}
                    stroke={isSelected ? '#0f172a' : '#ffffff'}
                    strokeWidth={isSelected ? 2.2 : 1.4}
                  />
                  {(labeledKeys.has(r.key) || isHovered) && (
                    <text
                      x={cx + radius + 5}
                      y={cy + 3.5}
                      fontSize="11"
                      fontWeight={isSelected || isHovered ? '700' : '500'}
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      {r.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {hovered && (
            <div className="pointer-events-none absolute top-4 right-4 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs w-56">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{hovered.name}</span>
                <span
                  className="font-medium"
                  style={{ color: QUADRANT_META[hovered.quadrant].color }}
                >
                  {QUADRANT_META[hovered.quadrant].shortLabel}
                </span>
              </div>
              <div className="mt-1.5 space-y-1 text-slate-600 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Presence:</span>
                  <span className="text-slate-900">
                    {hovered.customers} cust · {hovered.orders} ord
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Sales / Cust:</span>
                  <span className="text-slate-900">
                    {formatCurrency(hovered.salesPerCustomer, summary.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">H2 Growth:</span>
                  <span className="text-slate-900">{formatPercent(hovered.salesGrowth, true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Profit Margin:</span>
                  <span className={hovered.profit < 0 ? 'text-red-600' : 'text-emerald-700'}>
                    {hovered.profitMargin.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Definitions & Interactive Threshold Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Written Metric Definitions
            </h3>
            <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-600">
              <div>
                <div className="font-semibold text-slate-900">
                  Presence ({presenceMetric === 'customers' ? 'Unique Customers' : 'Order Count'})
                </div>
                <p className="mt-0.5">
                  Measures current commercial footprint and customer reach in each{' '}
                  {summary.granularity}. Areas below the threshold (
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    &lt; {Math.round(summary.presenceThreshold)}
                  </span>
                  ) are under-penetrated.
                </p>
              </div>
              <div className="border-t border-slate-200 pt-2.5">
                <div className="font-semibold text-slate-900">
                  Demand (
                  {demandMetric === 'salesPerCustomer'
                    ? 'Sales per Customer'
                    : 'H2 vs. H1 Sales Growth'}
                  )
                </div>
                <p className="mt-0.5">
                  {demandMetric === 'salesPerCustomer'
                    ? 'Measures purchasing intensity and basket appetite per buyer. High spend per customer alongside few customers indicates unmet market demand.'
                    : 'Measures second-half revenue acceleration compared to first-half baseline. High growth with low customer count signals emerging demand.'}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Threshold Adjustment */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Quadrant Cutoff Thresholds
              </h3>
              {(customDemandThreshold !== null || customPresenceThreshold !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeDemandThreshold(null);
                    onChangePresenceThreshold(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Median
                </button>
              )}
            </div>

            <div className="mt-3 space-y-3.5 text-xs">
              <div>
                <div className="flex justify-between text-slate-600 mb-1">
                  <span>Presence Cutoff</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {Math.round(summary.presenceThreshold)}{' '}
                    {presenceMetric === 'customers' ? 'customers' : 'orders'}
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.max(1, Math.floor(minX + 1))}
                  max={Math.max(5, Math.floor(maxX * 0.85))}
                  step={1}
                  value={Math.round(summary.presenceThreshold)}
                  onChange={(e) => onChangePresenceThreshold(Number(e.target.value))}
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-600 mb-1">
                  <span>Demand Cutoff</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {demandMetric === 'salesGrowth'
                      ? formatPercent(summary.demandThreshold, true)
                      : formatCurrency(summary.demandThreshold, summary.currencySymbol)}
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.floor(minY)}
                  max={Math.ceil(maxY * 0.85)}
                  step={demandMetric === 'salesGrowth' ? 1 : 500}
                  value={Math.round(summary.demandThreshold)}
                  onChange={(e) => onChangeDemandThreshold(Number(e.target.value))}
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
