import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import { AnalysisSummary, QuadrantCategory, RegionMetrics } from '../types/analytics';
import { formatCurrency, formatPercent } from '../utils/analytics';

interface RegionalDataTableProps {
  summary: AnalysisSummary;
  selectedRegionKey: string | null;
  onSelectRegion: (key: string) => void;
}

type SortField =
  | 'name'
  | 'sales'
  | 'profit'
  | 'profitMargin'
  | 'orders'
  | 'customers'
  | 'salesPerCustomer'
  | 'salesGrowth';

const QUADRANT_TEXT: Record<QuadrantCategory, { label: string; cls: string }> = {
  expand: { label: 'Expand', cls: 'text-emerald-700 font-medium' },
  core: { label: 'Core', cls: 'text-blue-700 font-medium' },
  saturated: { label: 'Saturated', cls: 'text-amber-700 font-medium' },
  avoid: { label: 'Avoid', cls: 'text-red-600 font-medium' },
};

export const RegionalDataTable: React.FC<RegionalDataTableProps> = ({
  summary,
  selectedRegionKey,
  onSelectRegion,
}) => {
  const [search, setSearch] = useState('');
  const [quadrantFilter, setQuadrantFilter] = useState<'all' | QuadrantCategory>('all');
  const [sortField, setSortField] = useState<SortField>('sales');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'name');
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = summary.regions.filter((r) => {
      if (quadrantFilter !== 'all' && r.quadrant !== quadrantFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q) ||
        (r.city?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      let va: number | string = a[sortField] ?? -Infinity;
      let vb: number | string = b[sortField] ?? -Infinity;
      if (sortField === 'name') {
        return sortAsc
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      }
      return sortAsc ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });
  }, [summary.regions, search, quadrantFilter, sortField, sortAsc]);

  const handleExportCsv = () => {
    const headers = [
      summary.granularity === 'state' ? 'State' : 'City',
      ...(summary.granularity === 'city' ? ['State'] : []),
      'Sales',
      'Profit',
      'Profit Margin %',
      'Orders',
      'Unique Customers',
      'Sales per Customer',
      'H2 Sales Growth %',
      'Quadrant',
    ];
    const lines = [headers.join(',')];
    for (const r of filteredRows) {
      const cols = [
        `"${r.name.replace(/"/g, '""')}"`,
        ...(summary.granularity === 'city' ? [`"${r.state.replace(/"/g, '""')}"`] : []),
        r.sales.toFixed(2),
        r.profit.toFixed(2),
        r.profitMargin.toFixed(2),
        String(r.orders),
        String(r.customers),
        r.salesPerCustomer.toFixed(2),
        r.salesGrowth !== null ? r.salesGrowth.toFixed(2) : '',
        QUADRANT_TEXT[r.quadrant].label,
      ];
      lines.push(cols.join(','));
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regional-summary-by-${summary.granularity}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSortHeader = (label: string, field: SortField, alignRight = true) => (
    <th
      className={`py-2.5 px-3 font-medium text-slate-600 select-none ${
        alignRight ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={() => handleSort(field)}
        className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap ${
          alignRight ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="w-3 h-3 text-slate-400" />
      </button>
    </th>
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Aggregated Totals by {summary.granularity === 'state' ? 'State' : 'City'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {filteredRows.length} of {summary.regions.length}{' '}
            {summary.granularity === 'state' ? 'states' : 'cities'} shown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${summary.granularity}...`}
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 w-44"
            />
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'expand', label: 'Expand' },
                { id: 'core', label: 'Core' },
                { id: 'saturated', label: 'Saturated' },
                { id: 'avoid', label: 'Avoid' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQuadrantFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quadrantFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto mt-2">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200">
              {renderSortHeader(summary.granularity === 'state' ? 'State' : 'City', 'name', false)}
              {renderSortHeader('Total Sales', 'sales')}
              {renderSortHeader('Net Profit', 'profit')}
              {renderSortHeader('Margin %', 'profitMargin')}
              {renderSortHeader('Orders', 'orders')}
              {renderSortHeader('Customers', 'customers')}
              {renderSortHeader('Sales / Cust', 'salesPerCustomer')}
              {renderSortHeader('H2 Growth', 'salesGrowth')}
              <th className="py-2.5 px-3 text-left font-medium text-slate-600">Classification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-500">
                  No regions match the current search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredRows.map((r: RegionMetrics) => {
                const isSelected = selectedRegionKey === r.key;
                return (
                  <tr
                    key={r.key}
                    onClick={() => onSelectRegion(r.key)}
                    className={`h-10 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {r.name}
                      {r.city && (
                        <span className="text-slate-400 font-normal ml-1.5">{r.state}</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(r.sales, summary.currencySymbol)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums ${
                        r.profit < 0 ? 'text-red-600 font-medium' : 'text-emerald-700'
                      }`}
                    >
                      {formatCurrency(r.profit, summary.currencySymbol)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums ${
                        r.profitMargin < 0 ? 'text-red-600' : 'text-slate-700'
                      }`}
                    >
                      {r.profitMargin.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.orders.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.customers.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(r.salesPerCustomer, summary.currencySymbol)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums ${
                        r.salesGrowth === null
                          ? 'text-slate-400'
                          : r.salesGrowth >= 0
                            ? 'text-emerald-700'
                            : 'text-red-600'
                      }`}
                    >
                      {formatPercent(r.salesGrowth, true)}
                    </td>
                    <td className={`py-2 px-3 whitespace-nowrap ${QUADRANT_TEXT[r.quadrant].cls}`}>
                      {QUADRANT_TEXT[r.quadrant].label}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
              <td className="py-2.5 px-3">All Analyzed Regions</td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {formatCurrency(summary.totalSales, summary.currencySymbol)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {formatCurrency(summary.totalProfit, summary.currencySymbol)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {summary.overallMargin.toFixed(1)}%
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {summary.totalOrders.toLocaleString()}
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {summary.totalCustomers.toLocaleString()}
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                {summary.totalCustomers > 0
                  ? formatCurrency(summary.totalSales / summary.totalCustomers, summary.currencySymbol)
                  : '—'}
              </td>
              <td className="py-2.5 px-3 text-right text-slate-400">—</td>
              <td className="py-2.5 px-3 text-slate-500 font-normal">
                {summary.regions.length} total
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
