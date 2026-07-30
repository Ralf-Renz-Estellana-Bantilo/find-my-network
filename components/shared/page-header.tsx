import { cn } from '@/lib/utils'

interface PageHeaderProps {
    title: string
    subtitle?: string
    actions?: React.ReactNode
    className?: string
}

export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
    return (
        <div className={cn('flex items-start justify-between px-5 pb-2 pt-4', className)}>
            <div>
                <h1 className="text-headline-sm font-bold">{title}</h1>
                {subtitle && (
                    <p className="mt-0.5 text-body-md text-muted-foreground">{subtitle}</p>
                )}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
    )
}
