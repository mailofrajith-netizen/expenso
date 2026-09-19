import { apiClient } from './client';
import type { BudgetAlert, Expense } from '../types';
import type { StatementTransaction } from '../utils/hdfcStatementParser';

/** What the server already knows about, keyed by reference. */
export type KnownTransactions = Record<string, 'imported' | 'ignored'>;

const toPayload = (txn: StatementTransaction) => ({
  bank:           'hdfc',
  reference:      txn.reference,
  reference_kind: txn.referenceKind,
  txn_date:       txn.date,
  description:    txn.description.slice(0, 500),
  amount:         txn.amount,
  direction:      txn.direction,
});

export const bankImportApi = {
  /**
   * Ask which of these statement lines have already been dealt with. Used to
   * hide transactions the user has seen before when statement periods overlap.
   */
  check: async (references: string[]): Promise<KnownTransactions> => {
    const response = await apiClient.post<{ known: KnownTransactions | [] }>(
      '/bank-import/check',
      { bank: 'hdfc', references },
    );
    // Laravel encodes an empty keyed collection as [], not {}.
    const known = response.data.known;
    return Array.isArray(known) ? {} : known;
  },

  ignore: async (txn: StatementTransaction): Promise<void> => {
    await apiClient.post('/bank-import/ignore', toPayload(txn));
  },

  import: async (
    txn: StatementTransaction,
    categoryId: number,
  ): Promise<{ expense: Expense; budget_alert: BudgetAlert | null }> => {
    const response = await apiClient.post<{ expense: Expense; budget_alert: BudgetAlert | null }>(
      '/bank-import/import',
      { ...toPayload(txn), category_id: categoryId },
    );
    return response.data;
  },
};
