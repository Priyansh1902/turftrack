'use client';

import { cn } from '@/lib/utils/cn';
import { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-semibold mb-2 text-white/90">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            'w-full px-4 py-3 glass rounded-lg',
            'text-white placeholder:text-white/40',
            'focus:outline-none focus:ring-2 focus:ring-neon-blue/50',
            'transition-all duration-200',
            error && 'ring-2 ring-neon-pink/50',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-neon-pink">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
