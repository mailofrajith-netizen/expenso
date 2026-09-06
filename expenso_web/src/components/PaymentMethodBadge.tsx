import { Banknote, CreditCard, Landmark, QrCode } from 'lucide-react';
import type { PaymentMethod } from '../types';

interface PaymentMethodBadgeProps {
  method: PaymentMethod;
}

const methodConfig: Record<PaymentMethod, { label: string; icon: React.ElementType }> = {
  cash:          { label: 'Cash',          icon: Banknote   },
  upi:           { label: 'UPI',           icon: QrCode     },
  card:          { label: 'Card',          icon: CreditCard },
  bank_transfer: { label: 'Bank Transfer', icon: Landmark   },
};

export const PaymentMethodBadge = ({ method }: PaymentMethodBadgeProps) => {
  const config = methodConfig[method] ?? { label: method, icon: Banknote };
  const Icon   = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{
        backgroundColor: 'var(--accent-light, rgba(15,122,153,0.10))',
        color:           'var(--accent, #0F7A99)',
        border:          '1px solid var(--accent-ring, rgba(15,122,153,0.20))',
      }}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
};
