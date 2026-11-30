import { CurrencyConfig } from '../types/cheque';

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function convertHundreds(num: number): string {
  let result = '';
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    result += `${ONES[hundreds]} Hundred`;
    if (remainder > 0) result += ' ';
  }

  if (remainder > 0) {
    if (remainder < 20) {
      result += ONES[remainder];
    } else {
      const ten = Math.floor(remainder / 10);
      const one = remainder % 10;
      result += TENS[ten];
      if (one > 0) result += ` ${ONES[one]}`;
    }
  }

  return result.trim();
}

function integerToWordsInternational(n: number): string {
  if (n === 0) return 'Zero';

  const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
  let remaining = Math.floor(n);
  let scaleIndex = 0;
  const parts: string[] = [];

  while (remaining > 0 && scaleIndex < scales.length) {
    const chunk = remaining % 1000;
    if (chunk > 0) {
      const chunkWords = convertHundreds(chunk);
      const scale = scales[scaleIndex];
      parts.unshift(scale ? `${chunkWords} ${scale}` : chunkWords);
    }
    remaining = Math.floor(remaining / 1000);
    scaleIndex++;
  }

  return parts.join(' ').trim();
}

function integerToWordsIndian(n: number): string {
  if (n === 0) return 'Zero';

  let remaining = Math.floor(n);
  const parts: string[] = [];

  const crore = Math.floor(remaining / 10000000);
  if (crore > 0) {
    parts.push(`${integerToWordsIndian(crore)} Crore`);
    remaining %= 10000000;
  }

  const lakh = Math.floor(remaining / 100000);
  if (lakh > 0) {
    parts.push(`${convertHundreds(lakh)} Lakh`);
    remaining %= 100000;
  }

  const thousand = Math.floor(remaining / 1000);
  if (thousand > 0) {
    parts.push(`${convertHundreds(thousand)} Thousand`);
    remaining %= 1000;
  }

  if (remaining > 0) {
    parts.push(convertHundreds(remaining));
  }

  return parts.join(' ').trim();
}

export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999999999999.999) {
    return null;
  }
  return parsed;
}

export function amountToWords(rawAmount: string, currency: CurrencyConfig): string {
  const numeric = parseAmount(rawAmount);
  if (numeric === null || numeric === 0) return '';

  const factor = Math.pow(10, currency.decimals);
  const roundedUnits = Math.round(numeric * factor);
  const majorPart = Math.floor(roundedUnits / factor);
  const minorPart = roundedUnits % factor;

  const toWords =
    currency.numberingSystem === 'indian'
      ? integerToWordsIndian
      : integerToWordsInternational;

  const segments: string[] = [];

  if (majorPart > 0) {
    const majorLabel =
      majorPart === 1 ? currency.majorSingular : currency.majorPlural;
    segments.push(`${toWords(majorPart)} ${majorLabel}`);
  }

  if (minorPart > 0) {
    const minorLabel =
      minorPart === 1 ? currency.minorSingular : currency.minorPlural;
    const minorText = `${toWords(minorPart)} ${minorLabel}`;
    if (segments.length > 0) {
      segments.push(`and ${minorText}`);
    } else {
      segments.push(minorText);
    }
  }

  return `${segments.join(' ')} Only`;
}

export function formatAmountFigures(
  rawAmount: string,
  decimals: number
): string {
  const numeric = parseAmount(rawAmount);
  if (numeric === null) return '';
  return numeric.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Splits amount words cleanly across Line 1 and Line 2 at word boundaries
 * based on Line 1's estimated character capacity (derived from widthMm & fontSizePt).
 */
export function splitAmountWordsTwoLines(
  fullText: string,
  line1WidthMm: number,
  fontSizePt: number,
  overrideMaxChars?: number
): [string, string] {
  const clean = fullText.trim().replace(/\s+/g, ' ');
  if (!clean) return ['', ''];

  // Average character width in mm for uppercase/title sans text (~0.62 * fontSizePt * 0.352778)
  const avgCharMm = fontSizePt * 0.352778 * 0.62;
  const maxChars =
    overrideMaxChars && overrideMaxChars > 10
      ? overrideMaxChars
      : Math.max(20, Math.floor(line1WidthMm / Math.max(avgCharMm, 1.2)));

  if (clean.length <= maxChars) {
    return [clean, ''];
  }

  const words = clean.split(' ');
  let line1 = '';
  let idx = 0;

  while (idx < words.length) {
    const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (candidate.length <= maxChars || !line1) {
      line1 = candidate;
      idx++;
    } else {
      break;
    }
  }

  const line2 = words.slice(idx).join(' ');
  return [line1, line2];
}

export function formatChequeDate(
  isoDate: string,
  mode: 'boxes_ddmmyyyy' | 'dd_mm_yyyy' | 'dd_mmm_yyyy' = 'boxes_ddmmyyyy'
): { digits: string[]; formatted: string } {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { digits: ['', '', '', '', '', '', '', ''], formatted: '' };
  }
  const [yyyy, mm, dd] = isoDate.split('-');
  const months = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  const monthIdx = Math.max(0, Math.min(11, Number(mm) - 1));
  const digits = `${dd}${mm}${yyyy}`.split('');

  if (mode === 'dd_mmm_yyyy') {
    return { digits, formatted: `${dd} ${months[monthIdx]} ${yyyy}` };
  }
  if (mode === 'dd_mm_yyyy') {
    return { digits, formatted: `${dd}/${mm}/${yyyy}` };
  }
  return { digits, formatted: `${dd}${mm}${yyyy}` };
}

export function applyTextCase(
  value: string,
  textCase: 'uppercase' | 'title' | 'normal'
): string {
  if (textCase === 'uppercase') return value.toUpperCase();
  if (textCase === 'title') {
    return value.replace(/\w\S*/g, (txt) => {
      return txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase();
    });
  }
  return value;
}
