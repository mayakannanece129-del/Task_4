import React, { useMemo, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { AnalysisSummary } from '../types/analytics';
import { generateGoogleDocsReport } from '../utils/analytics';

interface ReportExportModalProps {
  open: boolean;
  onClose: () => void;
  summary: AnalysisSummary;
  datasetName: string;
}

export const ReportExportModal: React.FC<ReportExportModalProps> = ({
  open,
  onClose,
  summary,
  datasetName,
}) => {
  const [copied, setCopied] = useState(false);

  const reportText = useMemo(
    () => generateGoogleDocsReport(summary, datasetName),
    [summary, datasetName]
  );

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = reportText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const checklist = [
    {
      label: 'Map includes explicit legend and color scale',
      done: true,
    },
    {
      label: 'Written definitions of Demand and Presence documented',
      done: true,
    },
    {
      label: `3 expansion recommendations backed by numbers (${summary.expandRecommendations.length}/3)`,
      done: summary.expandRecommendations.length === 3,
    },
    {
      label: `2 areas to avoid backed by numbers (${summary.avoidRecommendations.length}/2)`,
      done: summary.avoidRecommendations.length === 2,
    },
    {
      label: 'At least one data limitation explained',
      done: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-report-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="export-report-title" className="text-lg font-semibold text-slate-900">
              Submission Report & Verification
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Copy this structured summary into Google Docs alongside your exported map PNG
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Submission Checklist */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-2.5">
              Pre-Submission Checklist
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {checklist.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <Check
                    className={`w-3.5 h-3.5 shrink-0 ${
                      item.done ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Formatted Text Preview */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-700">
                Google Docs Summary Draft
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied to Clipboard' : 'Copy Report Text'}
              </button>
            </div>
            <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {reportText}
            </pre>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
