/**
 * HDFC bank statement (PDF) → list of transactions.
 *
 * The PDF is read here, in the browser. Nothing is uploaded: only the
 * transactions the user chooses to keep are sent to the API. That matters —
 * a bank statement is about the most sensitive file this app will ever touch.
 *
 * ── How a statement is read ───────────────────────────────────────────────
 * pdf.js gives us positioned text fragments, not rows, so the first job is to
 * put fragments back into lines (same y = same line) and lines back into
 * transactions. An HDFC row looks like this once its fragments are joined:
 *
 *   01/04/25  UPI-SWIGGY-SWIGGY@YBL-...  0000504912345678  01/04/25  450.00  12,345.67
 *   └ date    └ narration                └ Chq./Ref.No     └ value   └ amt   └ balance
 *
 * Only ONE of the Withdrawal / Deposit columns is ever filled, so every
 * transaction row ends with exactly two numbers: the amount and the closing
 * balance. That is far more dependable than guessing column x-positions,
 * which shift between statement templates — so the amount is read from the
 * end of the line, and whether it was money in or money out is decided by
 * which way the closing balance moved. A running balance cannot lie about
 * its own direction.
 */
import { getDocument, GlobalWorkerOptions, PasswordResponses } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// pdf.js does its parsing in a web worker so a big statement never freezes the
// page. Vite gives us the built worker's URL; this must be set before the
// first getDocument() call.
GlobalWorkerOptions.workerSrc = workerUrl;

// ── types ────────────────────────────────────────────────────────────────────

export type TxnDirection = 'debit' | 'credit';

export interface StatementTransaction {
  /** Stable key used to recognise this line if the statement is uploaded again. */
  reference:     string;
  referenceKind: 'ref' | 'fingerprint';
  date:          string;        // YYYY-MM-DD
  description:   string;
  amount:        number;        // always positive
  direction:     TxnDirection;
  balance:       number | null; // closing balance after this transaction
  /** The raw line, kept so a mis-read row can be shown to the user as-is. */
  raw:           string;
}

export interface StatementParseResult {
  transactions: StatementTransaction[];
  period:       { from: string; to: string } | null;
  pageCount:    number;
  /** Non-fatal oddities worth showing the user (e.g. a row that did not add up). */
  warnings:     string[];
}

/** Thrown when the PDF is locked. `wrongPassword` distinguishes a retry from a first ask. */
export class StatementPasswordRequired extends Error {
  constructor(public readonly wrongPassword: boolean) {
    super(wrongPassword ? 'Incorrect password.' : 'This statement is password protected.');
    this.name = 'StatementPasswordRequired';
  }
}

/** Thrown when the file opened fine but holds nothing that looks like an HDFC statement. */
export class StatementUnreadable extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StatementUnreadable';
  }
}

// ── small helpers ────────────────────────────────────────────────────────────

const DATE_RE   = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/;
const AMOUNT_RE = /^-?[\d,]+\.\d{2}$/;

