import * as React from 'react';

import { cn } from '@/lib/utils';

function Input({
  className,
  type,
  variant = 'default',
  ...props
}: React.ComponentProps<'input'> & { variant?: 'default' | 'compact' | 'mini' | 'title' }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input bg-card flex h-11 w-full min-w-0 rounded-lg border px-3 py-1 text-base md:h-9 shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        variant === 'compact' && 'text-xs',
        variant === 'mini' && 'h-7 text-xs md:h-7 md:text-xs',
        variant === 'title' && 'h-12 font-serif text-xl italic md:h-12 md:text-xl',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
