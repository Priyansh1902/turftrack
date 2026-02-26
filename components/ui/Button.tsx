'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils/cn';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  neonColor?: string;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  neonColor,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = 'font-bold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variants = {
    primary: neonColor 
      ? `bg-transparent border-2 hover:bg-opacity-20 neon-glow`
      : 'bg-neon-blue text-carbon-900 hover:bg-neon-blue/90 neon-glow',
    secondary: 'glass hover:glass-strong',
    ghost: 'hover:bg-white/10',
    danger: 'bg-neon-pink text-white hover:bg-neon-pink/90',
  };
  
  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  const style = neonColor && variant === 'primary' 
    ? { 
        borderColor: neonColor, 
        color: neonColor,
        backgroundColor: `${neonColor}20`
      } 
    : undefined;

  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      style={style}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading...
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
}
