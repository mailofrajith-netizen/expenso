import { cn } from '../../lib/utils'

interface BadgeProps {
  label: string
  color?: string
  variant?: 'default' | 'success' | 'danger' | 'warning'
}

const variantClass = {
  default: 'bg-gray-100 text-gray-700',
  success: 'bg-green-100 text-green-700',
  danger:  'bg-red-100 text-red-700',
  warning: 'bg-amber-100 text-amber-700',
}

export function Badge({ label, color, variant = 'default' }: BadgeProps) {
  return (
    <span
      className={cn('badge', variantClass[variant])}
      style={color ? { backgroundColor: color + '22', color } : undefined}
    >
      {label}
    </span>
  )
}
