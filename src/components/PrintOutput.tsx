import React, { useEffect, useMemo } from 'react';
import {
  BankTemplate,
  ChequeDraft,
  CurrencyConfig,
  PrinterProfile,
} from '../types/cheque';
import { ChequeSheet } from './ChequeSheet';

interface PrintOutputProps {
  template: BankTemplate;
  printer: PrinterProfile;
  draft: ChequeDraft;
  currency: CurrencyConfig;
  calibrationMode: boolean;
}

export function getPaperDimensionsMm(
  printer: PrinterProfile,
  template: BankTemplate
): { pageW: number; pageH: number } {
  if (printer.paperSize === 'custom_leaf' || printer.feedAlignment === 'direct_custom') {
    return { pageW: template.widthMm, pageH: template.heightMm };
  }
  if (printer.paperSize === 'letter') {
    return { pageW: 215.9, pageH: 279.4 };
  }
  return { pageW: 210, pageH: 297 };
}

/**
 * Computes exact CSS transform & physical leaf footprint on the target paper sheet
 * in millimeters so any printer tray (Canon MF645Cx MP Tray center-portrait, HP left-rail,
 * direct custom paper, etc.) aligns with zero guesswork.
 */
export function computeSheetPlacement(
  printer: PrinterProfile,
  template: BankTemplate
): {
  pageW: number;
  pageH: number;
  leftMm: number;
  topMm: number;
  rotateDeg: number;
  footprintX: number;
  footprintY: number;
  footprintW: number;
  footprintH: number;
  entryEdgeLabel: string;
} {
  const { pageW, pageH } = getPaperDimensionsMm(printer, template);
  const W = template.widthMm;
  const H = template.heightMm;
  const ox = printer.offsetXMm;
  const oy = printer.offsetYMm;

  let baseLeft = 0;
  let baseTop = 0;
  let rotateDeg = 0;
  let footprintX = 0;
  let footprintY = 0;
  let footprintW = W;
  let footprintH = H;
  let entryEdgeLabel = 'Top edge enters first';

  switch (printer.feedAlignment) {
    case 'center_portrait_cw': {
      // Short edge (H=86mm) centered across A4 width (210mm) => x = (210-86)/2 = 62mm
      // Left edge of cheque enters printer first (rotate 90deg CW)
      footprintX = (pageW - H) / 2;
      footprintY = 0;
      footprintW = H;
      footprintH = W;
      baseLeft = footprintX + H;
      baseTop = footprintY;
      rotateDeg = 90;
      entryEdgeLabel = 'Short-edge (Left side of cheque) enters first';
      break;
    }
    case 'center_portrait_ccw': {
      // Short edge (H=86mm) centered across A4 width => right edge (Date side) enters first
      footprintX = (pageW - H) / 2;
      footprintY = 0;
      footprintW = H;
      footprintH = W;
      baseLeft = footprintX;
      baseTop = footprintY + W;
      rotateDeg = -90;
      entryEdgeLabel = 'Short-edge (Date / Right side) enters first';
      break;
    }
    case 'left_portrait_cw': {
      footprintX = 0;
      footprintY = 0;
      footprintW = H;
      footprintH = W;
      baseLeft = H;
      baseTop = 0;
      rotateDeg = 90;
      entryEdgeLabel = 'Short-edge flush left, left side enters first';
      break;
    }
    case 'right_portrait_cw': {
      footprintX = pageW - H;
      footprintY = 0;
      footprintW = H;
      footprintH = W;
      baseLeft = pageW;
      baseTop = 0;
      rotateDeg = 90;
      entryEdgeLabel = 'Short-edge flush right, left side enters first';
      break;
    }
    case 'center_landscape': {
      footprintX = (pageW - W) / 2;
      footprintY = 0;
      footprintW = W;
      footprintH = H;
      baseLeft = footprintX;
      baseTop = footprintY;
      rotateDeg = 0;
      entryEdgeLabel = 'Long-edge (Top of cheque) enters first, centered';
      break;
    }
    case 'left_landscape': {
      footprintX = 0;
      footprintY = 0;
      footprintW = W;
      footprintH = H;
      baseLeft = 0;
      baseTop = 0;
      rotateDeg = 0;
      entryEdgeLabel = 'Long-edge flush left, top enters first';
      break;
    }
    case 'right_landscape': {
      footprintX = pageW - W;
      footprintY = 0;
      footprintW = W;
      footprintH = H;
      baseLeft = footprintX;
      baseTop = 0;
      rotateDeg = 0;
      entryEdgeLabel = 'Long-edge flush right, top enters first';
      break;
    }
    case 'direct_custom':
    default: {
      footprintX = 0;
      footprintY = 0;
      footprintW = W;
      footprintH = H;
      baseLeft = 0;
      baseTop = 0;
      rotateDeg = 0;
      entryEdgeLabel = 'Direct custom paper matching cheque dimensions';
      break;
    }
  }

  // Handle 180-degree flip around the exact footprint center
  if (printer.flip180) {
    rotateDeg = (rotateDeg + 180) % 360;
    if (rotateDeg === 180) {
      baseLeft = footprintX + W;
      baseTop = footprintY + H;
    } else if (rotateDeg === 270 || rotateDeg === -90) {
      baseLeft = footprintX;
      baseTop = footprintY + W;
    } else if (rotateDeg === 90) {
      baseLeft = footprintX + H;
      baseTop = footprintY;
    }
    entryEdgeLabel += ' (180° inverted)';
  }

  return {
    pageW,
    pageH,
    leftMm: baseLeft + ox,
    topMm: baseTop + oy,
    rotateDeg,
    footprintX: footprintX + ox,
    footprintY: footprintY + oy,
    footprintW,
    footprintH,
    entryEdgeLabel,
  };
}

