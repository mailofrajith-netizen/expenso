import { Pencil, Trash2 } from 'lucide-react';
import type { Expense } from '../types';
import { formatDate } from '../utils/dateFormat';
import { CategoryBadge } from './CategoryBadge';

interface ExpenseCardProps {
  expense: Expense;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
  showUser?: boolean;
  compact?: boolean;
}

export const ExpenseCard = ({ expense, onEdit, onDelete, showUser, compact = false }: ExpenseCardProps) => {
  return (
    <div className={`flex items-center justify-between rounded-lg bg-white shadow-sm ${compact ? 'px-3 py-2' : 'rounded-xl p-4'}`}>
      <div className={`flex flex-1 items-center ${compact ? 'gap-2' : 'gap-3'}`}>
        {/* Icon */}
        {expense.category?.icon && (
          <span className={`shrink-0 text-center ${compact ? 'text-base w-5' : 'text-xl w-7'}`} title={expense.category.name}>
            {expense.category.icon}
          </span>
        )}

        {/* Category badge */}
        {expense.category && (
          <CategoryBadge category={expense.category} fixedWidth showIcon={false} />
        )}

        {/* Date + user */}
        <div className="flex items-center gap-2 text-[11px] text-gray-400">
          <span>{formatDate(expense.expense_date)}</span>
          {showUser && expense.user && (
            <span>by {expense.user.name}</span>
          )}
        </div>
      </div>

      <div className={`flex items-center ml-3 shrink-0 ${compact ? 'gap-2' : 'gap-3'}`}>
        <span className={`font-semibold text-gray-900 ${compact ? 'text-sm' : 'text-base'}`}>
          ₹{Number(expense.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                onClick={() => onEdit(expense)}
                className="rounded-lg p-2 text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(expense)}
                className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
