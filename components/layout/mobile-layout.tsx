import { BottomNav } from './bottom-nav'
import { cn } from '@/lib/utils'

interface MobileLayoutProps {
    children: React.ReactNode
    showNav?: boolean
    className?: string
    fullscreen?: boolean
}

export function MobileLayout({
    children,
    showNav = true,
    className,
    fullscreen = false,
}: MobileLayoutProps) {
    return (
        <div className="relative mx-auto flex min-h-screen flex-col bg-background min-[800px]:max-w-md min-[800px]:border-x min-[800px]:border-outline-variant/60 min-[800px]:shadow-sm">
            <main
                className={cn(
                    'flex-1',
                    showNav && !fullscreen && 'pb-[calc(64px+env(safe-area-inset-bottom,12px))]',
                    className
                )}
            >
                {children}
            </main>
            {showNav && <BottomNav />}
        </div>
    )
}
