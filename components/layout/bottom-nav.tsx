'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    IconHome,
    IconHomeFilled,
    IconUsers,
    IconUsersGroup,
    IconMap,
    IconMap2,
    IconUser,
    IconUserFilled,
    type Icon,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { useNotificationsStore } from '@/store/notifications.store'

const navItems: {
    href: string
    label: string
    icon: Icon
    activeIcon: Icon
}[] = [
    { href: '/', label: 'Home', icon: IconHome, activeIcon: IconHomeFilled },
    { href: '/groups', label: 'Groups', icon: IconUsers, activeIcon: IconUsersGroup },
    { href: '/map', label: 'Map', icon: IconMap, activeIcon: IconMap2 },
    { href: '/profile', label: 'Profile', icon: IconUser, activeIcon: IconUserFilled },
]

export function BottomNav() {
    const pathname = usePathname()
    const { unreadCount } = useNotificationsStore()

    return (
        <nav
            aria-label="Primary"
            className="safe-area-bottom fixed inset-x-0 bottom-0 z-40 mx-auto border-t border-outline-variant/60 bg-surface/85 backdrop-blur-xl backdrop-saturate-150 min-[800px]:max-w-md"
        >
            <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
            <div className="flex h-16 items-stretch justify-around px-2">
                {navItems.map(({ href, label, icon: Icon, activeIcon: ActiveIcon }) => {
                    const isActive =
                        pathname === href || (href !== '/' && pathname.startsWith(href))
                    const showBadge = label === 'Home' && unreadCount > 0
                    const CurrentIcon = isActive ? ActiveIcon : Icon

                    return (
                        <Link
                            key={href}
                            href={href}
                            aria-label={label}
                            aria-current={isActive ? 'page' : undefined}
                            className="group relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 outline-none"
                        >
                            <motion.div
                                whileTap={{ scale: 0.9 }}
                                className="relative flex h-8 w-16 items-center justify-center"
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="nav-pill"
                                        className="absolute inset-0 rounded-full bg-primary/15"
                                        transition={{
                                            type: 'spring',
                                            stiffness: 380,
                                            damping: 32,
                                        }}
                                    />
                                )}
                                <span className="relative">
                                    <CurrentIcon
                                        className={cn(
                                            'h-[22px] w-[22px] transition-colors',
                                            isActive
                                                ? 'text-primary-deep dark:text-primary'
                                                : 'text-muted-foreground group-hover:text-foreground'
                                        )}
                                        strokeWidth={isActive ? 2 : 1.6}
                                    />
                                    {showBadge && (
                                        <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold leading-none text-white ring-2 ring-surface">
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </span>
                            </motion.div>
                            <span
                                className={cn(
                                    'text-[11px] leading-none tracking-tight transition-colors',
                                    isActive
                                        ? 'font-semibold text-primary-deep dark:text-primary'
                                        : 'font-medium text-muted-foreground group-hover:text-foreground'
                                )}
                            >
                                {label}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
