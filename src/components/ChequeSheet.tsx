import React, { useMemo, useRef } from 'react';
import {
  BankTemplate,
  ChequeDraft,
  CurrencyConfig,
  CustomField,
  FieldConfig,
  FontChoice,
  StandardFieldKey,
} from '../types/cheque';
import {
  amountToWords,
  applyTextCase,
  formatAmountFigures,
  formatChequeDate,
  splitAmountWordsTwoLines,
} from '../utils/numberToWords';

export type SelectedFieldRef =
  | { kind: 'standard'; key: StandardFieldKey }
  | { kind: 'custom'; id: string }
  | null;

interface ChequeSheetProps {
  template: BankTemplate;
  draft: ChequeDraft;
  currency: CurrencyConfig;
  mode: 'preview' | 'designer' | 'print';
  /** Pixels per millimeter for screen rendering (ignored in print mode where native mm is used) */
  pxPerMm?: number;
  showBankGuide?: boolean;
  showGrid?: boolean;
  calibrationOverlay?: boolean;
  selectedField?: SelectedFieldRef;
  onSelectField?: (ref: SelectedFieldRef) => void;
  onMoveStandardField?: (key: StandardFieldKey, xMm: number, yMm: number) => void;
  onMoveCustomField?: (id: string, xMm: number, yMm: number) => void;
  snapMm?: number;
}

function getFontFamilyCss(choice: FontChoice): string {
  switch (choice) {
    case 'mono':
      return '"JetBrains Mono", "Courier New", monospace';
    case 'serif':
      return 'Georgia, "Times New Roman", serif';
    case 'sans':
    default:
      return '"Public Sans", Arial, Helvetica, sans-serif';
  }
}

function roundToStep(val: number, step: number): number {
  if (step <= 0) return Math.round(val * 10) / 10;
  return Math.round(val / step) * step;
}

