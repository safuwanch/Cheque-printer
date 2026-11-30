import React, { useMemo, useRef, useState } from 'react';
import {
  Ban,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ChequeRecord,
  ChequeStatus,
  CurrencyConfig,
  SavedPayee,
} from '../types/cheque';
import { formatAmountFigures } from '../utils/numberToWords';

interface ChequeRegisterProps {
  records: ChequeRecord[];
  currencies: CurrencyConfig[];
  savedPayees: SavedPayee[];
  onLoadRecordIntoEditor: (record: ChequeRecord) => void;
  onUpdateRecordStatus: (id: string, status: ChequeStatus) => void;
  onDeleteRecord: (id: string) => void;
  onAddSavedPayee: (name: string, category: string, defaultAcPayee: boolean) => void;
  onDeleteSavedPayee: (id: string) => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
}

export const ChequeRegister: React.FC<ChequeRegisterProps> = ({
  records,
  currencies,
  savedPayees,
  onLoadRecordIntoEditor,
  onUpdateRecordStatus,
  onDeleteRecord,
  onAddSavedPayee,
  onDeleteSavedPayee,
  onExportBackupJson,
  onImportBackupJson,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ChequeStatus>('all');
  const [newPayeeName, setNewPayeeName] = useState('');
  const [newPayeeCategory, setNewPayeeCategory] = useState('Supplier');
  const backupFileRef = useRef<HTMLInputElement>(null);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rec.draft.payee.toLowerCase().includes(q) ||
        rec.draft.chequeNumber.toLowerCase().includes(q) ||
        rec.bankName.toLowerCase().includes(q) ||
        rec.draft.memo.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const totalPrintedAed = useMemo(() => {
    return records
      .filter((r) => r.status === 'printed' && r.draft.currencyCode === 'AED')
      .reduce((acc, r) => acc + (Number(r.draft.amount.replace(/,/g, '')) || 0), 0);
  }, [records]);

  const handleExportCsv = () => {
    const headers = [
      'Cheque No',
      'Date',
      'Status',
      'Bank',
      'Payee',
      'Currency',
      'Amount',
      'A/C Payee',
      'Printer',
      'Memo',
    ];
    const rows = filteredRecords.map((r) => [
      r.draft.chequeNumber,
      r.draft.date,
      r.status,
      r.bankName,
      r.draft.payee,
      r.draft.currencyCode,
      r.draft.amount,
      r.draft.isAcPayee ? 'Yes' : 'No',
      r.printerName,
      r.draft.memo,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cheque-register-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreatePayee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayeeName.trim()) return;
    onAddSavedPayee(newPayeeName.trim().toUpperCase(), newPayeeCategory.trim() || 'General', true);
    setNewPayeeName('');
  };

  const getDecimals = (code: string) =>
    currencies.find((c) => c.code === code)?.decimals ?? 2;

  return (
    <div className="space-y-6">
      {/* Compact Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4">
          <div className="text-xs font-medium text-slate-500">
            Printed Cheques
          </div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {records.filter((r) => r.status === 'printed').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4">
          <div className="text-xs font-medium text-slate-500">
            Total Issued (AED)
          </div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            AED {totalPrintedAed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Settings &amp; Layouts Backup
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Export or restore all bank layouts &amp; printer offsets
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onExportBackupJson}
              title="Export JSON Backup"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <input
              ref={backupFileRef}
              type="file"
              accept="application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportBackupJson(file);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupFileRef.current?.click()}
              title="Import JSON Backup"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Import
            </button>
          </div>
        </div>
      </div>

      {/* Main Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search payee, cheque no, bank..."
                className="h-8 pl-8 pr-3 w-64 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
              />
            </div>

            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {(['all', 'printed', 'draft', 'void'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            No cheque records match the current filter. Issue or save a cheque from the Print Cheque workspace to record it here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Cheque No.</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Payee &amp; Memo</th>
                  <th className="py-2.5 px-4">Bank</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRecords.map((rec) => {
                  const dec = getDecimals(rec.draft.currencyCode);
                  const formatted = formatAmountFigures(rec.draft.amount, dec);
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {rec.draft.chequeNumber || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {rec.draft.date}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900 truncate">
                          {rec.draft.payee}
                        </div>
                        {rec.draft.memo && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {rec.draft.memo}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {rec.bankName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {rec.draft.currencyCode} {formatted || '0.00'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            rec.status === 'printed'
                              ? 'text-emerald-700'
                              : rec.status === 'void'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {rec.status === 'printed'
                            ? 'Printed'
                            : rec.status === 'void'
                            ? 'Voided'
                            : 'Draft'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadRecordIntoEditor(rec)}
                            title="Load into Print Workspace"
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-rose-700"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Reprint
                          </button>
                          {rec.status !== 'void' && (
                            <button
                              type="button"
                              onClick={() => onUpdateRecordStatus(rec.id, 'void')}
                              title="Mark Void"
                              className="p-1 text-slate-400 hover:text-amber-700"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            title="Delete Entry"
                            className="p-1 text-slate-400 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Saved Payees Directory */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Saved Payees Directory
            </h3>
            <p className="text-xs text-slate-500">
              Frequently paid suppliers and landlords for instant autocomplete when printing cheques.
            </p>
          </div>
          <form onSubmit={handleCreatePayee} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newPayeeName}
              onChange={(e) => setNewPayeeName(e.target.value)}
              placeholder="Payee legal name..."
              className="h-8 px-2.5 w-52 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
            />
            <input
              type="text"
              value={newPayeeCategory}
              onChange={(e) => setNewPayeeCategory(e.target.value)}
              placeholder="Category"
              className="h-8 px-2.5 w-32 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Payee
            </button>
          </form>
        </div>

        <div className="divide-y divide-slate-100">
          {savedPayees.map((payee) => (
            <div
              key={payee.id}
              className="px-5 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-medium text-slate-900 truncate">
                  {payee.name}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-slate-500 shrink-0">{payee.category}</span>
              </div>
              <button
                type="button"
                onClick={() => onDeleteSavedPayee(payee.id)}
                className="p-1 text-slate-400 hover:text-rose-700"
                title="Remove saved payee"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
