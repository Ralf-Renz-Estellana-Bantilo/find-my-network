'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconHome, IconUsers, IconMap, IconUser } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { useNotificationsStore } from '@/store/notifications.store'

const navItems = [
    { href: '/', label: 'Home', icon: IconHome },
    { href: '/groups', label: 'Groups', icon: IconUsers },
    { href: '/map', label: 'Map', icon: IconMap },
    { href: '/profile', label: 'Profile', icon: IconUser },
]

export function BottomNav() {
    const pathname = usePathname()
    const { unreadCount } = useNotificationsStore()

    return (
        <nav className="glass safe-area-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-outline-variant/30 py-1">
            <div className="flex h-12 items-center justify-around px-2">
                {navItems.map(({ href, label, icon: Icon }) => {
                    const isActive =
                        pathname === href || (href !== '/' && pathname.startsWith(href))
                    return (
                        <Link
                            key={href}
                            href={href}
                            className="group relative flex h-full flex-1 flex-col items-center justify-center gap-1"
                        >
                            <motion.div
                                className={cn(
                                    'flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition-colors',
                                    isActive
                                        ? 'text-primary'
                                        : 'text-muted-foreground group-hover:text-foreground'
                                )}
                                whileTap={{ scale: 0.9 }}
                            >
                                {isActive && (
                                    <motion.div
                                        layoutId="nav-indicator"
                                        className="absolute inset-0 -z-10 rounded-xl bg-primary/10"
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                    />
                                )}
                                <div className="relative">
                                    <Icon
                                        className={cn(
                                            'h-7 w-7 transition-all',
                                            isActive ? 'stroke-[1.5]' : 'stroke-[1.2]'
                                        )}
                                    />
                                    {label === 'Home' && unreadCount > 0 && (
                                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-tertiary text-label-md font-bold text-white">
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </div>
                                {/* <span
                                    className={cn(
                                        'transition-all',
                                        isActive ? 'font-semibold text-primary' : 'font-medium'
                                    )}
                                >
                                    {label}
                                </span> */}
                            </motion.div>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
