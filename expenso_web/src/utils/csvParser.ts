export interface ParsedTransaction {
  id: string;
  date: string;          // YYYY-MM-DD
  description: string;
  amount: number;        // always positive
  type: 'debit' | 'credit';
  status: string;
  txnId: string;
  rawRow: string[];
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  totalRows: number;
  skipped: number;
  errors: string[];
}

// ---------------------------------------------------------------------------
// Low-level CSV tokeniser — handles quoted fields that contain commas/newlines
// ---------------------------------------------------------------------------
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // escaped double-quote inside a quoted field
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseAllRows(text: string): string[][] {
  // Normalise line endings then split, but respect quoted newlines
  const rows: string[][] = [];
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        currentLine += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        currentLine += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++; // CRLF
      const trimmed = currentLine.trim();
      if (trimmed.length > 0) {
        rows.push(parseCSVLine(currentLine));
      }
      currentLine = '';
    } else {
      currentLine += ch;
    }
  }
  const trimmed = currentLine.trim();
  if (trimmed.length > 0) {
    rows.push(parseCSVLine(currentLine));
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Header detection
// ---------------------------------------------------------------------------
type ColumnMap = {
  date: number;
  description: number;
  debit: number;
  credit: number;
  amount: number;       // single combined column
  status: number;
  txnId: number;
};

const DATE_ALIASES = ['date', 'timestamp', 'transaction date', 'txn date', 'value date'];
const DESC_ALIASES = ['description', 'merchant', 'narration', 'remarks', 'details', 'particulars', 'transaction details'];
const DEBIT_ALIASES = ['debit', 'debit (inr)', 'debit amount', 'withdrawal', 'withdrawal (inr)', 'dr'];
const CREDIT_ALIASES = ['credit', 'credit (inr)', 'credit amount', 'deposit', 'deposit (inr)', 'cr'];
const AMOUNT_ALIASES = ['amount', 'transaction amount'];
const STATUS_ALIASES = ['status', 'transaction status'];
const TXNID_ALIASES = ['transaction id', 'txn id', 'txn_id', 'reference id', 'ref id', 'utr', 'order id', 'rrn'];

function detectColumns(headers: string[]): ColumnMap {
  const map: ColumnMap = {
    date: -1,
    description: -1,
    debit: -1,
    credit: -1,
    amount: -1,
    status: -1,
    txnId: -1,
  };

  headers.forEach((raw, idx) => {
    const h = raw.toLowerCase().replace(/\s+/g, ' ').trim();
    if (map.date === -1 && DATE_ALIASES.some((a) => h === a || h.includes(a))) map.date = idx;
    if (map.description === -1 && DESC_ALIASES.some((a) => h === a || h.includes(a))) map.description = idx;
    if (map.debit === -1 && DEBIT_ALIASES.some((a) => h === a || h.includes(a))) map.debit = idx;
    if (map.credit === -1 && CREDIT_ALIASES.some((a) => h === a || h.includes(a))) map.credit = idx;
    if (map.amount === -1 && AMOUNT_ALIASES.some((a) => h === a)) map.amount = idx;
    if (map.status === -1 && STATUS_ALIASES.some((a) => h === a || h.includes(a))) map.status = idx;
    if (map.txnId === -1 && TXNID_ALIASES.some((a) => h === a || h.includes(a))) map.txnId = idx;
  });

  return map;
}

// ---------------------------------------------------------------------------
// Date parsing helpers
// ---------------------------------------------------------------------------
function parseDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // ISO: 2024-03-15 or 2024-03-15T10:30:00
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);

    // Disambiguate: if first part > 12 it must be DD/MM/YYYY
    // Google Pay exports in DD/MM/YYYY — treat as such when day part > 12
    if (day > 12) {
      // Definitely DD/MM/YYYY
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    // When ambiguous, prefer DD/MM/YYYY (Google Pay default)
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  // Jan 15, 2024 or 15 Jan 2024
  const monthNames: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };
  const longMatch = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (longMatch) {
    const mm = monthNames[longMatch[2].toLowerCase().slice(0, 3)];
    if (mm) {
      return `${longMatch[3]}-${mm}-${String(parseInt(longMatch[1], 10)).padStart(2, '0')}`;
    }
  }
  const longMatch2 = s.match(/([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{4})/);
  if (longMatch2) {
    const mm = monthNames[longMatch2[1].toLowerCase().slice(0, 3)];
    if (mm) {
      return `${longMatch2[3]}-${mm}-${String(parseInt(longMatch2[2], 10)).padStart(2, '0')}`;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Amount parsing
// ---------------------------------------------------------------------------
function parseAmount(raw: string): number {
  if (!raw || raw.trim() === '') return NaN;
  // Remove currency symbols, spaces, and thousand separators
  const cleaned = raw
    .replace(/₹/g, '')
    .replace(/INR/gi, '')
    .replace(/\$/g, '')
    .replace(/,/g, '')
    .replace(/\s/g, '')
    .trim();
  if (cleaned === '' || cleaned === '-') return NaN;
  return parseFloat(cleaned);
}

// ---------------------------------------------------------------------------
// Simple unique id generator (no external deps)
// ---------------------------------------------------------------------------
function generateId(index: number): string {
  return `gpay-${Date.now()}-${index}`;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------
export function parseGPayCSV(text: string): ParseResult {
  const errors: string[] = [];
  const transactions: ParsedTransaction[] = [];
  let skipped = 0;

  if (!text || text.trim().length === 0) {
    return { transactions: [], totalRows: 0, skipped: 0, errors: ['The file is empty.'] };
  }

  const rows = parseAllRows(text);
  if (rows.length < 2) {
    return { transactions: [], totalRows: 0, skipped: 0, errors: ['The file has no data rows.'] };
  }

  // Find header row — first row that has recognisable column names
  let headerRowIndex = 0;
  let colMap: ColumnMap = detectColumns(rows[0]);

  // If header detection found nothing, try a few more rows (some exports have
  // metadata lines before the real headers)
  if (colMap.date === -1 && colMap.description === -1) {
    for (let i = 1; i < Math.min(5, rows.length); i++) {
      const candidate = detectColumns(rows[i]);
      if (candidate.date !== -1 || candidate.description !== -1) {
        headerRowIndex = i;
        colMap = candidate;
        break;
      }
    }
  }

  const dataRows = rows.slice(headerRowIndex + 1);
  const totalRows = dataRows.length;

  if (colMap.date === -1) {
    errors.push('Could not detect a date column. Ensure the CSV has a "Date" or "Timestamp" column.');
  }
  if (colMap.description === -1) {
    errors.push('Could not detect a description column.');
  }

  // Decide whether we have separate debit/credit columns or a single amount column
  const hasSeparateDebitCredit = colMap.debit !== -1;

  dataRows.forEach((row, rowIdx) => {
    const lineNum = headerRowIndex + rowIdx + 2; // 1-based

    if (row.length <= 1 && row[0] === '') {
      skipped++;
      return;
    }

    // ---- Date ----
    const rawDate = colMap.date !== -1 ? (row[colMap.date] ?? '') : '';
    const parsedDate = parseDate(rawDate);
    if (!parsedDate) {
      if (rawDate.trim() !== '') {
        errors.push(`Row ${lineNum}: Could not parse date "${rawDate}".`);
      }
      skipped++;
      return;
    }

    // ---- Status ----
    const status = colMap.status !== -1 ? (row[colMap.status] ?? '').trim() : '';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('failed') || statusLower.includes('pending')) {
      skipped++;
      return;
    }

    // ---- Amount and type ----
    let amount = NaN;
    let type: 'debit' | 'credit' = 'debit';

    if (hasSeparateDebitCredit) {
      const debitVal = parseAmount(row[colMap.debit] ?? '');
      const creditVal = colMap.credit !== -1 ? parseAmount(row[colMap.credit] ?? '') : NaN;

      if (!isNaN(debitVal) && debitVal > 0) {
        amount = debitVal;
        type = 'debit';
      } else if (!isNaN(creditVal) && creditVal > 0) {
        amount = creditVal;
        type = 'credit';
      } else {
        // Both blank/zero — skip
        skipped++;
        return;
      }
    } else {
      // Single amount column
      const rawAmount = colMap.amount !== -1
        ? (row[colMap.amount] ?? '')
        : (row[colMap.debit] ?? '');
      const parsed = parseAmount(rawAmount);
      if (isNaN(parsed) || parsed === 0) {
        skipped++;
        return;
      }
      if (parsed < 0) {
        amount = Math.abs(parsed);
        type = 'debit';
      } else {
        amount = parsed;
        type = 'credit';
      }
    }

    if (isNaN(amount) || amount === 0) {
      skipped++;
      return;
    }

    // ---- Description ----
    const description = colMap.description !== -1
      ? (row[colMap.description] ?? '').trim()
      : '';

    // ---- Transaction ID ----
    const txnId = colMap.txnId !== -1 ? (row[colMap.txnId] ?? '').trim() : '';

    transactions.push({
      id: generateId(rowIdx),
      date: parsedDate,
      description,
      amount,
      type,
      status,
      txnId,
      rawRow: row,
    });
  });

  return {
    transactions,
    totalRows,
    skipped,
    errors,
  };
}