export const PrintOutput: React.FC<PrintOutputProps> = ({
  template,
  printer,
  draft,
  currency,
  calibrationMode,
}) => {
  const placement = useMemo(
    () => computeSheetPlacement(printer, template),
    [printer, template]
  );

  // Dynamically inject exact @page dimensions for browser print dialog
  useEffect(() => {
    const styleId = 'chequecraft-dynamic-page-rule';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      @media print {
        @page {
          size: ${placement.pageW}mm ${placement.pageH}mm;
          margin: 0mm !important;
        }
      }
    `;
  }, [placement.pageW, placement.pageH]);

  const scaleFactor = (printer.scalePercent || 100) / 100;

  return (
    <div
      className="print-only-sheet"
      style={{
        width: `${placement.pageW}mm`,
        height: `${placement.pageH}mm`,
        position: 'relative',
        overflow: 'hidden',
        background: 'transparent',
      }}
    >
      {/* Print Calibration Reference Notes on the blank A4 margin outside the cheque leaf */}
      {calibrationMode && placement.pageH > 190 && (
        <div
          style={{
            position: 'absolute',
            left: '12mm',
            bottom: '14mm',
            right: '12mm',
            borderTop: '0.25mm solid #94A3B8',
            paddingTop: '3mm',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '7.5pt',
            color: '#334155',
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 700, color: '#0F172A' }}>
            CHEQUECRAFT ALIGNMENT TEST SHEET — DO NOT FEED REAL CHEQUE FOR THIS TEST
          </div>
          <div>
            Printer Profile: {printer.name} | Feed: {placement.entryEdgeLabel}
          </div>
          <div>
            Bank Template: {template.bankName} ({template.widthMm} × {template.heightMm} mm) | Offsets: X {printer.offsetXMm >= 0 ? '+' : ''}
            {printer.offsetXMm.toFixed(1)} mm, Y {printer.offsetYMm >= 0 ? '+' : ''}
            {printer.offsetYMm.toFixed(1)} mm | Scale: {printer.scalePercent}%
          </div>
          <div>
            How to calibrate: Place a real {template.bankCode} cheque leaf behind the printed rectangle and hold both against a light source. Measure any shift in millimeters and update X / Y Offset in Printers &amp; Calibration.
          </div>
        </div>
      )}

      {/* Positioned Cheque Coordinate Frame */}
      <div
        style={{
          position: 'absolute',
          left: `${placement.leftMm}mm`,
          top: `${placement.topMm}mm`,
          transformOrigin: '0 0',
          transform: `rotate(${placement.rotateDeg}deg) scale(${scaleFactor})`,
        }}
      >
        <ChequeSheet
          template={template}
          draft={draft}
          currency={currency}
          mode="print"
          showBankGuide={false}
          calibrationOverlay={calibrationMode}
        />
      </div>
    </div>
  );
};
