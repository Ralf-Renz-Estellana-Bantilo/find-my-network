'use client'

import { useSession } from 'next-auth/react'
import { IconBell, IconSettings } from '@tabler/icons-react'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useNotificationsStore } from '@/store/notifications.store'
import { getInitials } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'

interface AppHeaderProps {
    title?: string
    showBack?: boolean
    backHref?: string
    actions?: React.ReactNode
    className?: string
    transparent?: boolean
}

export function AppHeader({
    title,
    showBack,
    backHref = '/',
    actions,
    className,
    transparent = false,
}: AppHeaderProps) {
    const { data: session } = useSession()
    const { unreadCount } = useNotificationsStore()

    return (
        <header
            className={cn(
                'sticky top-0 z-30 flex h-14 items-center justify-between px-5',
                transparent ? 'bg-transparent' : 'glass border-b border-outline-variant/30',
                className
            )}
        >
            <div className="flex items-center gap-3">
                {showBack ? (
                    <Link href={backHref}>
                        <motion.div whileTap={{ scale: 0.9 }}>
                            <Button variant="ghost" size="icon" className="rounded-xl">
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m15 18-6-6 6-6" />
                                </svg>
                            </Button>
                        </motion.div>
                    </Link>
                ) : (
                    <Link href="/" className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                            </svg>
                        </div>
                        <span className="text-title-lg font-bold text-primary">
                            {title ? (
                                <h1 className="text-title-lg font-semibold">{title}</h1>
                            ) : (
                                'FindMyNetwork'
                            )}
                        </span>
                    </Link>
                )}
            </div>

            <div className="flex items-center gap-2">
                {actions}
                <Link href="/notifications" className="relative">
                    <Button variant="ghost" size="icon" className="rounded-xl">
                        <IconBell className="h-5 w-5" />
                        {unreadCount > 0 && (
                            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-tertiary" />
                        )}
                    </Button>
                </Link>
                <Link href="/profile">
                    <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-primary/20">
                        <AvatarImage
                            src={session?.user?.image || ''}
                            alt={session?.user?.name || ''}
                        />
                        <AvatarFallback className="bg-primary text-xs font-bold text-white">
                            {getInitials(session?.user?.name)}
                        </AvatarFallback>
                    </Avatar>
                </Link>
            </div>
        </header>
    )
}
