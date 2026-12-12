import React from 'react';
import { ArrowUpRight, AlertTriangle, Info } from 'lucide-react';
import { AnalysisSummary, ExpansionRecommendation } from '../types/analytics';
import { formatCurrency, formatPercent } from '../utils/analytics';

interface RecommendationsPanelProps {
  summary: AnalysisSummary;
  selectedRegionKey: string | null;
  onSelectRegion: (key: string) => void;
}

const RecommendationRow: React.FC<{
  rec: ExpansionRecommendation;
  currencySymbol: string;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ rec, currencySymbol, isSelected, onSelect }) => {
  const { region, type, rank, headline, rationale } = rec;
  const isExpand = type === 'expand';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
        isSelected
          ? 'border-slate-900 bg-slate-50'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums font-semibold text-slate-700">
              0{rank}
            </span>
            <span aria-hidden="true">·</span>
            <span className={isExpand ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
              {isExpand ? 'Recommended for Expansion' : 'Recommended to Avoid'}
            </span>
          </div>
          <h4 className="text-base font-semibold text-slate-900 mt-1">
            {region.name}
            {region.city ? `, ${region.state}` : ''}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">{headline}</p>
        </div>
        {isExpand ? (
          <ArrowUpRight className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-1" />
        )}
      </div>

      <p className="text-xs text-slate-600 leading-relaxed mt-2.5">{rationale}</p>

      <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-3 sm:grid-cols-7 gap-3 text-xs">
        <div>
          <div className="text-slate-500">Sales</div>
          <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
            {formatCurrency(region.sales, currencySymbol, true)}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Profit</div>
          <div
            className={`font-mono tabular-nums font-semibold mt-0.5 ${
              region.profit < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatCurrency(region.profit, currencySymbol, true)}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Margin</div>
          <div
            className={`font-mono tabular-nums font-medium mt-0.5 ${
              region.profitMargin < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {region.profitMargin.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-slate-500">Customers</div>
          <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
            {region.customers}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Orders</div>
          <div className="font-mono tabular-nums text-slate-900 mt-0.5">{region.orders}</div>
        </div>
        <div>
          <div className="text-slate-500">Sales / Cust</div>
          <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
            {formatCurrency(region.salesPerCustomer, currencySymbol, true)}
          </div>
        </div>
        <div>
          <div className="text-slate-500">H2 Growth</div>
          <div
            className={`font-mono tabular-nums font-medium mt-0.5 ${
              (region.salesGrowth ?? 0) >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatPercent(region.salesGrowth, true)}
          </div>
        </div>
      </div>
    </button>
  );
};

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  summary,
  selectedRegionKey,
  onSelectRegion,
}) => {
  return (
    <section id="recommendations" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3 Expansion Targets */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">
              Top 3 Areas for Expansion
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              High demand per customer combined with low current market presence and healthy margins
            </p>
          </div>
          <div className="mt-4 space-y-3">
            {summary.expandRecommendations.map((rec) => (
              <RecommendationRow
                key={rec.region.key}
                rec={rec}
                currencySymbol={summary.currencySymbol}
                isSelected={selectedRegionKey === rec.region.key}
                onSelect={() => onSelectRegion(rec.region.key)}
              />
            ))}
          </div>
        </div>

        {/* 2 Areas to Avoid */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">
              2 Areas to Avoid
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Negative or compressed profit margins paired with low demand intensity
            </p>
          </div>
          <div className="mt-4 space-y-3">
            {summary.avoidRecommendations.map((rec) => (
              <RecommendationRow
                key={rec.region.key}
                rec={rec}
                currencySymbol={summary.currencySymbol}
                isSelected={selectedRegionKey === rec.region.key}
                onSelect={() => onSelectRegion(rec.region.key)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Data Limitation Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Data Limitations & Analytical Caveats
            </h3>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
              <p>
                <strong className="font-medium text-slate-900">
                  1. Small-Sample Bias in Low-Presence Markets:
                </strong>{' '}
                Because demand relies on Sales per Customer, territories with very few customers
                ({summary.lowSampleRegions.length} {summary.granularity}s in this dataset have fewer
                than 10 unique customers) are sensitive to outlier bulk orders. High average spend
                from 5–10 accounts does not guarantee broad consumer demand without validating order
                frequency across a wider buyer base.
              </p>
              <p>
                <strong className="font-medium text-slate-900">
                  2. Missing Total Addressable Market (TAM) & Cost Context:
                </strong>{' '}
                Transaction records reflect only captured internal sales and exclude regional
                population, household income, local competitor density, and store-opening fixed costs
                (warehousing, regional marketing CAC, and last-mile shipping SLAs).
                {summary.missingCoordCities > 0 &&
                  ` Additionally, ${summary.missingCoordCities} cities lacked coordinate matches in city_coordinates.csv.`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
