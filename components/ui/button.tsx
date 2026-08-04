'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.98]',
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground hover:bg-primary-deep',
                destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
                outline:
                    'border border-outline-variant bg-background text-foreground hover:bg-hairline-cool',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/90',
                ghost: 'text-foreground hover:bg-hairline-cool',
                link: 'text-foreground underline underline-offset-4 hover:no-underline',
                glass: 'glass text-foreground hover:bg-hairline-cool',
            },
            size: {
                default: 'h-9 px-4 py-2 text-sm',
                sm: 'h-8 rounded-sm px-3 text-xs',
                lg: 'h-11 rounded-sm px-6 text-sm',
                xl: 'h-12 rounded-sm px-8 text-sm font-medium',
                icon: 'h-9 w-9',
            },
        },
        defaultVariants: { variant: 'default', size: 'default' },
    }
)

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : 'button'
        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                {...props}
            />
        )
    }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
