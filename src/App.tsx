import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Menu,
  Printer,
  Ruler,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BUILT_IN_BANK_TEMPLATES,
  BUILT_IN_PRINTER_PROFILES,
  CURRENCIES,
  INITIAL_CHEQUE_REGISTER,
  INITIAL_SAVED_PAYEES,
} from './data/presets';
import {
  BankTemplate,
  ChequeDraft,
  ChequeRecord,
  ChequeStatus,
  PrinterProfile,
  SavedPayee,
  WorkspaceTab,
} from './types/cheque';
import { PrintWorkspace } from './components/PrintWorkspace';
import { LayoutDesigner } from './components/LayoutDesigner';
import { PrinterCalibration } from './components/PrinterCalibration';
import { ChequeRegister } from './components/ChequeRegister';
import { PrintOutput } from './components/PrintOutput';

const STORAGE_KEYS = {
  templates: 'chequecraft_templates_v1',
  printers: 'chequecraft_printers_v1',
  activeTemplateId: 'chequecraft_active_template_v1',
  activePrinterId: 'chequecraft_active_printer_v1',
  register: 'chequecraft_register_v1',
  payees: 'chequecraft_payees_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialDraft(): ChequeDraft {
  return {
    chequeNumber: '004822',
    date: getTodayIso(),
    payee: 'AL FUTTAIM LOGISTICS LLC',
    amount: '25450.75',
    currencyCode: 'AED',
    customAmountWords: '',
    isAcPayee: true,
    crossingText: 'A/C PAYEE ONLY',
    strikeBearer: true,
    companyStampText: '',
    showCompanyStamp: false,
    memo: '',
  };
}

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'print',
    label: 'Print Cheque',
    breadcrumb: 'Issue & Print',
    icon: Printer,
  },
  {
    id: 'designer',
    label: 'Layout Designer',
    breadcrumb: 'Template Customization',
    icon: Ruler,
  },
  {
    id: 'printers',
    label: 'Printers & Calibration',
    breadcrumb: 'Hardware Calibration',
    icon: SlidersHorizontal,
  },
  {
    id: 'register',
    label: 'Cheque Register',
    breadcrumb: 'Ledger & Payees',
    icon: FileSpreadsheet,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('print');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [templates, setTemplates] = useState<BankTemplate[]>(() =>
    loadFromStorage(STORAGE_KEYS.templates, BUILT_IN_BANK_TEMPLATES)
  );
  const [printers, setPrinters] = useState<PrinterProfile[]>(() =>
    loadFromStorage(STORAGE_KEYS.printers, BUILT_IN_PRINTER_PROFILES)
  );
  const [activeTemplateId, setActiveTemplateId] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.activeTemplateId, 'adcb-uae-standard')
  );
  const [activePrinterId, setActivePrinterId] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.activePrinterId, 'canon-mf645cx-mp-portrait')
  );
  const [records, setRecords] = useState<ChequeRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.register, INITIAL_CHEQUE_REGISTER)
  );
  const [savedPayees, setSavedPayees] = useState<SavedPayee[]>(() =>
    loadFromStorage(STORAGE_KEYS.payees, INITIAL_SAVED_PAYEES)
  );

  const [draft, setDraft] = useState<ChequeDraft>(createInitialDraft);
  const [printCalibrationMode, setPrintCalibrationMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Persist workspace state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(templates));
    } catch {
      // ignore quota errors from large scanned images
    }
  }, [templates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.printers, JSON.stringify(printers));
    } catch {
      // ignore
    }
  }, [printers]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.activeTemplateId,
      JSON.stringify(activeTemplateId)
    );
  }, [activeTemplateId]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.activePrinterId,
      JSON.stringify(activePrinterId)
    );
  }, [activePrinterId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.register, JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.payees, JSON.stringify(savedPayees));
  }, [savedPayees]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) || templates[0],
    [templates, activeTemplateId]
  );

  const activePrinter = useMemo(
    () => printers.find((p) => p.id === activePrinterId) || printers[0],
    [printers, activePrinterId]
  );

  const activeCurrency = useMemo(
    () =>
      CURRENCIES.find((c) => c.code === draft.currencyCode) || CURRENCIES[0],
    [draft.currencyCode]
  );

  const handleChangeDraft = (patch: Partial<ChequeDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectTemplate = (id: string) => {
    setActiveTemplateId(id);
    const found = templates.find((t) => t.id === id);
    if (found && found.defaultCurrency) {
      setDraft((prev) => ({ ...prev, currencyCode: found.defaultCurrency }));
    }
  };

  const handleUpdateTemplate = (updated: BankTemplate) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleDuplicateTemplate = (source: BankTemplate) => {
    const newId = `bank-${Date.now()}`;
    const clone: BankTemplate = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      bankName: `${source.bankName} (Custom)`,
      isBuiltIn: false,
    };
    setTemplates((prev) => [...prev, clone]);
    setActiveTemplateId(newId);
    showToast(`Cloned template "${clone.bankName}"`);
  };

  const handleCreateBlankTemplate = () => {
    const base = BUILT_IN_BANK_TEMPLATES[BUILT_IN_BANK_TEMPLATES.length - 1];
    const newId = `bank-${Date.now()}`;
    const fresh: BankTemplate = {
      ...JSON.parse(JSON.stringify(base)),
      id: newId,
      bankCode: 'NEW',
      bankName: 'Custom Bank Layout',
      isBuiltIn: false,
    };
    setTemplates((prev) => [...prev, fresh]);
    setActiveTemplateId(newId);
    showToast('Created new custom bank template');
  };

  const handleDeleteTemplate = (id: string) => {
    if (templates.length <= 1) return;
    const remaining = templates.filter((t) => t.id !== id);
    setTemplates(remaining);
    if (activeTemplateId === id) {
      setActiveTemplateId(remaining[0].id);
    }
    showToast('Deleted custom bank template');
  };

  const handleResetTemplateToDefault = (id: string) => {
    const factory = BUILT_IN_BANK_TEMPLATES.find((t) => t.id === id);
    if (!factory) return;
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === id ? JSON.parse(JSON.stringify(factory)) : t
      )
    );
    showToast(`Reset ${factory.bankCode} coordinates to factory defaults`);
  };

  // Printer CRUD
  const handleUpdatePrinter = (updated: PrinterProfile) => {
    setPrinters((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  const handleDuplicatePrinter = (source: PrinterProfile) => {
    const newId = `printer-${Date.now()}`;
    const clone: PrinterProfile = {
      ...source,
      id: newId,
      name: `${source.name} (Copy)`,
      isBuiltIn: false,
    };
    setPrinters((prev) => [...prev, clone]);
    setActivePrinterId(newId);
    showToast(`Duplicated printer profile "${clone.name}"`);
  };

  const handleCreatePrinter = () => {
    const newId = `printer-${Date.now()}`;
    const fresh: PrinterProfile = {
      id: newId,
      name: 'Custom Office Printer (A4)',
      model: 'Universal Laser / Inkjet',
      tray: 'Manual Feed Tray',
      paperSize: 'a4',
      feedAlignment: 'center_portrait_cw',
      flip180: false,
      offsetXMm: 0,
      offsetYMm: 0,
      scalePercent: 100,
      instructions:
        'Load cheque centered in manual feed tray, set print dialog to A4, Scale 100%, Margins None.',
      isBuiltIn: false,
    };
    setPrinters((prev) => [...prev, fresh]);
    setActivePrinterId(newId);
    showToast('Added new custom printer profile');
  };

  const handleDeletePrinter = (id: string) => {
    if (printers.length <= 1) return;
    const remaining = printers.filter((p) => p.id !== id);
    setPrinters(remaining);
    if (activePrinterId === id) {
      setActivePrinterId(remaining[0].id);
    }
    showToast('Removed custom printer profile');
  };

  // Trigger Browser Print (Cheque or Calibration Test Sheet)
  const handleTriggerPrint = (calibrationMode: boolean) => {
    if (!calibrationMode && (!draft.payee.trim() || !draft.amount.trim())) {
      showToast('Enter both Payee Name and Amount before printing a real cheque.');
      return;
    }

    setPrintCalibrationMode(calibrationMode);

    if (!calibrationMode) {
      const newRecord: ChequeRecord = {
        id: `rec-${Date.now()}`,
        createdAt: new Date().toISOString(),
        printedAt: new Date().toISOString(),
        status: 'printed',
        bankTemplateId: activeTemplate.id,
        bankName: activeTemplate.bankName,
        printerProfileId: activePrinter.id,
        printerName: activePrinter.name,
        draft: { ...draft },
      };
      setRecords((prev) => [newRecord, ...prev]);
    }

    // Allow React to flush PrintOutput DOM + dynamic @page style before opening native print dialog
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 80);
    });
  };

  const handleSaveDraftToRegister = () => {
    if (!draft.payee.trim()) {
      showToast('Enter a Payee Name to save a cheque draft.');
      return;
    }
    const newRecord: ChequeRecord = {
      id: `rec-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'draft',
      bankTemplateId: activeTemplate.id,
      bankName: activeTemplate.bankName,
      printerProfileId: activePrinter.id,
      printerName: activePrinter.name,
      draft: { ...draft },
    };
    setRecords((prev) => [newRecord, ...prev]);
    showToast('Saved cheque draft to Cheque Register');
  };

  const handleSavePayee = (
    name: string,
    category: string,
    defaultAcPayee: boolean
  ) => {
    const exists = savedPayees.some(
      (p) => p.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (exists) {
      showToast('Payee is already saved in directory');
      return;
    }
    setSavedPayees((prev) => [
      { id: `payee-${Date.now()}`, name, category, defaultAcPayee },
      ...prev,
    ]);
    showToast(`Saved "${name}" to Payees Directory`);
  };

  const handleLoadRecordIntoEditor = (record: ChequeRecord) => {
    setDraft({ ...record.draft });
    if (templates.some((t) => t.id === record.bankTemplateId)) {
      setActiveTemplateId(record.bankTemplateId);
    }
    if (printers.some((p) => p.id === record.printerProfileId)) {
      setActivePrinterId(record.printerProfileId);
    }
    setActiveTab('print');
    showToast(`Loaded cheque #${record.draft.chequeNumber || 'draft'} for printing`);
  };

  const handleUpdateRecordStatus = (id: string, status: ChequeStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    showToast(`Updated cheque status to ${status}`);
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    showToast('Removed entry from cheque register');
  };

  const handleExportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      templates,
      printers,
      activeTemplateId,
      activePrinterId,
      savedPayees,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chequecraft-backup-${getTodayIso()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported layouts, printer calibrations, and register backup');
  };

  const handleImportBackupJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.templates) && parsed.templates.length > 0) {
          setTemplates(parsed.templates);
        }
        if (Array.isArray(parsed.printers) && parsed.printers.length > 0) {
          setPrinters(parsed.printers);
        }
        if (typeof parsed.activeTemplateId === 'string') {
          setActiveTemplateId(parsed.activeTemplateId);
        }
        if (typeof parsed.activePrinterId === 'string') {
          setActivePrinterId(parsed.activePrinterId);
        }
        if (Array.isArray(parsed.savedPayees)) {
          setSavedPayees(parsed.savedPayees);
        }
        if (Array.isArray(parsed.records)) {
          setRecords(parsed.records);
        }
        showToast('Restored backup configuration successfully');
      } catch {
        showToast('Could not parse backup JSON file');
      }
    };
    reader.readAsText(file);
  };

  const currentNavItem =
    NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <>
      {/* Main Interactive Workspace (Hidden automatically during window.print) */}
      <div className="no-print min-h-screen flex bg-slate-50 text-slate-900">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-slate-200">
          <div className="h-14 px-5 flex items-center border-b border-slate-200">
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              ChequeCraft
            </span>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quiet Active Setup Reference */}
          <div className="p-4 border-t border-slate-200 space-y-2.5 text-xs">
            <div>
              <div className="text-[11px] text-slate-400">Active Bank</div>
              <div className="font-semibold text-slate-800 truncate mt-0.5">
                {activeTemplate.bankCode} · {activeTemplate.widthMm}×{activeTemplate.heightMm} mm
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Active Printer</div>
              <div className="font-medium text-slate-700 truncate mt-0.5">
                {activePrinter.model}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                X {activePrinter.offsetXMm >= 0 ? '+' : ''}
                {activePrinter.offsetXMm} / Y {activePrinter.offsetYMm >= 0 ? '+' : ''}
                {activePrinter.offsetYMm} mm
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
              <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  ChequeCraft
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-md transition-colors ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Right Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar Contract: Breadcrumb Left — Primary Action Right */}
          <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-6 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
                <span className="font-semibold text-slate-900 whitespace-nowrap">
                  {currentNavItem.label}
                </span>
                <span aria-hidden="true">/</span>
                <span className="truncate">{activeTemplate.bankCode}</span>
                <span aria-hidden="true" className="hidden sm:inline">
                  /
                </span>
                <span className="hidden sm:inline truncate">
                  {activePrinter.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleTriggerPrint(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-rose-700 rounded-md hover:bg-rose-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Cheque
              </button>
            </div>
          </header>

          {/* Main Workspace Viewport */}
          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
            {activeTab === 'print' && (
              <PrintWorkspace
                templates={templates}
                activeTemplate={activeTemplate}
                onSelectTemplate={handleSelectTemplate}
                printers={printers}
                activePrinter={activePrinter}
                onSelectPrinter={setActivePrinterId}
                currencies={CURRENCIES}
                activeCurrency={activeCurrency}
                draft={draft}
                onChangeDraft={handleChangeDraft}
                onResetDraft={() =>
                  setDraft({
                    ...createInitialDraft(),
                    payee: '',
                    amount: '',
                    memo: '',
                  })
                }
                savedPayees={savedPayees}
                onSavePayee={(name, defaultAcPayee) =>
                  handleSavePayee(name, 'General', defaultAcPayee)
                }
                onTriggerPrint={handleTriggerPrint}
                onSaveDraftToRegister={handleSaveDraftToRegister}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'designer' && (
              <LayoutDesigner
                templates={templates}
                activeTemplate={activeTemplate}
                onSelectTemplate={handleSelectTemplate}
                onUpdateTemplate={handleUpdateTemplate}
                onDuplicateTemplate={handleDuplicateTemplate}
                onCreateBlankTemplate={handleCreateBlankTemplate}
                onDeleteTemplate={handleDeleteTemplate}
                onResetTemplateToDefault={handleResetTemplateToDefault}
                draft={draft}
                currency={activeCurrency}
              />
            )}

            {activeTab === 'printers' && (
              <PrinterCalibration
                printers={printers}
                activePrinter={activePrinter}
                activeTemplate={activeTemplate}
                onSelectPrinter={setActivePrinterId}
                onUpdatePrinter={handleUpdatePrinter}
                onDuplicatePrinter={handleDuplicatePrinter}
                onCreatePrinter={handleCreatePrinter}
                onDeletePrinter={handleDeletePrinter}
                onTriggerCalibrationPrint={() => handleTriggerPrint(true)}
              />
            )}

            {activeTab === 'register' && (
              <ChequeRegister
                records={records}
                currencies={CURRENCIES}
                savedPayees={savedPayees}
                onLoadRecordIntoEditor={handleLoadRecordIntoEditor}
                onUpdateRecordStatus={handleUpdateRecordStatus}
                onDeleteRecord={handleDeleteRecord}
                onAddSavedPayee={handleSavePayee}
                onDeleteSavedPayee={(id) => {
                  setSavedPayees((prev) => prev.filter((p) => p.id !== id));
                  showToast('Removed payee from directory');
                }}
                onExportBackupJson={handleExportBackupJson}
                onImportBackupJson={handleImportBackupJson}
              />
            )}
          </main>
        </div>

        {/* Transient Action Confirmation Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-lg border border-slate-700"
          >
            {toastMessage}
          </div>
        )}
      </div>

      {/* Physical Millimeter-Exact Print Output Layer (Visible ONLY during printing) */}
      <PrintOutput
        template={activeTemplate}
        printer={activePrinter}
        draft={draft}
        currency={activeCurrency}
        calibrationMode={printCalibrationMode}
      />
    </>
  );
}
