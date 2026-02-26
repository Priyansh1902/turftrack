'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils/cn';

interface CardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  variant?: 'glass' | 'glass-strong' | 'solid';
  hover?: boolean;
}

export function Card({ 
  children, 
  className, 
  variant = 'glass',
  hover = false,
  ...props
}: CardProps) {
  const variants = {
    glass: 'glass',
    'glass-strong': 'glass-strong',
    solid: 'bg-carbon-800 border border-carbon-700',
  };

  return (
    <motion.div
      className={cn('rounded-xl p-6', variants[variant], className)}
      whileHover={hover ? { scale: 1.02, y: -2 } : undefined}
      transition={hover ? { duration: 0.2 } : undefined}
      {...props}
    >
      {children}
    </motion.div>
  );
}
