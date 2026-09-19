import {
  AlertTriangle,
  ArrowDownLeft,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Lock,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { bankImportApi } from '../../api/bankImport';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { useCategories } from '../../hooks/useCategories';
import type { BudgetAlert } from '../../types';
import { formatDate } from '../../utils/dateFormat';
import type {
  StatementParseResult,
  StatementTransaction,
} from '../../utils/hdfcStatementParser';

/**
 * pdf.js is around half a megabyte and only this page ever needs it, so it is
 * fetched on demand rather than shipped in the bundle every other page pays
 * for. `import()` caches, so this costs one download at most.
 */
const loadParser = () => import('../../utils/hdfcStatementParser');

const formatCurrency = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface LoadSummary {
  fileName:       string;
  totalFound:     number;
  alreadyHandled: number;
  period:         { from: string; to: string } | null;
  warnings:       string[];
}

export const BankImportPage = () => {
  const { data: categories } = useCategories();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // The statement being worked through. Transactions leave this list as they
  // are added or ignored, so what remains is always "still to deal with".
  const [transactions, setTransactions] = useState<StatementTransaction[]>([]);
  const [summary,      setSummary]      = useState<LoadSummary | null>(null);

  const [isParsing,  setIsParsing]  = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loadError,  setLoadError]  = useState('');

  // A locked PDF: we hold the file while asking for its password.
  const [lockedFile,      setLockedFile]      = useState<File | null>(null);
  const [password,        setPassword]        = useState('');
  const [passwordWasWrong, setPasswordWasWrong] = useState(false);

  // Row being ignored / categorised.
  const [toIgnore,  setToIgnore]  = useState<StatementTransaction | null>(null);
  const [toAdd,     setToAdd]     = useState<StatementTransaction | null>(null);
  const [addCategoryId, setAddCategoryId] = useState('');
  const [rowBusy,   setRowBusy]   = useState(false);
  const [rowError,  setRowError]  = useState('');

  // Confirmation that something landed, shown above the list.
  const [lastAdded,   setLastAdded]   = useState('');
  const [budgetAlert, setBudgetAlert] = useState<BudgetAlert | null>(null);

  const debits  = transactions.filter(t => t.direction === 'debit');
  const credits = transactions.filter(t => t.direction === 'credit');

  // ── loading a statement ────────────────────────────────────────────────────

  const loadStatement = useCallback(async (file: File, pwd?: string) => {
    setIsParsing(true);
    setLoadError('');

    try {
      const { parseHdfcStatement } = await loadParser();
      const result: StatementParseResult = await parseHdfcStatement(file, pwd);

      // Hide anything this user has already added or ignored, so overlapping
      // statement periods do not present the same transaction twice.
      let alreadyHandled = 0;
      let fresh = result.transactions;

      try {
        const known = await bankImportApi.check(result.transactions.map(t => t.reference));
        fresh = result.transactions.filter(t => !known[t.reference]);
        alreadyHandled = result.transactions.length - fresh.length;
      } catch {
        // The statement is readable; only the duplicate check failed. Show
        // everything rather than nothing, and say why.
        result.warnings.push(
          'Could not check for transactions you have already handled, so this list may ' +
          'repeat some you have seen before.',
        );
      }

      setTransactions(fresh);
      setSummary({
        fileName:       file.name,
        totalFound:     result.transactions.length,
        alreadyHandled,
        period:         result.period,
        warnings:       result.warnings,
      });
      setLockedFile(null);
      setPassword('');
      setPasswordWasWrong(false);
      setLastAdded('');
      setBudgetAlert(null);
    } catch (err: unknown) {
      // Matched on `name` rather than `instanceof`: the parser is a separate
      // chunk, and reaching for its classes here would mean awaiting the module
      // again inside the failure path.
      const e = err as { name?: string; message?: string; wrongPassword?: boolean };

      if (e?.name === 'StatementPasswordRequired') {
        setLockedFile(file);
        setPasswordWasWrong(Boolean(e.wrongPassword));
        setPassword('');
      } else if (e?.name === 'StatementUnreadable') {
        setLoadError(e.message ?? 'This statement could not be read.');
      } else {
        setLoadError('Something went wrong while reading this statement. Please try again.');
      }
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setLoadError('Please upload the statement as a PDF file.');
      return;
    }
    setTransactions([]);
    setSummary(null);
    void loadStatement(file);
  }, [loadStatement]);

  const reset = () => {
    setTransactions([]);
    setSummary(null);
    setLoadError('');
    setLockedFile(null);
    setPassword('');
    setLastAdded('');
    setBudgetAlert(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── row actions ────────────────────────────────────────────────────────────

  const removeRow = (reference: string) =>
    setTransactions(prev => prev.filter(t => t.reference !== reference));

  const confirmIgnore = async () => {
    if (!toIgnore) return;
    setRowBusy(true);
    setRowError('');
    try {
      await bankImportApi.ignore(toIgnore);
      removeRow(toIgnore.reference);
      setToIgnore(null);
    } catch {
      setRowError('Could not ignore this transaction. Please try again.');
    } finally {
      setRowBusy(false);
    }
  };

  const confirmAdd = async () => {
    if (!toAdd || !addCategoryId) return;
    setRowBusy(true);
    setRowError('');
    try {
      const result = await bankImportApi.import(toAdd, Number(addCategoryId));
      removeRow(toAdd.reference);
      setLastAdded(`${toAdd.description.slice(0, 60)} — ${formatCurrency(toAdd.amount)}`);
      setBudgetAlert(result.budget_alert ?? null);
      setToAdd(null);
      setAddCategoryId('');
      // The expense list, dashboard and budgets all move when this lands.
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setRowError(msg || 'Could not add this expense. Please try again.');
    } finally {
      setRowBusy(false);
    }
  };

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Bank Statement Import</h1>
        <p className="mt-1 text-sm text-gray-500">
          Upload an HDFC account statement and pick which payments to add to your expenses.
          Your statement is read on this device — the file itself is never uploaded.
        </p>
      </div>

      {/* ── upload box ──────────────────────────────────────────────────── */}
      {!summary && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
          className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
            isDragging ? 'border-primary-600 bg-primary-50' : 'border-gray-300 bg-white'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />

          {isParsing ? (
            <div className="flex flex-col items-center gap-3 text-gray-600">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
              <p className="text-sm font-medium">Reading your statement…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50">
                <Upload className="h-7 w-7 text-primary-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Drop your HDFC statement here
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  PDF only. Any period — a few days, a week, a month or a custom range.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Choose file
              </button>
            </div>
          )}
        </div>
      )}

      {loadError && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="text-sm text-red-800">{loadError}</p>
            <button
              type="button"
              onClick={reset}
              className="mt-2 text-sm font-medium text-red-700 underline"
            >
              Try another file
            </button>
          </div>
        </div>
      )}

      {/* ── what was loaded ─────────────────────────────────────────────── */}
      {summary && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">{summary.fileName}</p>
                <p className="mt-0.5 text-sm text-gray-500">
                  {summary.totalFound} transaction{summary.totalFound === 1 ? '' : 's'} found
                  {summary.period && (
                    <> · {formatDate(summary.period.from)} to {formatDate(summary.period.to)}</>
                  )}
                </p>
                {summary.alreadyHandled > 0 && (
                  <p className="mt-1 text-sm text-gray-500">
                    {summary.alreadyHandled} already added or ignored earlier, so
                    {summary.alreadyHandled === 1 ? ' it is' : ' they are'} not shown again.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Upload another
            </button>
          </div>

          {summary.warnings.length > 0 && (
            <div className="mt-4 space-y-2">
              {summary.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 rounded-lg bg-amber-50 p-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                  <p className="text-sm text-amber-800">{w}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {lastAdded && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-800">Added to your expenses</p>
            <p className="mt-0.5 text-sm text-green-700">{lastAdded}</p>
            {budgetAlert && (
              <p className="mt-1 text-sm text-amber-700">
                {budgetAlert.status === 'exceeded'
                  ? `You have gone over your ${budgetAlert.category_name} budget — ${formatCurrency(Number(budgetAlert.spent))} of ${formatCurrency(Number(budgetAlert.limit))}.`
                  : `You are close to your ${budgetAlert.category_name} budget — ${formatCurrency(Number(budgetAlert.spent))} of ${formatCurrency(Number(budgetAlert.limit))}.`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── money going out: the actionable list ────────────────────────── */}
      {summary && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="text-base font-semibold text-gray-900">Payments to sort out</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Add a payment to your expenses, or ignore it if it does not belong there.
            </p>
          </div>

          {debits.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-green-500" />
              <p className="mt-3 text-sm font-medium text-gray-900">Nothing left to sort out</p>
              <p className="mt-1 text-sm text-gray-500">
                Every payment in this statement has been added or ignored.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Details</th>
                    <th className="px-5 py-3 text-right font-medium">Amount</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {debits.map(txn => (
                    <tr key={txn.reference} className="align-top">
                      <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                        {formatDate(txn.date)}
                      </td>
                      <td className="px-5 py-4">
                        <p className="max-w-md break-words text-gray-900">{txn.description}</p>
                        {txn.referenceKind === 'ref' && (
                          <p className="mt-0.5 text-xs text-gray-400">Ref {txn.reference}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-medium text-gray-900">
                        {formatCurrency(txn.amount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => { setToAdd(txn); setAddCategoryId(''); setRowError(''); }}
                            className="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700"
                          >
                            Add to Expense
                          </button>
                          <button
                            type="button"
                            onClick={() => { setToIgnore(txn); setRowError(''); }}
                            className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            Ignore
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── money coming in: shown, but not expenses ────────────────────── */}
      {summary && credits.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-4">
            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
            <div>
              <h2 className="text-base font-semibold text-gray-900">Money received</h2>
              <p className="mt-0.5 text-sm text-gray-500">
                Listed so you can see the whole statement. These are not expenses, so there is
                nothing to sort out here — add them under Income if you need them.
              </p>
            </div>
          </div>
          <div className="divide-y divide-gray-100">
            {credits.map(txn => (
              <div key={txn.reference} className="flex items-start justify-between gap-4 px-5 py-3">
                <div className="flex items-start gap-3">
                  <ArrowDownLeft className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-900">{txn.description}</p>
                    <p className="mt-0.5 text-xs text-gray-400">{formatDate(txn.date)}</p>
                  </div>
                </div>
                <p className="whitespace-nowrap text-sm font-medium text-green-700">
                  {formatCurrency(txn.amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── password prompt for a locked statement ──────────────────────── */}
      <Modal
        isOpen={lockedFile !== null}
        onClose={() => { setLockedFile(null); setPassword(''); }}
        title="This statement is password protected"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (lockedFile && password) void loadStatement(lockedFile, password);
          }}
          className="space-y-4"
        >
          <div className="flex items-start gap-3 rounded-lg bg-gray-50 p-3">
            <Lock className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
            <p className="text-sm text-gray-600">
              HDFC locks emailed statements. The password is the one from the bank's email —
              usually your customer ID or date of birth. It is used here only to open the file.
            </p>
          </div>

          <div>
            <label htmlFor="statement-password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="statement-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
            {passwordWasWrong && (
              <p className="mt-1.5 text-sm text-red-600">
                That password did not open the file. Please try again.
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { setLockedFile(null); setPassword(''); }}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!password || isParsing}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {isParsing ? 'Opening…' : 'Open statement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── choose a category, then Done ────────────────────────────────── */}
      <Modal
        isOpen={toAdd !== null}
        onClose={() => { setToAdd(null); setRowError(''); }}
        title="Add to expenses"
        maxWidth="md"
      >
        {toAdd && (
          <div className="space-y-4">
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-900">{toAdd.description}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{formatDate(toAdd.date)}</p>
                </div>
                <p className="whitespace-nowrap text-sm font-semibold text-gray-900">
                  {formatCurrency(toAdd.amount)}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="expense-category" className="block text-sm font-medium text-gray-700">
                Which category does this belong to?
              </label>
              <select
                id="expense-category"
                value={addCategoryId}
                onChange={(e) => setAddCategoryId(e.target.value)}
                autoFocus
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
              >
                <option value="">Choose a category…</option>
                {(categories ?? []).filter(c => c.is_active).map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {rowError && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3">
                <X className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                <p className="text-sm text-red-700">{rowError}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { setToAdd(null); setRowError(''); }}
                disabled={rowBusy}
                className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAdd}
                disabled={!addCategoryId || rowBusy}
                className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {rowBusy ? 'Adding…' : 'Done'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── ignore, with the OK / Cancel confirmation the CR asks for ───── */}
      <ConfirmDialog
        isOpen={toIgnore !== null}
        onClose={() => { setToIgnore(null); setRowError(''); }}
        onConfirm={confirmIgnore}
        isLoading={rowBusy}
        title="Ignore this transaction?"
        confirmLabel="OK"
        variant="warning"
        message={
          toIgnore
            ? `${toIgnore.description.slice(0, 80)} — ${formatCurrency(toIgnore.amount)}. ` +
              'It will be removed from this list and will not appear again, even if you ' +
              'upload a statement covering the same dates. No expense will be created.'
            : ''
        }
      />

      {rowError && toIgnore && (
        <div className="rounded-lg bg-red-50 p-3">
          <p className="text-sm text-red-700">{rowError}</p>
        </div>
      )}

    </div>
  );
};