export const ChequeSheet: React.FC<ChequeSheetProps> = ({
  template,
  draft,
  currency,
  mode,
  pxPerMm = 4.2,
  showBankGuide = true,
  showGrid = false,
  calibrationOverlay = false,
  selectedField = null,
  onSelectField,
  onMoveStandardField,
  onMoveCustomField,
  snapMm = 0.5,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPrint = mode === 'print';
  const isDesigner = mode === 'designer';

  // Helper to convert mm to CSS dimension string
  const u = (mm: number) => (isPrint ? `${mm}mm` : `${mm * pxPerMm}px`);
  // Convert pt to px on screen so font sizes match exact physical mm proportion (1 pt = 0.352778 mm)
  const fontSizeCss = (pt: number) =>
    isPrint ? `${pt}pt` : `${pt * 0.352778 * pxPerMm}px`;

  const computedWords = useMemo(() => {
    const rawWords = draft.customAmountWords.trim()
      ? draft.customAmountWords.trim()
      : amountToWords(draft.amount, currency);
    const f1 = template.fields.amountWords1;
    return splitAmountWordsTwoLines(
      rawWords,
      f1.widthMm,
      f1.fontSizePt,
      f1.maxCharsPerLine
    );
  }, [
    draft.amount,
    draft.customAmountWords,
    currency,
    template.fields.amountWords1,
  ]);

  const formattedFigures = useMemo(
    () => formatAmountFigures(draft.amount, currency.decimals),
    [draft.amount, currency.decimals]
  );

  const dateData = useMemo(
    () => formatChequeDate(draft.date, template.fields.date.dateFormat),
    [draft.date, template.fields.date.dateFormat]
  );

  const handlePointerDownField = (
    e: React.PointerEvent,
    ref: SelectedFieldRef,
    startXMm: number,
    startYMm: number
  ) => {
    if (!isDesigner || !ref) return;
    e.stopPropagation();
    onSelectField?.(ref);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);

    const handleMove = (moveEvent: PointerEvent) => {
      const dxMm = (moveEvent.clientX - startClientX) / pxPerMm;
      const dyMm = (moveEvent.clientY - startClientY) / pxPerMm;
      const step = moveEvent.shiftKey ? 0.1 : snapMm;
      const nextX = Math.max(
        0,
        Math.min(template.widthMm - 4, roundToStep(startXMm + dxMm, step))
      );
      const nextY = Math.max(
        0,
        Math.min(template.heightMm - 4, roundToStep(startYMm + dyMm, step))
      );

      if (ref.kind === 'standard') {
        onMoveStandardField?.(ref.key, Number(nextX.toFixed(1)), Number(nextY.toFixed(1)));
      } else {
        onMoveCustomField?.(ref.id, Number(nextX.toFixed(1)), Number(nextY.toFixed(1)));
      }
    };

    const handleUp = (upEvent: PointerEvent) => {
      try {
        target.releasePointerCapture(upEvent.pointerId);
      } catch {
        // ignore if pointer already released
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const renderFieldWrapper = (
    keyId: string,
    ref: SelectedFieldRef,
    field: {
      xMm: number;
      yMm: number;
      widthMm: number;
      fontSizePt: number;
      fontWeight: number;
      fontFamily: FontChoice;
      letterSpacingMm: number;
      align: 'left' | 'center' | 'right';
      rotationDeg?: number;
      label: string;
    },
    content: React.ReactNode,
    extraStyle?: React.CSSProperties
  ) => {
    const isSelected =
      isDesigner &&
      selectedField !== null &&
      ((ref?.kind === 'standard' &&
        selectedField.kind === 'standard' &&
        ref.key === selectedField.key) ||
        (ref?.kind === 'custom' &&
          selectedField.kind === 'custom' &&
          ref.id === selectedField.id));

    return (
      <div
        key={keyId}
        onPointerDown={(e) =>
          handlePointerDownField(e, ref, field.xMm, field.yMm)
        }
        style={{
          position: 'absolute',
          left: u(field.xMm),
          top: u(field.yMm),
          width: u(field.widthMm),
          fontSize: fontSizeCss(field.fontSizePt),
          fontWeight: field.fontWeight,
          fontFamily: getFontFamilyCss(field.fontFamily),
          letterSpacing: field.letterSpacingMm ? u(field.letterSpacingMm) : undefined,
          textAlign: field.align,
          lineHeight: 1.15,
          color: '#000000',
          transform: field.rotationDeg ? `rotate(${field.rotationDeg}deg)` : undefined,
          transformOrigin: 'top left',
          whiteSpace: 'nowrap',
          userSelect: 'none',
          cursor: isDesigner ? 'grab' : 'default',
          outline: isSelected
            ? '1.5px solid #B91C1C'
            : isDesigner
            ? '1px dashed rgba(15, 23, 42, 0.32)'
            : calibrationOverlay
            ? '0.25mm dashed #64748B'
            : 'none',
          backgroundColor: isSelected
            ? 'rgba(185, 28, 28, 0.08)'
            : isDesigner
            ? 'rgba(255, 255, 255, 0.45)'
            : 'transparent',
          padding: isDesigner ? '1px 2px' : undefined,
          boxSizing: 'border-box',
          zIndex: isSelected ? 30 : 20,
          ...extraStyle,
        }}
      >
        {isDesigner && isSelected && (
          <div
            style={{
              position: 'absolute',
              top: '-18px',
              left: 0,
              fontSize: '10px',
              fontFamily: '"JetBrains Mono", monospace',
              fontWeight: 600,
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              padding: '1px 5px',
              borderRadius: '3px',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {field.label} ({field.xMm.toFixed(1)}, {field.yMm.toFixed(1)} mm)
          </div>
        )}
        {calibrationOverlay && (
          <div
            style={{
              position: 'absolute',
              top: '-3.2mm',
              left: 0,
              fontSize: '6pt',
              fontFamily: '"JetBrains Mono", monospace',
              color: '#475569',
              whiteSpace: 'nowrap',
            }}
          >
            {field.label} [{field.xMm},{field.yMm}]
          </div>
        )}
        {content}
      </div>
    );
  };

  const f = template.fields;

  // Compute exact digit positions for 8-box date
  const renderDateContent = (dateField: FieldConfig) => {
    if (dateField.dateFormat === 'boxes_ddmmyyyy') {
      const step = dateField.dateBoxStepMm ?? 4.75;
      const gap = dateField.dateGroupGapMm ?? 0.4;
      return (
        <div style={{ position: 'relative', height: u(5.5), width: '100%' }}>
          {dateData.digits.map((digit, idx) => {
            // Add group gap after DD (idx >= 2) and after MM (idx >= 4)
            const extraGap = idx >= 4 ? gap * 2 : idx >= 2 ? gap : 0;
            const leftOffset = idx * step + extraGap;
            return (
              <span
                key={idx}
                style={{
                  position: 'absolute',
                  left: u(leftOffset),
                  top: 0,
                  width: u(step),
                  textAlign: 'center',
                  display: 'inline-block',
                }}
              >
                {digit}
              </span>
            );
          })}
        </div>
      );
    }
    return <span>{dateData.formatted}</span>;
  };

  const renderCrossingContent = () => (
    <div
      style={{
        borderTop: isPrint ? '0.35mm solid #000' : '1.5px solid #000',
        borderBottom: isPrint ? '0.35mm solid #000' : '1.5px solid #000',
        padding: isPrint ? '0.6mm 0' : `${0.6 * pxPerMm}px 0`,
        textAlign: 'center',
        width: '100%',
      }}
    >
      {applyTextCase(draft.crossingText || 'A/C PAYEE ONLY', f.crossing.textCase)}
    </div>
  );

  const payeeDisplay = draft.payee.trim()
    ? `${f.payee.prefix || ''}${applyTextCase(draft.payee.trim(), f.payee.textCase)}${f.payee.suffix || ''}`
    : isDesigner
    ? `${f.payee.prefix || ''}SAMPLE PAYEE NAME LLC${f.payee.suffix || ''}`
    : '';

  const line1Text = computedWords[0]
    ? `${f.amountWords1.prefix || ''}${applyTextCase(computedWords[0], f.amountWords1.textCase)}${
        !computedWords[1] ? f.amountWords2.suffix || '' : f.amountWords1.suffix || ''
      }`
    : isDesigner
    ? `${f.amountWords1.prefix || ''}TWENTY FIVE THOUSAND FOUR HUNDRED`
    : '';

  const line2Text = computedWords[1]
    ? `${f.amountWords2.prefix || ''}${applyTextCase(computedWords[1], f.amountWords2.textCase)}${
        f.amountWords2.suffix || ''
      }`
    : isDesigner
    ? `FIFTY DIRHAMS ONLY${f.amountWords2.suffix || ''}`
    : '';

  const figuresDisplay = formattedFigures
    ? `${f.amountFigures.prefix || ''}${formattedFigures}${f.amountFigures.suffix || ''}`
    : isDesigner
    ? `${f.amountFigures.prefix || ''}25,450.00${f.amountFigures.suffix || ''}`
    : '';

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        if (isDesigner) onSelectField?.(null);
      }}
      style={{
        position: 'relative',
        width: u(template.widthMm),
        height: u(template.heightMm),
        backgroundColor: isPrint
          ? 'transparent'
          : showBankGuide
          ? template.paperTint
          : '#FFFFFF',
        overflow: 'hidden',
        boxSizing: 'border-box',
        border: isPrint
          ? calibrationOverlay
            ? '0.35mm solid #0F172A'
            : 'none'
          : '1px solid #CBD5E1',
        boxShadow: isPrint ? 'none' : '0 8px 28px -8px rgba(15, 23, 42, 0.14)',
      }}
    >
      {/* Screen-only Bank Cheque Reference Artwork (NEVER prints!) */}
      {!isPrint && showBankGuide && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          {/* User-uploaded physical cheque scan overlay if provided */}
          {template.backgroundScanDataUrl ? (
            <img
              src={template.backgroundScanDataUrl}
              alt={`${template.bankName} scanned cheque reference`}
              referrerPolicy="no-referrer"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'fill',
                opacity: template.backgroundScanOpacity ?? 0.65,
              }}
            />
          ) : (
            /* Precision Vector Bank Leaf Reference Guide */
            <svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${template.widthMm} ${template.heightMm}`}
              preserveAspectRatio="none"
              style={{ position: 'absolute', inset: 0 }}
            >
              {/* Subtle security guilloche micro-lines */}
              <defs>
                <pattern
                  id={`sec-lines-${template.id}`}
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(24)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke={template.accentColor}
                    strokeOpacity="0.045"
                    strokeWidth="0.35"
                  />
                </pattern>
              </defs>
              <rect
                x="0"
                y="0"
                width={template.widthMm}
                height={template.heightMm}
                fill={`url(#sec-lines-${template.id})`}
              />

              {/* Top decorative header stripe */}
              <rect
                x="0"
                y="0"
                width={template.widthMm}
                height="2.2"
                fill={template.accentColor}
                fillOpacity="0.85"
              />

              {/* Bank Identity Left Header */}
              <rect
                x="8"
                y="6"
                width="14"
                height="7"
                rx="1"
                fill={template.accentColor}
              />
              <text
                x="15"
                y="10.7"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="3.4"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {template.bankCode}
              </text>
              <text
                x="24.5"
                y="9.2"
                fill={template.secondaryColor}
                fontSize="3.1"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {template.bankName}
              </text>
              <text
                x="24.5"
                y="12.6"
                fill="#64748B"
                fontSize="2.1"
                fontFamily="Public Sans, sans-serif"
              >
                {template.country} · Standard Leaf {template.widthMm} × {template.heightMm} mm
              </text>

              {/* Date label & 8-box reference grid */}
              <text
                x="129.5"
                y="14.2"
                textAnchor="end"
                fill="#64748B"
                fontSize="2.3"
                fontFamily="Public Sans, sans-serif"
              >
                Date
              </text>
              {Array.from({ length: 8 }).map((_, idx) => {
                const step = f.date.dateBoxStepMm ?? 4.75;
                const gap = f.date.dateGroupGapMm ?? 0.4;
                const extraGap = idx >= 4 ? gap * 2 : idx >= 2 ? gap : 0;
                const bx = f.date.xMm + idx * step + extraGap;
                const subLabels = ['D', 'D', 'M', 'M', 'Y', 'Y', 'Y', 'Y'];
                return (
                  <g key={idx}>
                    <rect
                      x={bx}
                      y={f.date.yMm - 0.8}
                      width={step - 0.35}
                      height="6.2"
                      fill="#FFFFFF"
                      fillOpacity="0.7"
                      stroke={template.accentColor}
                      strokeOpacity="0.4"
                      strokeWidth="0.25"
                    />
                    <text
                      x={bx + (step - 0.35) / 2}
                      y={f.date.yMm + 7.2}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="1.7"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {subLabels[idx]}
                    </text>
                  </g>
                );
              })}

              {/* Payee Line */}
              <text
                x="8"
                y="29"
                fill="#475569"
                fontSize="2.6"
                fontWeight="600"
                fontFamily="Public Sans, sans-serif"
              >
                Pay
              </text>
              <line
                x1="16"
                y1="29.8"
                x2="152"
                y2="29.8"
                stroke="#94A3B8"
                strokeWidth="0.25"
              />
              <text
                x="171"
                y="29"
                textAnchor="end"
                fill="#64748B"
                fontSize="2.3"
                fontFamily="Public Sans, sans-serif"
              >
                or Bearer
              </text>

              {/* Amount in Words Lines */}
              <text
                x="8"
                y="39"
                fill="#475569"
                fontSize="2.4"
                fontWeight="600"
                fontFamily="Public Sans, sans-serif"
              >
                The sum of
              </text>
              <line
                x1="25"
                y1="39.8"
                x2="124"
                y2="39.8"
                stroke="#94A3B8"
                strokeWidth="0.25"
              />
              <line
                x1="8"
                y1="48.8"
                x2="124"
                y2="48.8"
                stroke="#94A3B8"
                strokeWidth="0.25"
              />

              {/* Amount in Figures Box */}
              <rect
                x="128"
                y="36.5"
                width="44"
                height="9.5"
                rx="0.8"
                fill="#FFFFFF"
                fillOpacity="0.82"
                stroke={template.accentColor}
                strokeOpacity="0.45"
                strokeWidth="0.3"
              />
              <text
                x="129.8"
                y="42.2"
                fill={template.accentColor}
                fillOpacity="0.7"
                fontSize="2.4"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {draft.currencyCode}
              </text>

              {/* Signature Line */}
              <line
                x1="120"
                y1="67"
                x2="170"
                y2="67"
                stroke="#94A3B8"
                strokeWidth="0.25"
              />
              <text
                x="145"
                y="70.2"
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="2"
                fontFamily="Public Sans, sans-serif"
              >
                Authorized Signature
              </text>

              {/* MICR Clear Band */}
              <rect
                x="0"
                y="73.5"
                width={template.widthMm}
                height="12.5"
                fill="#FFFFFF"
                fillOpacity="0.88"
              />
              <line
                x1="0"
                y1="73.5"
                x2={template.widthMm}
                y2="73.5"
                stroke="#E2E8F0"
                strokeWidth="0.25"
              />
              <text
                x="89"
                y="81"
                textAnchor="middle"
                fill="#64748B"
                fontSize="3.1"
                letterSpacing="0.8"
                fontFamily="JetBrains Mono, monospace"
              >
                ⑆{draft.chequeNumber || '004822'}⑆  0030200101⑈  104829100201⑆
              </text>
            </svg>
          )}
        </div>
      )}

      {/* Optional 5mm Millimeter Grid Overlay (Designer / Calibration) */}
      {((!isPrint && showGrid) || (isPrint && calibrationOverlay)) && (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${template.widthMm} ${template.heightMm}`}
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          <defs>
            <pattern
              id={`mm-grid-${mode}`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 5 0 L 5 10 M 0 5 L 10 5"
                fill="none"
                stroke="#94A3B8"
                strokeOpacity={isPrint ? '0.25' : '0.22'}
                strokeWidth="0.15"
              />
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="#64748B"
                strokeOpacity={isPrint ? '0.45' : '0.35'}
                strokeWidth="0.22"
              />
            </pattern>
          </defs>
          <rect
            x="0"
            y="0"
            width={template.widthMm}
            height={template.heightMm}
            fill={`url(#mm-grid-${mode})`}
          />
          {calibrationOverlay && (
            <>
              {/* Corner registration crosshairs */}
              <path
                d={`M 0 5 L 10 5 M 5 0 L 5 10 M ${template.widthMm - 10} 5 L ${template.widthMm} 5 M ${template.widthMm - 5} 0 L ${template.widthMm - 5} 10`}
                stroke="#0F172A"
                strokeWidth="0.3"
              />
              <text
                x="4"
                y={template.heightMm - 3}
                fontSize="2.5"
                fill="#334155"
                fontFamily="JetBrains Mono, monospace"
              >
                CALIBRATION TEST SHEET · {template.bankCode} ({template.widthMm} × {template.heightMm} mm) · Hold over real cheque leaf against light
              </text>
            </>
          )}
        </svg>
      )}

      {/* Printable Fields Layer */}
      {f.crossing.visible &&
        (draft.isAcPayee || isDesigner) &&
        renderFieldWrapper(
          'crossing',
          { kind: 'standard', key: 'crossing' },
          f.crossing,
          renderCrossingContent(),
          { opacity: !draft.isAcPayee && isDesigner ? 0.35 : 1 }
        )}

      {f.date.visible &&
        renderFieldWrapper(
          'date',
          { kind: 'standard', key: 'date' },
          f.date,
          renderDateContent(f.date)
        )}

      {f.payee.visible &&
        renderFieldWrapper(
          'payee',
          { kind: 'standard', key: 'payee' },
          f.payee,
          <span>{payeeDisplay}</span>
        )}

      {f.bearerStrike.visible &&
        (draft.strikeBearer || isDesigner) &&
        renderFieldWrapper(
          'bearerStrike',
          { kind: 'standard', key: 'bearerStrike' },
          f.bearerStrike,
          <span>XXXXXXX</span>,
          { opacity: !draft.strikeBearer && isDesigner ? 0.35 : 1 }
        )}

      {f.amountWords1.visible &&
        renderFieldWrapper(
          'amountWords1',
          { kind: 'standard', key: 'amountWords1' },
          f.amountWords1,
          <span>{line1Text}</span>
        )}

      {f.amountWords2.visible &&
        (line2Text || isDesigner) &&
        renderFieldWrapper(
          'amountWords2',
          { kind: 'standard', key: 'amountWords2' },
          f.amountWords2,
          <span>{line2Text}</span>
        )}

      {f.amountFigures.visible &&
        renderFieldWrapper(
          'amountFigures',
          { kind: 'standard', key: 'amountFigures' },
          f.amountFigures,
          <span>{figuresDisplay}</span>
        )}

      {f.companyStamp.visible &&
        (draft.showCompanyStamp || isDesigner) &&
        renderFieldWrapper(
          'companyStamp',
          { kind: 'standard', key: 'companyStamp' },
          f.companyStamp,
          <span>
            {applyTextCase(
              draft.companyStampText.trim() || 'FOR COMPANY NAME LLC',
              f.companyStamp.textCase
            )}
          </span>,
          { opacity: !draft.showCompanyStamp && isDesigner ? 0.35 : 1 }
        )}

      {/* Custom User-Added Fields */}
      {template.customFields
        .filter((cf: CustomField) => cf.visible)
        .map((cf: CustomField) =>
          renderFieldWrapper(
            `custom-${cf.id}`,
            { kind: 'custom', id: cf.id },
            cf,
            <span>{applyTextCase(cf.text, cf.textCase)}</span>
          )
        )}
    </div>
  );
};
