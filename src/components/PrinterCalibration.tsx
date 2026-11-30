import React, { useMemo } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  BankTemplate,
  FeedAlignment,
  PaperSizeMode,
  PrinterProfile,
} from '../types/cheque';
import { computeSheetPlacement } from './PrintOutput';

interface PrinterCalibrationProps {
  printers: PrinterProfile[];
  activePrinter: PrinterProfile;
  activeTemplate: BankTemplate;
  onSelectPrinter: (id: string) => void;
  onUpdatePrinter: (updated: PrinterProfile) => void;
  onDuplicatePrinter: (source: PrinterProfile) => void;
  onCreatePrinter: () => void;
  onDeletePrinter: (id: string) => void;
  onTriggerCalibrationPrint: () => void;
}

const FEED_OPTIONS: { value: FeedAlignment; label: string; hint: string }[] = [
  {
    value: 'center_portrait_cw',
    label: 'Center Portrait — Left Edge First (Canon MF645Cx Recommended)',
    hint: 'Short edge (86 mm) centered in MP tray guides, left side of cheque enters printer first',
  },
  {
    value: 'center_portrait_ccw',
    label: 'Center Portrait — Date / Right Edge First',
    hint: 'Short edge (86 mm) centered in MP tray guides, date/right side enters printer first',
  },
  {
    value: 'center_landscape',
    label: 'Center Landscape — Long Edge First',
    hint: 'Long edge (178 mm) centered across tray, top of cheque enters printer first',
  },
  {
    value: 'left_landscape',
    label: 'Left-Aligned Landscape (HP / Single-Rail Trays)',
    hint: 'Cheque sits flush against the left paper rail, top edge enters first',
  },
  {
    value: 'right_landscape',
    label: 'Right-Aligned Landscape',
    hint: 'Cheque sits flush against the right paper rail, top edge enters first',
  },
  {
    value: 'left_portrait_cw',
    label: 'Left-Aligned Portrait — Left Edge First',
    hint: 'Short edge flush against the left rail, left side of cheque enters first',
  },
  {
    value: 'right_portrait_cw',
    label: 'Right-Aligned Portrait — Left Edge First',
    hint: 'Short edge flush against the right rail, left side of cheque enters first',
  },
  {
    value: 'direct_custom',
    label: 'Direct Custom Paper Size (OS Custom Form)',
    hint: 'Sends exact cheque dimensions via CSS @page; requires matching custom paper size in OS driver',
  },
];

