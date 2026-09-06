import type { Category } from '../types';

interface CategoryBadgeProps {
  category: Category;
  fixedWidth?: boolean; // applies 160px fixed width (≈20 chars)
  showIcon?: boolean;   // show icon inside the badge (default true)
}

export const CategoryBadge = ({ category, fixedWidth = false, showIcon = true }: CategoryBadgeProps) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-white ${
        fixedWidth ? 'w-40 justify-center overflow-hidden' : ''
      }`}
      style={{ backgroundColor: category.color || '#1a73e8' }}
      title={category.name}
    >
      {showIcon && category.icon && <span className="shrink-0">{category.icon}</span>}
      <span className={fixedWidth ? 'truncate' : ''}>{category.name}</span>
    </span>
  );
};
