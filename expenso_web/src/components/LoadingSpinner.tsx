interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizes = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
};

export const LoadingSpinner = ({ size = 'md', className = '' }: LoadingSpinnerProps) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div
        className={`${sizes[size]} animate-spin rounded-full border-2 border-gray-200 border-t-primary-600`}
      />
    </div>
  );
};

export const PageLoader = () => (
  <div className="flex h-full min-h-[400px] items-center justify-center">
    <LoadingSpinner size="lg" />
  </div>
);
