'use client'

import { useSession, signOut } from 'next-auth/react'
import {
    IconBell,
    IconUser,
    IconUsersGroup,
    IconSettings,
    IconAdjustments,
    IconLogout,
} from '@tabler/icons-react'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useNotificationsStore } from '@/store/notifications.store'
import { getInitials } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { canAccessConfiguration } from '@/lib/permissions'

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
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            aria-label="Open account menu"
                            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        >
                            <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-primary/20">
                                <AvatarImage
                                    src={session?.user?.image || ''}
                                    alt={session?.user?.name || ''}
                                />
                                <AvatarFallback className="bg-primary text-xs font-bold text-white">
                                    {getInitials(session?.user?.name)}
                                </AvatarFallback>
                            </Avatar>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={8}>
                        <DropdownMenuLabel className="flex flex-col">
                            <span className="truncate text-label-lg font-semibold text-foreground">
                                {session?.user?.name || 'Signed in'}
                            </span>
                            {session?.user?.email && (
                                <span className="truncate text-label-md font-normal text-muted-foreground">
                                    {session.user.email}
                                </span>
                            )}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link href="/profile">
                                <IconUser className="h-4 w-4" />
                                Profile
                            </Link>
                        </DropdownMenuItem>
                        {canAccessConfiguration(session?.user?.userType) && (
                            <>
                                <DropdownMenuItem asChild>
                                    <Link href="/users">
                                        <IconUsersGroup className="h-4 w-4" />
                                        User Manager
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/configuration">
                                        <IconAdjustments className="h-4 w-4" />
                                        Configuration
                                    </Link>
                                </DropdownMenuItem>
                            </>
                        )}
                        <DropdownMenuItem asChild>
                            <Link href="/settings">
                                <IconSettings className="h-4 w-4" />
                                Settings
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            destructive
                            onSelect={(e) => {
                                e.preventDefault()
                                signOut({ callbackUrl: '/login' })
                            }}
                        >
                            <IconLogout className="h-4 w-4 stroke-tertiary" />
                            <span className="text-label-lg text-tertiary">Sign Out</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    )
}
