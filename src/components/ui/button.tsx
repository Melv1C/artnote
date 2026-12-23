import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
        destructive:
          'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
        outline:
          'border bg-card shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        'ghost-active':
          'bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        'ghost-muted':
          'text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        'ghost-primary':
          'text-primary hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        'ghost-destructive':
          'text-destructive hover:bg-accent hover:text-destructive dark:hover:bg-accent/50',
        field:
          'border bg-card font-normal shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        link: 'text-primary underline-offset-4 hover:underline',
        'link-strong': 'text-primary font-semibold underline-offset-4 hover:underline',
        'link-muted': 'text-muted-foreground font-normal underline-offset-4 hover:underline',
        overlay: 'text-white hover:bg-white/20 hover:text-white',
        'overlay-filled': 'bg-white/15 text-white hover:bg-white/30 hover:text-white',
        'overlay-outline':
          'border border-white/30 bg-black/60 text-white backdrop-blur-md hover:bg-white/20 hover:text-white',
      },
      size: {
        default: 'h-10 px-4 py-2 has-[>svg]:px-3 md:h-9',
        xs: 'h-8 gap-1.5 px-3 text-xs has-[>svg]:px-2.5',
        sm: 'h-8 gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-11 px-6 text-[0.9375rem] has-[>svg]:px-4',
        icon: 'size-10 md:size-9',
      },
      shape: {
        default: '',
        pill: 'rounded-full',
        'joined-start': 'rounded-r-none border-r',
        'joined-end': 'rounded-l-none',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      shape: 'default',
    },
  },
);

function Button({
  className,
  variant,
  size,
  shape,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, shape, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
