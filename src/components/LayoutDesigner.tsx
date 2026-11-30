import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Grid,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  BankTemplate,
  ChequeDraft,
  CurrencyConfig,
  CustomField,
  DateFormatMode,
  FieldConfig,
  FontChoice,
  StandardFieldKey,
  TextAlign,
  TextCase,
} from '../types/cheque';
import { ChequeSheet, SelectedFieldRef } from './ChequeSheet';

interface LayoutDesignerProps {
  templates: BankTemplate[];
  activeTemplate: BankTemplate;
  onSelectTemplate: (id: string) => void;
  onUpdateTemplate: (updated: BankTemplate) => void;
  onDuplicateTemplate: (source: BankTemplate) => void;
  onCreateBlankTemplate: () => void;
  onDeleteTemplate: (id: string) => void;
  onResetTemplateToDefault: (id: string) => void;
  draft: ChequeDraft;
  currency: CurrencyConfig;
}

const STANDARD_FIELD_ORDER: StandardFieldKey[] = [
  'date',
  'payee',
  'amountWords1',
  'amountWords2',
  'amountFigures',
  'crossing',
  'bearerStrike',
  'companyStamp',
];

export const LayoutDesigner: React.FC<LayoutDesignerProps> = ({
  templates,
  activeTemplate,
  onSelectTemplate,
  onUpdateTemplate,
  onDuplicateTemplate,
  onCreateBlankTemplate,
  onDeleteTemplate,
  onResetTemplateToDefault,
  draft,
  currency,
}) => {
  const [selectedField, setSelectedField] = useState<SelectedFieldRef>({
    kind: 'standard',
    key: 'date',
  });
  const [pxPerMm, setPxPerMm] = useState(4.4);
  const [showGrid, setShowGrid] = useState(true);
  const [showBankGuide, setShowBankGuide] = useState(true);
  const [snapMm, setSnapMm] = useState(0.5);
  const scanInputRef = useRef<HTMLInputElement>(null);

  const updateStandardField = (
    key: StandardFieldKey,
    patch: Partial<FieldConfig>
  ) => {
    onUpdateTemplate({
      ...activeTemplate,
      fields: {
        ...activeTemplate.fields,
        [key]: {
          ...activeTemplate.fields[key],
          ...patch,
        },
      },
    });
  };

  const updateCustomField = (id: string, patch: Partial<CustomField>) => {
    onUpdateTemplate({
      ...activeTemplate,
      customFields: activeTemplate.customFields.map((cf) =>
        cf.id === id ? { ...cf, ...patch } : cf
      ),
    });
  };

  const handleAddCustomField = () => {
    const newId = `cf-${Date.now()}`;
    const newField: CustomField = {
      id: newId,
      label: `Custom Text ${activeTemplate.customFields.length + 1}`,
      text: 'NOT OVER AED 50,000',
      xMm: 14,
      yMm: 56,
      widthMm: 55,
      fontSizePt: 8.5,
      fontWeight: 600,
      fontFamily: 'sans',
      letterSpacingMm: 0.2,
      align: 'left',
      textCase: 'uppercase',
      rotationDeg: 0,
      visible: true,
    };
    onUpdateTemplate({
      ...activeTemplate,
      customFields: [...activeTemplate.customFields, newField],
    });
    setSelectedField({ kind: 'custom', id: newId });
  };

  const handleDeleteCustomField = (id: string) => {
    onUpdateTemplate({
      ...activeTemplate,
      customFields: activeTemplate.customFields.filter((cf) => cf.id !== id),
    });
    setSelectedField({ kind: 'standard', key: 'date' });
  };

  const handleUploadScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateTemplate({
          ...activeTemplate,
          backgroundScanDataUrl: reader.result,
          backgroundScanOpacity: 0.72,
        });
        setShowBankGuide(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Keyboard arrow nudging when a field is selected (and user isn't typing in an input)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedField) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const delta = e.shiftKey ? 2.0 : 0.5;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -delta;
      else if (e.key === 'ArrowRight') dx = delta;
      else if (e.key === 'ArrowUp') dy = -delta;
      else if (e.key === 'ArrowDown') dy = delta;
      else return;

      e.preventDefault();
      if (selectedField.kind === 'standard') {
        const cur = activeTemplate.fields[selectedField.key];
        updateStandardField(selectedField.key, {
          xMm: Number(Math.max(0, Math.min(activeTemplate.widthMm - 4, cur.xMm + dx)).toFixed(1)),
          yMm: Number(Math.max(0, Math.min(activeTemplate.heightMm - 4, cur.yMm + dy)).toFixed(1)),
        });
      } else {
        const cur = activeTemplate.customFields.find(
          (c) => c.id === selectedField.id
        );
        if (!cur) return;
        updateCustomField(cur.id, {
          xMm: Number(Math.max(0, Math.min(activeTemplate.widthMm - 4, cur.xMm + dx)).toFixed(1)),
          yMm: Number(Math.max(0, Math.min(activeTemplate.heightMm - 4, cur.yMm + dy)).toFixed(1)),
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const activeStandardField =
    selectedField?.kind === 'standard'
      ? activeTemplate.fields[selectedField.key]
      : null;

  const activeCustomField =
    selectedField?.kind === 'custom'
      ? activeTemplate.customFields.find((c) => c.id === selectedField.id) || null
      : null;

  // Ruler tick arrays (every 10mm)
  const hTicks = Array.from(
    { length: Math.floor(activeTemplate.widthMm / 10) + 1 },
    (_, i) => i * 10
  );
  const vTicks = Array.from(
    { length: Math.floor(activeTemplate.heightMm / 10) + 1 },
    (_, i) => i * 10
  );

  return (
    <div className="space-y-5">
      {/* Template Management Header Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Editing Bank Template
            </label>
            <select
              value={activeTemplate.id}
              onChange={(e) => onSelectTemplate(e.target.value)}
              className="h-9 px-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.bankCode} — {t.bankName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Bank Name
            </label>
            <input
              type="text"
              value={activeTemplate.bankName}
              onChange={(e) =>
                onUpdateTemplate({ ...activeTemplate, bankName: e.target.value })
              }
              className="h-9 w-56 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
            />
          </div>

          <div className="flex items-center gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Width (mm)
              </label>
              <input
                type="number"
                step="0.5"
                min="120"
                max="220"
                value={activeTemplate.widthMm}
                onChange={(e) =>
                  onUpdateTemplate({
                    ...activeTemplate,
                    widthMm: Number(e.target.value) || 178,
                  })
                }
                className="h-9 w-20 px-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Height (mm)
              </label>
              <input
                type="number"
                step="0.5"
                min="60"
                max="120"
                value={activeTemplate.heightMm}
                onChange={(e) =>
                  onUpdateTemplate({
                    ...activeTemplate,
                    heightMm: Number(e.target.value) || 86,
                  })
                }
                className="h-9 w-20 px-2 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onDuplicateTemplate(activeTemplate)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Clone
          </button>
          <button
            type="button"
            onClick={onCreateBlankTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Bank
          </button>
          {activeTemplate.isBuiltIn ? (
            <button
              type="button"
              onClick={() => onResetTemplateToDefault(activeTemplate.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Coordinates
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDeleteTemplate(activeTemplate.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Interactive Drafting Board + Precision Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left/Center Drafting Canvas */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Canvas Controls Toolbar */}
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  showGrid
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                5mm Grid
              </button>

              <input
                ref={scanInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadScan}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => scanInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {activeTemplate.backgroundScanDataUrl
                  ? 'Replace Cheque Scan'
                  : 'Upload Cheque Scan'}
              </button>

              {activeTemplate.backgroundScanDataUrl && (
                <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                  <span className="text-[11px] text-slate-500">Opacity</span>
                  <input
                    type="range"
                    min="0.15"
                    max="1"
                    step="0.05"
                    value={activeTemplate.backgroundScanOpacity ?? 0.72}
                    onChange={(e) =>
                      onUpdateTemplate({
                        ...activeTemplate,
                        backgroundScanOpacity: Number(e.target.value),
                      })
                    }
                    className="w-20 accent-rose-700"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTemplate({
                        ...activeTemplate,
                        backgroundScanDataUrl: undefined,
                      })
                    }
                    title="Remove uploaded scan"
                    className="p-1 text-slate-500 hover:text-rose-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Snap</span>
                <select
                  value={snapMm}
                  onChange={(e) => setSnapMm(Number(e.target.value))}
                  className="h-7 px-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                >
                  <option value={0.1}>0.1 mm</option>
                  <option value={0.5}>0.5 mm</option>
                  <option value={1}>1.0 mm</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Zoom</span>
                <input
                  type="range"
                  min="3.0"
                  max="5.8"
                  step="0.2"
                  value={pxPerMm}
                  onChange={(e) => setPxPerMm(Number(e.target.value))}
                  className="w-20 accent-slate-900"
                />
              </label>
            </div>
          </div>

          {/* Interactive Millimeter Ruler + Canvas Stage */}
          <div className="bg-slate-100 p-6 overflow-x-auto">
            <div className="inline-block">
              {/* Top Horizontal Ruler */}
              <div
                style={{
                  marginLeft: '28px',
                  width: `${activeTemplate.widthMm * pxPerMm}px`,
                  height: '22px',
                  position: 'relative',
                  borderBottom: '1px solid #CBD5E1',
                  backgroundColor: '#F8FAFC',
                }}
              >
                {hTicks.map((mm) => (
                  <div
                    key={mm}
                    style={{
                      position: 'absolute',
                      left: `${mm * pxPerMm}px`,
                      bottom: 0,
                      height: mm % 20 === 0 ? '12px' : '7px',
                      borderLeft: '1px solid #94A3B8',
                    }}
                  >
                    {mm % 20 === 0 && mm < activeTemplate.widthMm - 4 && (
                      <span className="absolute -top-2.5 left-1 text-[9px] font-mono text-slate-500">
                        {mm}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex">
                {/* Left Vertical Ruler */}
                <div
                  style={{
                    width: '28px',
                    height: `${activeTemplate.heightMm * pxPerMm}px`,
                    position: 'relative',
                    borderRight: '1px solid #CBD5E1',
                    backgroundColor: '#F8FAFC',
                    flexShrink: 0,
                  }}
                >
                  {vTicks.map((mm) => (
                    <div
                      key={mm}
                      style={{
                        position: 'absolute',
                        top: `${mm * pxPerMm}px`,
                        right: 0,
                        width: mm % 20 === 0 ? '10px' : '6px',
                        borderTop: '1px solid #94A3B8',
                      }}
                    >
                      {mm % 20 === 0 && mm < activeTemplate.heightMm - 4 && (
                        <span className="absolute right-3 -top-1.5 text-[9px] font-mono text-slate-500">
                          {mm}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Draggable Cheque Canvas */}
                <ChequeSheet
                  template={activeTemplate}
                  draft={draft}
                  currency={currency}
                  mode="designer"
                  pxPerMm={pxPerMm}
                  showBankGuide={showBankGuide}
                  showGrid={showGrid}
                  selectedField={selectedField}
                  onSelectField={setSelectedField}
                  onMoveStandardField={(key, xMm, yMm) =>
                    updateStandardField(key, { xMm, yMm })
                  }
                  onMoveCustomField={(id, xMm, yMm) =>
                    updateCustomField(id, { xMm, yMm })
                  }
                  snapMm={snapMm}
                />
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Drag any field on the cheque leaf or use Arrow keys to nudge 0.5 mm (Shift + Arrow for 2 mm).
            </span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={showBankGuide}
                onChange={(e) => setShowBankGuide(e.target.checked)}
                className="accent-rose-700"
              />
              Show Reference Artwork / Scan
            </label>
          </div>
        </div>

        {/* Right Precision Field Inspector */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {/* Field Selector List */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                Cheque Fields
              </h3>
              <button
                type="button"
                onClick={handleAddCustomField}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Field
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {STANDARD_FIELD_ORDER.map((key) => {
                const field = activeTemplate.fields[key];
                const isActive =
                  selectedField?.kind === 'standard' &&
                  selectedField.key === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedField({ kind: 'standard', key })}
                    className={`px-2.5 py-1.5 text-left text-xs rounded-md border transition-colors truncate ${
                      isActive
                        ? 'bg-slate-900 text-white border-slate-900 font-medium'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {field.label}
                  </button>
                );
              })}

              {activeTemplate.customFields.map((cf) => {
                const isActive =
                  selectedField?.kind === 'custom' && selectedField.id === cf.id;
                return (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() =>
                      setSelectedField({ kind: 'custom', id: cf.id })
                    }
                    className={`px-2.5 py-1.5 text-left text-xs rounded-md border transition-colors truncate ${
                      isActive
                        ? 'bg-rose-700 text-white border-rose-700 font-medium'
                        : 'bg-rose-50/40 text-rose-900 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    {cf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Field Properties */}
          {activeStandardField && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">
                  {activeStandardField.label}
                </h4>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeStandardField.visible}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        visible: e.target.checked,
                      })
                    }
                    className="accent-rose-700"
                  />
                  Enabled
                </label>
              </div>

              {/* Coordinates */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    X (mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeStandardField.xMm}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        xMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Y (mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeStandardField.yMm}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        yMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Width (mm)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="10"
                    max={activeTemplate.widthMm}
                    value={activeStandardField.widthMm}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        widthMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              {/* Date Box Special Controls */}
              {activeStandardField.id === 'date' && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Date Format Mode
                    </label>
                    <select
                      value={activeStandardField.dateFormat || 'boxes_ddmmyyyy'}
                      onChange={(e) =>
                        updateStandardField('date', {
                          dateFormat: e.target.value as DateFormatMode,
                        })
                      }
                      className="w-full h-8 px-2 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      <option value="boxes_ddmmyyyy">
                        8 Separate Boxes (D D M M Y Y Y Y — ADCB)
                      </option>
                      <option value="dd_mm_yyyy">Standard (DD/MM/YYYY)</option>
                      <option value="dd_mmm_yyyy">Text Month (DD MMM YYYY)</option>
                    </select>
                  </div>

                  {activeStandardField.dateFormat === 'boxes_ddmmyyyy' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Box Step (mm)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="2.5"
                          max="10"
                          value={activeStandardField.dateBoxStepMm ?? 4.75}
                          onChange={(e) =>
                            updateStandardField('date', {
                              dateBoxStepMm: Number(e.target.value),
                            })
                          }
                          className="w-full h-8 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          DD/MM/YY Gap (mm)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="5"
                          value={activeStandardField.dateGroupGapMm ?? 0.4}
                          onChange={(e) =>
                            updateStandardField('date', {
                              dateGroupGapMm: Number(e.target.value),
                            })
                          }
                          className="w-full h-8 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Typography Controls */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Font Size (pt)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="6"
                    max="18"
                    value={activeStandardField.fontSizePt}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        fontSizePt: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Weight
                  </label>
                  <select
                    value={activeStandardField.fontWeight}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700,
                      })
                    }
                    className="w-full h-8 px-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value={400}>Regular</option>
                    <option value={500}>Medium</option>
                    <option value={600}>SemiBold</option>
                    <option value={700}>Bold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Font
                  </label>
                  <select
                    value={activeStandardField.fontFamily}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        fontFamily: e.target.value as FontChoice,
                      })
                    }
                    className="w-full h-8 px-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="sans">Sans</option>
                    <option value="mono">Mono</option>
                    <option value="serif">Serif</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Alignment
                  </label>
                  <select
                    value={activeStandardField.align}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        align: e.target.value as TextAlign,
                      })
                    }
                    className="w-full h-8 px-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Casing
                  </label>
                  <select
                    value={activeStandardField.textCase}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        textCase: e.target.value as TextCase,
                      })
                    }
                    className="w-full h-8 px-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="uppercase">UPPERCASE</option>
                    <option value="title">Title Case</option>
                    <option value="normal">As Typed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Rotate (deg)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="-90"
                    max="90"
                    value={activeStandardField.rotationDeg ?? 0}
                    onChange={(e) =>
                      updateStandardField(activeStandardField.id, {
                        rotationDeg: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              {/* Prefix & Suffix (Anti-Tamper Stars) */}
              {['payee', 'amountWords1', 'amountWords2', 'amountFigures'].includes(
                activeStandardField.id
              ) && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Prefix (e.g. **)
                    </label>
                    <input
                      type="text"
                      value={activeStandardField.prefix ?? ''}
                      onChange={(e) =>
                        updateStandardField(activeStandardField.id, {
                          prefix: e.target.value,
                        })
                      }
                      className="w-full h-8 px-2 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Suffix (e.g. ** or /-)
                    </label>
                    <input
                      type="text"
                      value={activeStandardField.suffix ?? ''}
                      onChange={(e) =>
                        updateStandardField(activeStandardField.id, {
                          suffix: e.target.value,
                        })
                      }
                      className="w-full h-8 px-2 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Custom Field Inspector */}
          {activeCustomField && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">
                  Custom Field
                </h4>
                <button
                  type="button"
                  onClick={() => handleDeleteCustomField(activeCustomField.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Field Label
                  </label>
                  <input
                    type="text"
                    value={activeCustomField.label}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        label: e.target.value,
                      })
                    }
                    className="w-full h-8 px-2 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Printed Text Content
                  </label>
                  <input
                    type="text"
                    value={activeCustomField.text}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        text: e.target.value,
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-medium border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    X (mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeCustomField.xMm}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        xMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Y (mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeCustomField.yMm}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        yMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Width (mm)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={activeCustomField.widthMm}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        widthMm: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Size (pt)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={activeCustomField.fontSizePt}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        fontSizePt: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Rotate (deg)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={activeCustomField.rotationDeg}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        rotationDeg: Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Font
                  </label>
                  <select
                    value={activeCustomField.fontFamily}
                    onChange={(e) =>
                      updateCustomField(activeCustomField.id, {
                        fontFamily: e.target.value as FontChoice,
                      })
                    }
                    className="w-full h-8 px-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="sans">Sans</option>
                    <option value="mono">Mono</option>
                    <option value="serif">Serif</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