export const PrinterCalibration: React.FC<PrinterCalibrationProps> = ({
  printers,
  activePrinter,
  activeTemplate,
  onSelectPrinter,
  onUpdatePrinter,
  onDuplicatePrinter,
  onCreatePrinter,
  onDeletePrinter,
  onTriggerCalibrationPrint,
}) => {
  const placement = useMemo(
    () => computeSheetPlacement(activePrinter, activeTemplate),
    [activePrinter, activeTemplate]
  );

  const nudgeOffset = (dx: number, dy: number) => {
    onUpdatePrinter({
      ...activePrinter,
      offsetXMm: Number((activePrinter.offsetXMm + dx).toFixed(1)),
      offsetYMm: Number((activePrinter.offsetYMm + dy).toFixed(1)),
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Printer Profile List */}
      <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Printer Profiles
          </h2>
          <button
            type="button"
            onClick={onCreatePrinter}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Printer
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {printers.map((p) => {
            const isSelected = p.id === activePrinter.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPrinter(p.id)}
                className={`w-full px-4 py-3.5 text-left transition-colors block ${
                  isSelected
                    ? 'bg-rose-50/60 text-slate-900'
                    : 'bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-xs leading-snug ${
                      isSelected ? 'font-semibold text-rose-950' : 'font-medium text-slate-900'
                    }`}
                  >
                    {p.name}
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-semibold text-rose-700 shrink-0">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="truncate">{p.tray}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums shrink-0">
                    X:{p.offsetXMm >= 0 ? '+' : ''}
                    {p.offsetXMm} / Y:{p.offsetYMm >= 0 ? '+' : ''}
                    {p.offsetYMm} mm
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Center Column: Calibration Controls */}
      <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Profile Settings
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDuplicatePrinter(activePrinter)}
                title="Duplicate profile"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              {!activePrinter.isBuiltIn && (
                <button
                  type="button"
                  onClick={() => onDeletePrinter(activePrinter.id)}
                  title="Delete custom profile"
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Profile Name
              </label>
              <input
                type="text"
                value={activePrinter.name}
                onChange={(e) =>
                  onUpdatePrinter({ ...activePrinter, name: e.target.value })
                }
                className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-rose-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Printer Model
                </label>
                <input
                  type="text"
                  value={activePrinter.model}
                  onChange={(e) =>
                    onUpdatePrinter({ ...activePrinter, model: e.target.value })
                  }
                  className="w-full h-8 px-2.5 text-xs text-slate-900 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Paper Source / Tray
                </label>
                <input
                  type="text"
                  value={activePrinter.tray}
                  onChange={(e) =>
                    onUpdatePrinter({ ...activePrinter, tray: e.target.value })
                  }
                  className="w-full h-8 px-2.5 text-xs text-slate-900 border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Driver Paper Size
              </label>
              <select
                value={activePrinter.paperSize}
                onChange={(e) => {
                  const nextSize = e.target.value as PaperSizeMode;
                  onUpdatePrinter({
                    ...activePrinter,
                    paperSize: nextSize,
                    feedAlignment:
                      nextSize === 'custom_leaf'
                        ? 'direct_custom'
                        : activePrinter.feedAlignment === 'direct_custom'
                        ? 'center_portrait_cw'
                        : activePrinter.feedAlignment,
                  });
                }}
                className="w-full h-9 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
              >
                <option value="a4">A4 (210 × 297 mm) — Universal Recommended</option>
                <option value="letter">US Letter (215.9 × 279.4 mm)</option>
                <option value="custom_leaf">
                  Direct Cheque Size ({activeTemplate.widthMm} × {activeTemplate.heightMm} mm)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tray Feed Orientation
              </label>
              <select
                value={activePrinter.feedAlignment}
                onChange={(e) =>
                  onUpdatePrinter({
                    ...activePrinter,
                    feedAlignment: e.target.value as FeedAlignment,
                    paperSize:
                      e.target.value === 'direct_custom'
                        ? 'custom_leaf'
                        : activePrinter.paperSize === 'custom_leaf'
                        ? 'a4'
                        : activePrinter.paperSize,
                  })
                }
                className="w-full h-9 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
              >
                {FEED_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                {
                  FEED_OPTIONS.find((o) => o.value === activePrinter.feedAlignment)
                    ?.hint
                }
              </p>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={activePrinter.flip180}
                onChange={(e) =>
                  onUpdatePrinter({ ...activePrinter, flip180: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 accent-rose-700"
              />
              <span className="text-xs font-medium text-slate-800">
                Flip Output 180° (Use if cheque prints upside down)
              </span>
            </label>
          </div>
        </div>

        {/* Fine Millimeter Offset Calibration */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900">
              Hardware Alignment Offsets (mm)
            </h3>
            <button
              type="button"
              onClick={() =>
                onUpdatePrinter({
                  ...activePrinter,
                  offsetXMm: 0,
                  offsetYMm: 0,
                  scalePercent: 100,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="w-3 h-3" />
              Zero Offsets
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                X Offset (mm)
              </label>
              <input
                type="number"
                step="0.5"
                min="-30"
                max="30"
                value={activePrinter.offsetXMm}
                onChange={(e) =>
                  onUpdatePrinter({
                    ...activePrinter,
                    offsetXMm: Number(e.target.value),
                  })
                }
                className="w-full h-9 px-2 text-xs font-mono font-semibold tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Y Offset (mm)
              </label>
              <input
                type="number"
                step="0.5"
                min="-30"
                max="30"
                value={activePrinter.offsetYMm}
                onChange={(e) =>
                  onUpdatePrinter({
                    ...activePrinter,
                    offsetYMm: Number(e.target.value),
                  })
                }
                className="w-full h-9 px-2 text-xs font-mono font-semibold tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Scale (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="90"
                max="110"
                value={activePrinter.scalePercent}
                onChange={(e) =>
                  onUpdatePrinter({
                    ...activePrinter,
                    scalePercent: Number(e.target.value) || 100,
                  })
                }
                className="w-full h-9 px-2 text-xs font-mono font-semibold tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Directional 0.5mm Nudge Pad */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="text-[11px] text-slate-500 leading-relaxed">
              Nudge entire print area in <strong className="text-slate-700">0.5 mm</strong> steps across the physical paper sheet.
            </div>
            <div className="grid grid-cols-3 gap-1 shrink-0">
              <div />
              <button
                type="button"
                onClick={() => nudgeOffset(0, -0.5)}
                title="Shift Up 0.5mm"
                className="w-8 h-8 flex items-center justify-center border border-slate-300 rounded hover:bg-slate-100 text-slate-700"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => nudgeOffset(-0.5, 0)}
                title="Shift Left 0.5mm"
                className="w-8 h-8 flex items-center justify-center border border-slate-300 rounded hover:bg-slate-100 text-slate-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nudgeOffset(0, 0.5)}
                title="Shift Down 0.5mm"
                className="w-8 h-8 flex items-center justify-center border border-slate-300 rounded hover:bg-slate-100 text-slate-700"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nudgeOffset(0.5, 0)}
                title="Shift Right 0.5mm"
                className="w-8 h-8 flex items-center justify-center border border-slate-300 rounded hover:bg-slate-100 text-slate-700"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Operator Loading Instructions
            </label>
            <textarea
              rows={3}
              value={activePrinter.instructions}
              onChange={(e) =>
                onUpdatePrinter({
                  ...activePrinter,
                  instructions: e.target.value,
                })
              }
              className="w-full p-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-rose-700"
            />
          </div>
        </div>
      </section>

      {/* Right Column: Live Paper Tray Feed Diagram & Calibration Print */}
      <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Tray Feed &amp; Sheet Preview
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {placement.pageW} × {placement.pageH} mm
          </span>
        </div>

        <div className="p-5 bg-slate-50 flex flex-col items-center">
          {/* Feed Direction Indicator */}
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 mb-2">
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Leading Edge Enters Printer First</span>
          </div>

          {/* Exact Proportional Sheet Diagram */}
          <div className="w-full flex justify-center">
            <svg
              viewBox={`-10 -10 ${placement.pageW + 20} ${placement.pageH + 20}`}
              className="w-full max-w-[260px] h-auto"
            >
              {/* Paper Sheet */}
              <rect
                x={0}
                y={0}
                width={placement.pageW}
                height={placement.pageH}
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="1.2"
              />

              {/* Tray Center Guide Line */}
              <line
                x1={placement.pageW / 2}
                y1={-6}
                x2={placement.pageW / 2}
                y2={placement.pageH + 6}
                stroke="#CBD5E1"
                strokeDasharray="4 4"
                strokeWidth="0.9"
              />

              {/* MP Tray Side Guide Brackets */}
              <line
                x1={placement.footprintX}
                y1={0}
                x2={placement.footprintX}
                y2={placement.footprintH + 14}
                stroke="#B91C1C"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />
              <line
                x1={placement.footprintX + placement.footprintW}
                y1={0}
                x2={placement.footprintX + placement.footprintW}
                y2={placement.footprintH + 14}
                stroke="#B91C1C"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />

              {/* Rotated Cheque Leaf inside the Paper Sheet */}
              <g
                transform={`translate(${placement.leftMm}, ${placement.topMm}) rotate(${placement.rotateDeg})`}
              >
                <rect
                  x={0}
                  y={0}
                  width={activeTemplate.widthMm}
                  height={activeTemplate.heightMm}
                  fill="#FFF1F2"
                  stroke="#9F1239"
                  strokeWidth="1.4"
                />
                {/* Top Bank Strip */}
                <rect
                  x={0}
                  y={0}
                  width={activeTemplate.widthMm}
                  height={6}
                  fill="#9F1239"
                  fillOpacity="0.85"
                />
                {/* Bank Code */}
                <text
                  x={10}
                  y={18}
                  fill="#9F1239"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {activeTemplate.bankCode}
                </text>
                {/* Date Box indicator */}
                <rect
                  x={128}
                  y={10}
                  width={42}
                  height={9}
                  fill="#FFFFFF"
                  stroke="#9F1239"
                  strokeWidth="0.8"
                />
                <text
                  x={149}
                  y={16.5}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="5.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  DDMMYYYY
                </text>
                {/* Payee & Words Lines */}
                <line x1={12} y1={31} x2={155} y2={31} stroke="#94A3B8" strokeWidth="1" />
                <line x1={12} y1={43} x2={122} y2={43} stroke="#94A3B8" strokeWidth="1" />
                <line x1={12} y1={53} x2={122} y2={53} stroke="#94A3B8" strokeWidth="1" />
                {/* Figures Box */}
                <rect
                  x={128}
                  y={37}
                  width={42}
                  height={12}
                  fill="#FFFFFF"
                  stroke="#9F1239"
                  strokeWidth="0.8"
                />
                {/* MICR Bottom Strip */}
                <rect
                  x={0}
                  y={73}
                  width={activeTemplate.widthMm}
                  height={13}
                  fill="#FFFFFF"
                  fillOpacity="0.9"
                />
                <text
                  x={89}
                  y={81}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="6"
                  fontFamily="JetBrains Mono, monospace"
                >
                  MICR CLEAR BAND
                </text>
              </g>
            </svg>
          </div>

          <p className="mt-3 text-xs text-center text-slate-600 font-medium">
            {placement.entryEdgeLabel}
          </p>
        </div>

        {/* 3-Step Zero-Waste Calibration Workflow */}
        <div className="p-5 border-t border-slate-200 space-y-4">
          <div className="space-y-2 text-xs text-slate-600">
            <h3 className="font-semibold text-slate-900">
              60-Second Zero-Waste Calibration
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                Load a plain blank A4 sheet and click{' '}
                <strong className="text-slate-900">Print Alignment Test</strong>{' '}
                (set print dialog Scale to 100%, Margins to None).
              </li>
              <li>
                Place a real <strong className="text-slate-900">{activeTemplate.bankCode}</strong>{' '}
                cheque leaf behind the printed outline and hold both up to a light.
              </li>
              <li>
                Use the <strong className="text-slate-900">X / Y Offset</strong>{' '}
                arrows to correct any millimeter shift, then print your real cheque.
              </li>
            </ol>
          </div>

          <button
            type="button"
            onClick={onTriggerCalibrationPrint}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print Alignment Test Sheet
          </button>
        </div>
      </section>
    </div>
  );
};
