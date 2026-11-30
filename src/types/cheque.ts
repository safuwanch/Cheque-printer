export type StandardFieldKey =
  | 'date'
  | 'payee'
  | 'amountWords1'
  | 'amountWords2'
  | 'amountFigures'
  | 'crossing'
  | 'bearerStrike'
  | 'companyStamp';

export type TextAlign = 'left' | 'center' | 'right';
export type TextCase = 'uppercase' | 'title' | 'normal';
export type FontChoice = 'sans' | 'mono' | 'serif';

export type DateFormatMode = 'boxes_ddmmyyyy' | 'dd_mm_yyyy' | 'dd_mmm_yyyy';

export interface FieldConfig {
  id: StandardFieldKey;
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  fontSizePt: number;
  fontWeight: 400 | 500 | 600 | 700;
  fontFamily: FontChoice;
  letterSpacingMm: number;
  align: TextAlign;
  textCase: TextCase;
  visible: boolean;
  prefix?: string;
  suffix?: string;
  rotationDeg?: number;
  // Special date box spacing properties
  dateFormat?: DateFormatMode;
  dateBoxStepMm?: number;
  dateGroupGapMm?: number;
  // For amount in words line 1 & 2 character wrapping hint
  maxCharsPerLine?: number;
}

export interface CustomField {
  id: string;
  label: string;
  text: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  fontSizePt: number;
  fontWeight: 400 | 500 | 600 | 700;
  fontFamily: FontChoice;
  letterSpacingMm: number;
  align: TextAlign;
  textCase: TextCase;
  rotationDeg: number;
  visible: boolean;
}

export interface BankTemplate {
  id: string;
  bankCode: string;
  bankName: string;
  country: string;
  defaultCurrency: string;
  widthMm: number;
  heightMm: number;
  accentColor: string;
  secondaryColor: string;
  paperTint: string;
  notes: string;
  isBuiltIn?: boolean;
  backgroundScanDataUrl?: string;
  backgroundScanOpacity?: number;
  fields: Record<StandardFieldKey, FieldConfig>;
  customFields: CustomField[];
}

export type PaperSizeMode = 'a4' | 'letter' | 'custom_leaf';

export type FeedAlignment =
  | 'center_portrait_cw'   // Cheque short edge first, centered on A4, left edge enters printer first (Canon MF645Cx MP tray standard)
  | 'center_portrait_ccw'  // Cheque short edge first, centered on A4, right edge enters printer first
  | 'center_landscape'     // Cheque long edge first, centered on A4 top
  | 'left_landscape'       // Cheque long edge first, left-aligned on A4 top
  | 'right_landscape'      // Cheque long edge first, right-aligned on A4 top
  | 'left_portrait_cw'     // Cheque short edge first, left-aligned on A4
  | 'right_portrait_cw'    // Cheque short edge first, right-aligned on A4
  | 'direct_custom';       // Custom page size matching exact cheque dimensions

export interface PrinterProfile {
  id: string;
  name: string;
  model: string;
  tray: string;
  paperSize: PaperSizeMode;
  feedAlignment: FeedAlignment;
  flip180: boolean;
  offsetXMm: number;
  offsetYMm: number;
  scalePercent: number;
  instructions: string;
  isBuiltIn?: boolean;
}

export interface CurrencyConfig {
  code: string;
  name: string;
  majorSingular: string;
  majorPlural: string;
  minorSingular: string;
  minorPlural: string;
  decimals: number;
  numberingSystem: 'international' | 'indian';
}

export interface ChequeDraft {
  chequeNumber: string;
  date: string; // YYYY-MM-DD
  payee: string;
  amount: string; // numeric string e.g. "25450.75"
  currencyCode: string;
  customAmountWords: string; // empty = auto-generate
  isAcPayee: boolean;
  crossingText: string;
  strikeBearer: boolean;
  companyStampText: string;
  showCompanyStamp: boolean;
  memo: string;
}

export type ChequeStatus = 'printed' | 'draft' | 'void';

export interface ChequeRecord {
  id: string;
  createdAt: string;
  printedAt?: string;
  status: ChequeStatus;
  bankTemplateId: string;
  bankName: string;
  printerProfileId: string;
  printerName: string;
  draft: ChequeDraft;
}

export interface SavedPayee {
  id: string;
  name: string;
  category: string;
  defaultAcPayee: boolean;
}

export type WorkspaceTab = 'print' | 'designer' | 'printers' | 'register';
