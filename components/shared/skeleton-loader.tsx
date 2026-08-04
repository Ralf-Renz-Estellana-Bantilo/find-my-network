import { Skeleton } from '@/components/ui/skeleton'

export function GroupCardSkeleton() {
    return (
        <div className="space-y-3 rounded-lg border border-outline-variant/30 p-4">
            <div className="flex items-center justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-3 w-24" />
                </div>
                <div className="flex -space-x-2">
                    {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-8 w-8 rounded-full ring-2 ring-surface" />
                    ))}
                </div>
            </div>
            <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-9 w-16 rounded-lg" />
            </div>
        </div>
    )
}

export function ActivityItemSkeleton() {
    return (
        <div className="flex items-center gap-3 py-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-24" />
            </div>
        </div>
    )
}

export function MemberListSkeleton() {
    return (
        <div className="space-y-0">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                    <Skeleton className="h-11 w-11 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-5 w-12 rounded-full" />
                </div>
            ))}
        </div>
    )
}

export function NotificationSkeleton() {
    return (
        <div className="flex items-start gap-3 p-4">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-16" />
            </div>
        </div>
    )
}
