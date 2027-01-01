import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { expensesApi } from '../../api/expenses';
import { useCategories } from '../../hooks/useCategories';
import { useBudgetSummary } from '../../hooks/useBudgets';
import type { BudgetAlert } from '../../types';
import { formatDate } from '../../utils/dateFormat';
import { parseGPayCSV, type ParsedTransaction } from '../../utils/csvParser';

// ── helpers ──────────────────────────────────────────────────────────────────

const formatCurrency = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── per-row state ─────────────────────────────────────────────────────────────

interface RowState {
  synced:      boolean;
  loading:     boolean;
  error:       string;
  budgetAlert: BudgetAlert | null;
}

const defaultRow = (): RowState => ({ synced: false, loading: false, error: '', budgetAlert: null });

// ── component ─────────────────────────────────────────────────────────────────

export const GPayImportPage = () => {
  const [parseResult, setParseResult] = useState<ReturnType<typeof parseGPayCSV> | null>(null);
  const [fileName,    setFileName]    = useState('');
  const [isDragging,  setIsDragging]  = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Per-row state maps  key = transaction.id
  const [debitRows, setDebitRows] = useState<Record<string, RowState>>({});

  // Category selections for debit rows
  const [debitCategory, setDebitCategory] = useState<Record<string, string>>({});

  const { data: categories }     = useCategories();
  const { data: budgetSummaries } = useBudgetSummary();

  // ── file handling ──────────────────────────────────────────────────────────

  const processFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a .csv file.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        const result = parseGPayCSV(text);
        setParseResult(result);
        setDebitRows({});
        setDebitCategory({});
      }
    };
    reader.readAsText(file, 'UTF-8');
  }, []);

  const handleDragOver  = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop      = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  // ── sync debit → expense ──────────────────────────────────────────────────

  const syncDebit = async (txn: ParsedTransaction) => {
    const catId = debitCategory[txn.id];
    if (!catId) return;

    setDebitRows(prev => ({ ...prev, [txn.id]: { ...defaultRow(), loading: true } }));
    try {
      const result = await expensesApi.create({
        amount:         txn.amount,
        category_id:    Number(catId),
        // Description is mandatory; a blank CSV cell still needs one.
        notes:          txn.description?.trim() || 'GPay payment',
        payment_method: 'upi',
        expense_date:   txn.date,
      });
      setDebitRows(prev => ({
        ...prev,
        [txn.id]: {
          synced:      true,
          loading:     false,
          error:       '',
          budgetAlert: result.budget_alert ?? null,
        },
      }));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Failed to save expense.';
      setDebitRows(prev => ({ ...prev, [txn.id]: { ...defaultRow(), error: msg } }));
    }
  };

  const syncAllDebits = async () => {
    const debits = parseResult?.transactions.filter(t => t.type === 'debit') ?? [];
    for (const txn of debits) {
      if (!debitRows[txn.id]?.synced && debitCategory[txn.id]) {
        await syncDebit(txn);
      }
    }
  };

  // ── derived lists ──────────────────────────────────────────────────────────

  const allTxns  = parseResult?.transactions ?? [];
  const debits   = allTxns.filter(t => t.type === 'debit');
  const credits  = allTxns.filter(t => t.type === 'credit');

  const pendingDebits = debits.filter(t => !debitRows[t.id]?.synced);
  const readyDebits   = pendingDebits.filter(t => !!debitCategory[t.id]);

  // ── budget status helper ───────────────────────────────────────────────────

  const getBudgetStatus = (categoryId: string) => {
    if (!budgetSummaries || !categoryId) return null;
    return budgetSummaries.find(b => String(b.category_id) === categoryId) ?? null;
  };

  // ── upload screen ──────────────────────────────────────────────────────────

  if (!parseResult) {
    return (
      <div className="space-y-5">

        {/* Instructions */}
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <p className="mb-2 text-sm font-semibold text-blue-800">How to import your bank statement</p>
          <ol className="list-decimal list-inside space-y-1 text-sm text-blue-700">
            <li>Log in to your bank's internet banking portal or mobile app</li>
            <li>Navigate to <strong>Account Statements / Transaction History</strong></li>
            <li>Select the date range and download as <strong>CSV format</strong></li>
            <li>Upload the downloaded file below</li>
          </ol>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-14 transition-colors"
          style={{
            borderColor:     isDragging ? 'var(--accent)' : 'rgba(156,163,175,0.6)',
            backgroundColor: isDragging ? 'var(--accent-light)' : 'white',
          }}
          onMouseEnter={(e) => { if (!isDragging) { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)'; (e.currentTarget as HTMLDivElement).style.backgroundColor = 'var(--accent-light)'; } }}
          onMouseLeave={(e) => { if (!isDragging) { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(156,163,175,0.6)'; (e.currentTarget as HTMLDivElement).style.backgroundColor = 'white'; } }}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl" style={{ backgroundColor: 'var(--accent-light)' }}>
            <Upload className="h-8 w-8" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="text-center">
            <p className="text-base font-medium text-gray-800">Drag &amp; drop your CSV file here</p>
            <p className="mt-1 text-sm text-gray-500">or click to browse — .csv files only</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="mb-1 text-sm font-semibold text-blue-800">How your data is processed</p>
          <ul className="list-inside list-disc space-y-0.5 text-sm text-blue-700">
            <li>Credits (money received) will be added to your <strong>monthly balance</strong></li>
            <li>Debits (money spent) can be mapped to your expense categories</li>
            <li>Your data is processed locally — never sent to any third party</li>
          </ul>
        </div>
      </div>
    );
  }

  // ── results screen ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="mt-0.5 text-sm text-gray-500">
            {fileName} — {allTxns.length} transactions ({debits.length} debits, {credits.length} credits)
          </p>
        </div>
        <button
          onClick={() => { setParseResult(null); setFileName(''); }}
          className="text-sm text-primary-600 hover:underline"
        >
          Upload different file
        </button>
      </div>

      {/* ── CREDITS SECTION — reference only ── */}
      {credits.length > 0 && (
        <div className="rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 bg-green-50 px-4 py-3">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <span className="text-sm font-semibold text-green-800">
              Incoming Transactions — {credits.length} entries
            </span>
            <span className="text-xs text-green-600">
              ({formatCurrency(credits.reduce((s, t) => s + t.amount, 0))} total)
            </span>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2 border-b border-blue-100 bg-blue-50 px-4 py-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
            <p className="text-xs text-blue-700">
              These are incoming credits (refunds, cashbacks, reversals). They are shown here for
              reference only and are <strong>not counted as income</strong>. Your salary and other
              earnings should be added separately via the <strong>Personal Incomes</strong> page.
            </p>
          </div>

          <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-2.5 text-left text-[13px] font-semibold uppercase text-gray-500">Date</th>
                <th className="px-4 py-2.5 text-left text-[13px] font-semibold uppercase text-gray-500">Description</th>
                <th className="px-4 py-2.5 text-right text-[13px] font-semibold uppercase text-gray-500">Amount</th>
                <th className="px-4 py-2.5 text-left text-[13px] font-semibold uppercase text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {credits.map(txn => (
                <tr key={txn.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{formatDate(txn.date)}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate">{txn.description}</td>
                  <td className="px-4 py-3 text-right text-base font-semibold text-green-600">
                    +{formatCurrency(txn.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-500">
                      Reference only
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* ── DEBITS SECTION ── */}
      {debits.length > 0 && (
        <div className="rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 bg-primary-50 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-primary-800">
                Debits — {debits.length} transactions
              </span>
              <span className="text-xs text-primary-600">
                ({formatCurrency(debits.reduce((s, t) => s + t.amount, 0))} total)
              </span>
            </div>
            {readyDebits.length > 0 && (
              <button
                onClick={syncAllDebits}
                className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
              >
                Sync All Ready ({readyDebits.length})
              </button>
            )}
          </div>

          <div className="divide-y divide-gray-50">
            {debits.map(txn => {
              const row       = debitRows[txn.id];
              const catId     = debitCategory[txn.id] ?? '';
              const budget    = getBudgetStatus(catId);

              return (
                <div key={txn.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    {/* Date */}
                    <span className="w-24 shrink-0 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(txn.date)}
                    </span>

                    {/* Description */}
                    <span className="flex-1 min-w-0 text-sm font-medium text-gray-800 truncate">
                      {txn.description || '—'}
                    </span>

                    {/* Amount */}
                    <span className="shrink-0 text-base font-semibold text-red-600 w-24 text-right">
                      -{formatCurrency(txn.amount)}
                    </span>

                    {/* Category select OR synced badge */}
                    {row?.synced ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-1 text-xs font-medium text-primary-700 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {categories?.find(c => String(c.id) === catId)?.name ?? 'Saved'}
                      </span>
                    ) : (
                      <select
                        value={catId}
                        onChange={e => setDebitCategory(prev => ({ ...prev, [txn.id]: e.target.value }))}
                        disabled={row?.loading}
                        className="w-40 shrink-0 rounded-lg border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:opacity-50"
                      >
                        <option value="">Select category</option>
                        {categories?.filter(c => c.is_active).map(c => (
                          <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                        ))}
                      </select>
                    )}

                    {/* Sync button */}
                    {!row?.synced && (
                      <button
                        onClick={() => syncDebit(txn)}
                        disabled={!catId || row?.loading}
                        className="shrink-0 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        {row?.loading
                          ? <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          : 'Sync'}
                      </button>
                    )}
                  </div>

                  {/* Budget status row */}
                  {catId && !row?.synced && budget && (
                    <div className={`mt-1.5 ml-24 flex items-center gap-1.5 text-xs ${
                      budget.status === 'exceeded' ? 'text-red-600'
                      : budget.status === 'warning' ? 'text-amber-600'
                      : 'text-gray-400'
                    }`}>
                      {budget.status !== 'ok' && <AlertTriangle className="h-3 w-3" />}
                      <span>
                        Budget: ₹{Number(budget.spent).toLocaleString('en-IN')} / ₹{Number(budget.limit).toLocaleString('en-IN')} used
                        {budget.status === 'exceeded' && ' — Limit exceeded'}
                        {budget.status === 'warning'  && ' — Near limit'}
                      </span>
                    </div>
                  )}

                  {/* Post-sync budget alert */}
                  {row?.synced && row.budgetAlert && (
                    <div className={`mt-1.5 ml-24 flex items-center gap-1.5 text-xs ${
                      row.budgetAlert.status === 'exceeded' ? 'text-red-600' : 'text-amber-600'
                    }`}>
                      <AlertTriangle className="h-3 w-3" />
                      {row.budgetAlert.status === 'exceeded'
                        ? `Budget exceeded for ${row.budgetAlert.category_name} — ₹${row.budgetAlert.spent} spent of ₹${row.budgetAlert.limit}`
                        : `Warning: ₹${row.budgetAlert.spent} of ₹${row.budgetAlert.limit} limit used for ${row.budgetAlert.category_name}`}
                    </div>
                  )}

                  {/* Per-row error */}
                  {row?.error && !row.synced && (
                    <p className="mt-1 ml-24 text-xs text-red-500">{row.error}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Summary footer */}
          {debits.some(t => debitRows[t.id]?.synced) && (
            <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-600">
              {debits.filter(t => debitRows[t.id]?.synced).length} of {debits.length} transactions synced
              {' — '}
              {formatCurrency(
                debits
                  .filter(t => debitRows[t.id]?.synced)
                  .reduce((s, t) => s + t.amount, 0)
              )} added to expenses
            </div>
          )}
        </div>
      )}

      {allTxns.length === 0 && (
        <div className="rounded-xl bg-white p-10 text-center shadow-sm text-gray-500">
          No transactions found in this file. Please check the CSV format.
        </div>
      )}
    </div>
  );
};
