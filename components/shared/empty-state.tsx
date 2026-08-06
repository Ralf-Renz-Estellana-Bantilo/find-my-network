import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { Icon } from '@tabler/icons-react'

interface EmptyStateProps {
    icon: Icon
    title: string
    description?: string
    action?: {
        label: string
        onClick: () => void
        disabled?: boolean
    }
    className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center px-6 py-16 text-center',
                className
            )}
        >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Icon className="h-8 w-8 text-primary" />
            </div>
            <h3 className="mb-2 text-title-lg font-semibold text-foreground">{title}</h3>
            {description && (
                <p className="max-w-sm text-body-md text-muted-foreground">{description}</p>
            )}
            {action && (
                <Button
                    onClick={action.onClick}
                    disabled={action.disabled}
                    className="mt-6"
                    size="lg"
                >
                    {action.label}
                </Button>
            )}
        </div>
    )
}