/** dd/mm/yy or dd/mm/yyyy → YYYY-MM-DD. Returns null if it is not a date. */
const toIsoDate = (token: string): string | null => {
  const m = DATE_RE.exec(token);
  if (!m) return null;

  const [, dd, mm, yy] = m;
  const year  = yy.length === 2 ? 2000 + Number(yy) : Number(yy);
  const day   = Number(dd);
  const month = Number(mm);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

const toNumber = (token: string): number => Number(token.replace(/,/g, ''));

/**
 * FNV-1a. Not cryptography — just a short, stable digest so two runs over the
 * same statement produce the same fallback reference.
 */
const hash = (input: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
};

/**
 * Is this token usable as the bank's own transaction reference?
 *
 * HDFC leaves Chq./Ref.No blank on some rows and prints a run of zeros on
 * others, and neither can tell two transactions apart.
 */
const isUsableReference = (token: string): boolean => {
  const t = token.trim();
  if (t.length < 4) return false;
  if (!/\d/.test(t)) return false;                     // must carry at least one digit
  if (/^0+$/.test(t.replace(/\D/g, ''))) return false; // 0000000000 and friends
  return /^[A-Za-z0-9@./_-]+$/.test(t);
};

/**
 * A Chq./Ref.No cell HDFC filled with zeros. It occupies the ref column but
 * identifies nothing, so it is dropped rather than left to trail the narration.
 */
const isBlankReferencePlaceholder = (token: string): boolean => {
  const digits = token.replace(/\D/g, '');
  return digits.length >= 4 && /^0+$/.test(digits);
};

/** Lines that are page furniture rather than transactions. */
const isNoiseLine = (text: string): boolean => {
  const t = text.toLowerCase();
  return (
    t.includes('statement of account')  ||
    t.includes('account branch')        ||
    t.includes('page no')               ||
    // "Opening Balance" in the table, "Closing Bal" in the summary block —
    // match the shorter form so both spellings are caught.
    t.includes('opening bal')           ||
    t.includes('closing bal')           ||
    t.includes('statement summary')     ||
    t.includes('generated on')          ||
    t.includes('registered office')     ||
    t.includes('this is a computer generated') ||
    t.startsWith('date narration')
  );
};

// ── PDF → lines of text ──────────────────────────────────────────────────────

interface Line {
  /** Text fragments on this line, left to right. */
  tokens: string[];
  /** x of the left edge of each token, same order as `tokens`. */
  xs:     number[];
  text:   string;
}

const isTextItem = (item: unknown): item is TextItem =>
  typeof (item as TextItem)?.str === 'string';

/**
 * Group a page's text fragments into visual lines.
 *
 * pdf.js reports a y per fragment; fragments on one printed line share it to
 * within a fraction of a point, so they are bucketed with a small tolerance
 * rather than compared exactly.
 */
const buildLines = (items: TextItem[]): Line[] => {
  const Y_TOLERANCE = 3;

  const rows: { y: number; parts: { x: number; str: string }[] }[] = [];

  for (const item of items) {
    const str = item.str.trim();
    if (!str) continue;

    const x = item.transform[4] as number;
    const y = item.transform[5] as number;

    const row = rows.find(r => Math.abs(r.y - y) <= Y_TOLERANCE);
    if (row) {
      row.parts.push({ x, str });
    } else {
      rows.push({ y, parts: [{ x, str }] });
    }
  }

  // PDF y grows upwards, so the top of the page is the LARGEST y.
  rows.sort((a, b) => b.y - a.y);

  return rows.map(row => {
    const parts = row.parts.sort((a, b) => a.x - b.x);
    return {
      tokens: parts.map(p => p.str),
      xs:     parts.map(p => p.x),
      text:   parts.map(p => p.str).join(' ').replace(/\s+/g, ' ').trim(),
    };
  });
};

// ── lines → transactions ─────────────────────────────────────────────────────

interface PendingRow {
  date:      string;
  valueDate: string | null;
  descParts: string[];
  refToken:  string | null;
  amount:    number;
  balance:   number | null;
  raw:       string;
}

/**
 * Split one transaction line into its parts.
 *
 * Tokens arrive left to right: date, narration…, [ref], value date, then the
 * two trailing numbers. Anything that does not end in two numbers is not a
 * transaction row (summary lines, wrapped narration, page furniture).
 */
const parseTransactionLine = (line: Line): PendingRow | null => {
  // pdf.js sometimes hands back a whole row as ONE fragment, sometimes as many.
  // Re-splitting on whitespace makes both shapes look the same here.
  const tokens = line.text.split(' ').filter(Boolean);
  if (tokens.length < 4) return null;

  const date = toIsoDate(tokens[0]);
  if (!date) return null;

  // Trailing numbers: [amount, closing balance]. Only one of Withdrawal /
  // Deposit is ever filled, so a well-formed row ends with exactly two.
  const trailing: number[] = [];
  let end = tokens.length - 1;
  while (end > 0 && AMOUNT_RE.test(tokens[end]) && trailing.length < 2) {
    trailing.unshift(toNumber(tokens[end]));
    end--;
  }
  if (trailing.length < 2) return null;

  const [amount, balance] = trailing;

  // Walk back from the amounts: the value date, then possibly the ref.
  let valueDate: string | null = null;
  let refToken:  string | null = null;

  if (end > 0 && toIsoDate(tokens[end])) {
    valueDate = toIsoDate(tokens[end]);
    end--;
  }
  if (end > 0 && !toIsoDate(tokens[end])) {
    if (isUsableReference(tokens[end])) {
      refToken = tokens[end];
      end--;
    } else if (isBlankReferencePlaceholder(tokens[end])) {
      // A zero-filled ref cell: consume it so it does not end up looking like
      // part of the narration, but leave refToken null so this row falls back
      // to a fingerprint.
      end--;
    }
  }

  const descParts = tokens.slice(1, end + 1);

  return { date, valueDate, descParts, refToken, amount, balance, raw: line.text };
};

// ── public entry point ───────────────────────────────────────────────────────

export const parseHdfcStatement = async (
  file: File,
  password?: string,
): Promise<StatementParseResult> => {
  const data = new Uint8Array(await file.arrayBuffer());

  let pdf;
  try {
    pdf = await getDocument({ data, password }).promise;
  } catch (err: unknown) {
    const e = err as { name?: string; code?: number };
    if (e?.name === 'PasswordException') {
      throw new StatementPasswordRequired(e.code === PasswordResponses.INCORRECT_PASSWORD);
    }
    throw new StatementUnreadable(
      'This file could not be opened as a PDF. Please upload the statement exactly as the bank sent it.',
    );
  }

  const warnings: string[] = [];
  const lines: Line[] = [];

  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const page    = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    lines.push(...buildLines(content.items.filter(isTextItem)));
  }

  const rows: PendingRow[] = [];

  // The statement's own opening balance, when it prints one. It seeds the
  // running balance so the very first transaction can be judged the same way
  // as every other — by which way the balance moved — instead of guessed.
  let openingBalance: number | null = null;

  for (const line of lines) {
    if (!line.text) continue;

    if (isNoiseLine(line.text)) {
      if (openingBalance === null && line.text.toLowerCase().includes('opening balance')) {
        const numbers = line.text.split(' ').filter(t => AMOUNT_RE.test(t));
        if (numbers.length) openingBalance = toNumber(numbers[numbers.length - 1]);
      }
      continue;
    }

    const row = parseTransactionLine(line);
    if (row) {
      rows.push(row);
      continue;
    }

    // No date and no amounts: narration that wrapped onto the next line.
    // Anything before the first transaction is a page header, so it is dropped.
    // A line carrying a figure is never wrapped narration — it is a total, a
    // summary or a row this parser failed to read, and gluing it onto the
    // previous transaction would corrupt that transaction's description.
    const looksLikeContinuation =
      rows.length > 0 &&
      !DATE_RE.test(line.tokens[0] ?? '') &&
      /[A-Za-z]/.test(line.text) &&
      !line.text.split(' ').some(t => AMOUNT_RE.test(t));

    if (looksLikeContinuation) {
      rows[rows.length - 1].descParts.push(line.text);
    }
  }

  if (rows.length === 0) {
    throw new StatementUnreadable(
      'No transactions were found in this file. It may not be an HDFC account statement, ' +
      'or it may be a scanned copy rather than one downloaded from the bank.',
    );
  }

  // ── direction, from the way the running balance moved ──────────────────────
  const transactions: StatementTransaction[] = [];

  // Counts identical (date + amount + narration) rows so two genuinely separate
  // but identical payments on one day get distinct fallback references — and
  // get them in a way that repeats across uploads, because a statement always
  // contains a whole day, never half of one.
  const seenOnDate = new Map<string, number>();

  rows.forEach((row, index) => {
    const description = row.descParts.join(' ').replace(/\s+/g, ' ').trim() || 'Bank transaction';

    let direction: TxnDirection;
    const previousBalance = index > 0 ? rows[index - 1].balance : openingBalance;

    if (previousBalance !== null && row.balance !== null) {
      direction = row.balance < previousBalance ? 'debit' : 'credit';

      // The balance should move by exactly the amount. If it does not, the row
      // was read wrongly — flag it rather than quietly booking a bad figure.
      const movement = Math.abs(row.balance - previousBalance);
      if (Math.abs(movement - row.amount) > 0.01) {
        warnings.push(
          `"${description.slice(0, 40)}" on ${row.date}: the balance moved by ` +
          `${movement.toFixed(2)} but the amount reads ${row.amount.toFixed(2)}. ` +
          'Please check this one before adding it.',
        );
      }
    } else {
      // First row of the statement — there is no earlier balance to compare
      // against. Most statement lines are payments, so treat it as money out
      // and say so.
      direction = 'debit';
      if (index === 0) {
        warnings.push(
          'This statement does not show an opening balance, so the first transaction is ' +
          'assumed to be money going out. Please check it before adding it.',
        );
      }
    }

    let reference     = row.refToken ?? '';
    let referenceKind: 'ref' | 'fingerprint' = 'ref';

    if (!reference || !isUsableReference(reference)) {
      const identity   = `${row.date}|${row.amount.toFixed(2)}|${description.toLowerCase()}`;
      const occurrence = (seenOnDate.get(identity) ?? 0) + 1;
      seenOnDate.set(identity, occurrence);

      reference     = `fp:${row.date}:${row.amount.toFixed(2)}:${hash(identity)}:${occurrence}`;
      referenceKind = 'fingerprint';
    }

    transactions.push({
      reference,
      referenceKind,
      date:        row.date,
      description,
      amount:      row.amount,
      direction,
      balance:     row.balance,
      raw:         row.raw,
    });
  });

  // A bank reference should never repeat. If one does, the column was misread —
  // fall back to a fingerprint so the two rows stay distinguishable.
  const byReference = new Map<string, number>();
  for (const txn of transactions) {
    const count = (byReference.get(txn.reference) ?? 0) + 1;
    byReference.set(txn.reference, count);
    if (count > 1) {
      const identity    = `${txn.date}|${txn.amount.toFixed(2)}|${txn.description.toLowerCase()}`;
      txn.reference     = `fp:${txn.date}:${txn.amount.toFixed(2)}:${hash(identity)}:${count}`;
      txn.referenceKind = 'fingerprint';
    }
  }

  const dates  = transactions.map(t => t.date).sort();
  const period = dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null;

  return { transactions, period, pageCount: pdf.numPages, warnings };
};
