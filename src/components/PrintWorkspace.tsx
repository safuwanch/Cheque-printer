import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Eye,
  FileCheck2,
  Printer,
  RotateCcw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BankTemplate,
  ChequeDraft,
  CurrencyConfig,
  PrinterProfile,
  SavedPayee,
  WorkspaceTab,
} from '../types/cheque';
import { amountToWords, formatAmountFigures } from '../utils/numberToWords';
import { ChequeSheet } from './ChequeSheet';
import { computeSheetPlacement } from './PrintOutput';

interface PrintWorkspaceProps {
  templates: BankTemplate[];
  activeTemplate: BankTemplate;
  onSelectTemplate: (id: string) => void;
  printers: PrinterProfile[];
  activePrinter: PrinterProfile;
  onSelectPrinter: (id: string) => void;
  currencies: CurrencyConfig[];
  activeCurrency: CurrencyConfig;
  draft: ChequeDraft;
  onChangeDraft: (patch: Partial<ChequeDraft>) => void;
  onResetDraft: () => void;
  savedPayees: SavedPayee[];
  onSavePayee: (name: string, defaultAcPayee: boolean) => void;
  onTriggerPrint: (calibrationMode: boolean) => void;
  onSaveDraftToRegister: () => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

export const PrintWorkspace: React.FC<PrintWorkspaceProps> = ({
  templates,
  activeTemplate,
  onSelectTemplate,
  printers,
  activePrinter,
  onSelectPrinter,
  currencies,
  activeCurrency,
  draft,
  onChangeDraft,
  onResetDraft,
  savedPayees,
  onSavePayee,
  onTriggerPrint,
  onSaveDraftToRegister,
  onNavigate,
}) => {
  const [showBankGuide, setShowBankGuide] = useState(true);
  const [pxPerMm, setPxPerMm] = useState(4.1);
  const [payeeMenuOpen, setPayeeMenuOpen] = useState(false);

  const autoWords = useMemo(
    () => amountToWords(draft.amount, activeCurrency),
    [draft.amount, activeCurrency]
  );

  const formattedFigures = useMemo(
    () => formatAmountFigures(draft.amount, activeCurrency.decimals),
    [draft.amount, activeCurrency.decimals]
  );

  const placement = useMemo(
    () => computeSheetPlacement(activePrinter, activeTemplate),
    [activePrinter, activeTemplate]
  );

  const filteredPayees = useMemo(() => {
    const q = draft.payee.trim().toLowerCase();
    if (!q) return savedPayees;
    return savedPayees.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [draft.payee, savedPayees]);

  const isAlreadySavedPayee = useMemo(
    () =>
      savedPayees.some(
        (p) => p.name.trim().toLowerCase() === draft.payee.trim().toLowerCase()
      ),
    [draft.payee, savedPayees]
  );

  const setQuickDate = (daysOffset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const iso = d.toISOString().slice(0, 10);
    onChangeDraft({ date: iso });
  };

  const incrementChequeNumber = () => {
    const numStr = draft.chequeNumber.trim();
    const match = numStr.match(/^(\D*)(\d+)$/);
    if (!match) {
      onChangeDraft({ chequeNumber: '000001' });
      return;
    }
    const prefix = match[1];
    const digits = match[2];
    const next = String(Number(digits) + 1).padStart(digits.length, '0');
    onChangeDraft({ chequeNumber: `${prefix}${next}` });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Cheque Entry Form */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {/* Bank & Printer Selection Row */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Bank &amp; Printer Configuration
            </h2>
            <button
              type="button"
              onClick={onResetDraft}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Form
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Bank Template
              </label>
              <select
                value={activeTemplate.id}
                onChange={(e) => onSelectTemplate(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.bankCode} — {t.bankName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Printer Profile
              </label>
              <select
                value={activePrinter.id}
                onChange={(e) => onSelectPrinter(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              >
                {printers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Cheque Data Inputs */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Cheque Date
                </label>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <button
                    type="button"
                    onClick={() => setQuickDate(0)}
                    className="hover:text-rose-700 underline-offset-2 hover:underline"
                  >
                    Today
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setQuickDate(30)}
                    className="hover:text-rose-700 underline-offset-2 hover:underline"
                  >
                    +30d
                  </button>
                </div>
              </div>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => onChangeDraft({ date: e.target.value })}
                className="w-full h-9 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Cheque Leaf No.
                </label>
                <button
                  type="button"
                  onClick={incrementChequeNumber}
                  className="text-[11px] text-slate-500 hover:text-rose-700 underline-offset-2 hover:underline"
                >
                  Next +1
                </button>
              </div>
              <input
                type="text"
                value={draft.chequeNumber}
                onChange={(e) =>
                  onChangeDraft({ chequeNumber: e.target.value })
                }
                placeholder="004822"
                className="w-full h-9 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              />
            </div>
          </div>

          {/* Payee Field with Saved Directory Autocomplete */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-600">
                Payee Name (Pay to the order of)
              </label>
              {draft.payee.trim() && !isAlreadySavedPayee && (
                <button
                  type="button"
                  onClick={() =>
                    onSavePayee(draft.payee.trim().toUpperCase(), draft.isAcPayee)
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 hover:text-rose-800"
                >
                  <BookmarkPlus className="w-3 h-3" />
                  Save Payee
                </button>
              )}
            </div>
            <input
              type="text"
              value={draft.payee}
              onFocus={() => setPayeeMenuOpen(true)}
              onBlur={() => setTimeout(() => setPayeeMenuOpen(false), 160)}
              onChange={(e) => onChangeDraft({ payee: e.target.value })}
              placeholder="e.g. AL FUTTAIM LOGISTICS LLC"
              className="w-full h-9 px-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
            />
            {payeeMenuOpen && filteredPayees.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-30 max-h-44 overflow-y-auto divide-y divide-slate-100">
                {filteredPayees.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={() => {
                      onChangeDraft({
                        payee: p.name,
                        isAcPayee: p.defaultAcPayee,
                      });
                      setPayeeMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-medium text-slate-900 truncate">
                      {p.name}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {p.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Amount & Currency */}
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Currency
              </label>
              <select
                value={draft.currencyCode}
                onChange={(e) =>
                  onChangeDraft({ currencyCode: e.target.value })
                }
                className="w-full h-9 px-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.majorPlural})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-8">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Amount in Figures
                </label>
                {formattedFigures && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {activeCurrency.code} {formattedFigures}
                  </span>
                )}
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={draft.amount}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.,]/g, '');
                  onChangeDraft({ amount: cleaned });
                }}
                placeholder="25450.75"
                className="w-full h-9 px-2.5 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
              />
            </div>
          </div>

          {/* Amount in Words (Auto + Override) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-600">
                Amount in Words
              </label>
              {draft.customAmountWords.trim() ? (
                <button
                  type="button"
                  onClick={() => onChangeDraft({ customAmountWords: '' })}
                  className="text-[11px] font-medium text-rose-700 hover:underline"
                >
                  Revert to Auto
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Auto-converted ({activeCurrency.code})
                </span>
              )}
            </div>
            <textarea
              rows={2}
              value={draft.customAmountWords || autoWords}
              onChange={(e) =>
                onChangeDraft({ customAmountWords: e.target.value })
              }
              placeholder="Enter numeric amount above to auto-generate words..."
              className="w-full px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700 resize-none"
            />
          </div>
        </div>

        {/* Security & Stamp Options */}
        <div className="p-5 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.isAcPayee}
                onChange={(e) =>
                  onChangeDraft({ isAcPayee: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 accent-rose-700"
              />
              <span className="text-xs font-medium text-slate-800">
                Cross Cheque (A/C Payee)
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.strikeBearer}
                onChange={(e) =>
                  onChangeDraft({ strikeBearer: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 accent-rose-700"
              />
              <span className="text-xs font-medium text-slate-800">
                Strike &ldquo;Or Bearer&rdquo;
              </span>
            </label>
          </div>

          {draft.isAcPayee && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Crossing Label
                </label>
                <input
                  type="text"
                  value={draft.crossingText}
                  onChange={(e) =>
                    onChangeDraft({ crossingText: e.target.value })
                  }
                  className="w-full h-8 px-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Register Memo (Non-Printing)
                </label>
                <input
                  type="text"
                  value={draft.memo}
                  onChange={(e) => onChangeDraft({ memo: e.target.value })}
                  placeholder="Invoice # or payment note"
                  className="w-full h-8 px-2.5 text-xs text-slate-800 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
                />
              </div>
            </div>
          )}

          <div className="pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.showCompanyStamp}
                onChange={(e) =>
                  onChangeDraft({ showCompanyStamp: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 accent-rose-700"
              />
              <span className="text-xs font-medium text-slate-800">
                Print Company Signatory Header
              </span>
            </label>
            {draft.showCompanyStamp && (
              <input
                type="text"
                value={draft.companyStampText}
                onChange={(e) =>
                  onChangeDraft({ companyStampText: e.target.value })
                }
                placeholder="e.g. FOR AL NOOR GENERAL TRADING LLC"
                className="mt-2 w-full h-8 px-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
              />
            )}
          </div>
        </div>
      </section>

      {/* Right Column: Live Millimeter Preview & Print Execution */}
      <section className="xl:col-span-7 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Preview Toolbar */}
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                {activeTemplate.bankName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-500">
                {activeTemplate.widthMm} × {activeTemplate.heightMm} mm
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Guide vs Ink-Only Segmented Switch */}
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowBankGuide(true)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    showBankGuide
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bank Guide
                </button>
                <button
                  type="button"
                  onClick={() => setShowBankGuide(false)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    !showBankGuide
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ink Only
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="inline-flex items-center border border-slate-200 rounded-md bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setPxPerMm((z) => Math.max(2.6, Number((z - 0.3).toFixed(1))))
                  }
                  aria-label="Zoom out"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-[11px] font-mono tabular-nums text-slate-600 border-x border-slate-200">
                  {Math.round((pxPerMm / 3.78) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPxPerMm((z) => Math.min(5.5, Number((z + 0.3).toFixed(1))))
                  }
                  aria-label="Zoom in"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Drafting Mat Viewport */}
          <div className="bg-slate-100/90 p-6 sm:p-8 overflow-x-auto flex justify-center items-center min-h-[390px]">
            <ChequeSheet
              template={activeTemplate}
              draft={draft}
              currency={activeCurrency}
              mode="preview"
              pxPerMm={pxPerMm}
              showBankGuide={showBankGuide}
            />
          </div>

          {/* Action Bar Below Canvas */}
          <div className="px-5 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('designer')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3.5 h-3.5" />
                Adjust Field Positions
              </button>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={onSaveDraftToRegister}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Save Draft
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onTriggerPrint(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                Test Sheet (Plain A4)
              </button>
              <button
                type="button"
                onClick={() => onTriggerPrint(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-rose-700 rounded-md hover:bg-rose-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Cheque
              </button>
            </div>
          </div>
        </div>

        {/* Active Printer Readiness Summary Strip */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-900">
                  Active Printer: {activePrinter.name}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  Offset X {activePrinter.offsetXMm >= 0 ? '+' : ''}
                  {activePrinter.offsetXMm.toFixed(1)} mm / Y{' '}
                  {activePrinter.offsetYMm >= 0 ? '+' : ''}
                  {activePrinter.offsetYMm.toFixed(1)} mm
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  Scale {activePrinter.scalePercent}%
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activePrinter.instructions}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" />
                  Feed: {placement.entryEdgeLabel}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" />
                  Print Dialog: Margins None &amp; Scale 100%
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('printers')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Calibrate Printer
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
