import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { ColumnMapping } from '../types/analytics';
import {
  SAMPLE_CITY_COORDINATES_CSV,
  SAMPLE_INDIA_SALES_CSV,
} from '../data/sampleIndiaSales';

interface DataImportPanelProps {
  open: boolean;
  onClose: () => void;
  isCustomDataset: boolean;
  onResetDefault: () => void;
  onUploadSalesCsv: (fileName: string, text: string) => void;
  onUploadCoordsCsv: (fileName: string, text: string) => void;
  pendingHeaders: string[] | null;
  pendingMapping: ColumnMapping | null;
  onConfirmMapping: (mapping: ColumnMapping) => void;
  onCancelMapping: () => void;
  uploadError: string | null;
}

export const DataImportPanel: React.FC<DataImportPanelProps> = ({
  open,
  onClose,
  isCustomDataset,
  onResetDefault,
  onUploadSalesCsv,
  onUploadCoordsCsv,
  pendingHeaders,
  pendingMapping,
  onConfirmMapping,
  onCancelMapping,
  uploadError,
}) => {
  const salesInputRef = useRef<HTMLInputElement | null>(null);
  const coordsInputRef = useRef<HTMLInputElement | null>(null);
  const [draftMapping, setDraftMapping] = useState<ColumnMapping | null>(pendingMapping);

  React.useEffect(() => {
    setDraftMapping(pendingMapping);
  }, [pendingMapping]);

  if (!open) return null;

  const handleFile = (file: File, target: 'sales' | 'coords') => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (target === 'sales') onUploadSalesCsv(file.name, text);
      else onUploadCoordsCsv(file.name, text);
    };
    reader.readAsText(file);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Dataset Sources & CSV Import
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload <span className="font-mono">store_sales_india.csv</span>, Kaggle{' '}
            <span className="font-mono">Sample Superstore.csv</span>, or any sales dataset with
            State/City columns.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dataset panel"
          className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {uploadError && (
        <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {pendingHeaders && draftMapping ? (
        <div className="mt-4 space-y-4">
          <div className="text-xs font-medium text-slate-800">
            Verify detected CSV columns before running regional aggregation:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {(
              [
                { key: 'state', label: 'State / Province (Required)' },
                { key: 'city', label: 'City' },
                { key: 'sales', label: 'Sales / Revenue (Required)' },
                { key: 'profit', label: 'Profit' },
                { key: 'orderId', label: 'Order ID' },
                { key: 'customerId', label: 'Customer ID / Name' },
                { key: 'orderDate', label: 'Order Date (for Growth)' },
                { key: 'category', label: 'Category' },
              ] as { key: keyof ColumnMapping; label: string }[]
            ).map((field) => (
              <label key={field.key} className="block">
                <span className="text-slate-600 block mb-1">{field.label}</span>
                <select
                  value={draftMapping[field.key]}
                  onChange={(e) =>
                    setDraftMapping({ ...draftMapping, [field.key]: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  <option value="">— Not mapped —</option>
                  {pendingHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancelMapping}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirmMapping(draftMapping)}
              className="px-4 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              Apply Column Mapping
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {/* Upload Sales CSV */}
          <div className="border border-dashed border-slate-300 rounded-lg p-4 flex flex-col justify-between bg-slate-50/50">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                <span>1. Sales Transactions CSV</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Accepts store_sales_india.csv or Sample Superstore.csv
              </p>
            </div>
            <div className="mt-4">
              <input
                ref={salesInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f, 'sales');
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => salesInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Sales CSV
              </button>
            </div>
          </div>

          {/* Upload City Coordinates CSV */}
          <div className="border border-dashed border-slate-300 rounded-lg p-4 flex flex-col justify-between bg-slate-50/50">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                <span>2. City Coordinates CSV (Optional)</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Columns: city, state, latitude, longitude for pin overlay
              </p>
            </div>
            <div className="mt-4">
              <input
                ref={coordsInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f, 'coords');
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => coordsInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Coordinates CSV
              </button>
            </div>
          </div>

          {/* Built-in Sample Files */}
          <div className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between bg-white">
            <div>
              <div className="text-xs font-semibold text-slate-900">
                Built-in Sample Project Files
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Inspect or reuse the pre-loaded India retail dataset & coordinates.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadFile('store_sales_india.csv', SAMPLE_INDIA_SALES_CSV)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                store_sales_india.csv
              </button>
              <button
                type="button"
                onClick={() => downloadFile('city_coordinates.csv', SAMPLE_CITY_COORDINATES_CSV)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                city_coordinates.csv
              </button>
              {isCustomDataset && (
                <button
                  type="button"
                  onClick={onResetDefault}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Default
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
