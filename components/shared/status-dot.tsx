import { cn } from '@/lib/utils'

interface StatusDotProps {
    isOnline: boolean
    className?: string
    animated?: boolean
}

export function StatusDot({ isOnline, className, animated = false }: StatusDotProps) {
    return (
        <span className={cn('relative inline-flex', className)}>
            {isOnline && animated && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-75" />
            )}
            <span
                className={cn(
                    'relative inline-flex h-2.5 w-2.5 rounded-full',
                    isOnline ? 'bg-secondary' : 'bg-outline'
                )}
            />
        </span>
    )
}
