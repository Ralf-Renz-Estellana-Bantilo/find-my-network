'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { IconSearch, IconCrown, IconShield, IconUser, IconUsers } from '@tabler/icons-react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/shared/empty-state'
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { canAccessConfiguration, normalizeUserType, USER_TYPE } from '@/lib/permissions'
import { cn, formatRelativeTime } from '@/lib/utils'
import { motion } from 'framer-motion'

type ManagedUser = {
    id: string
    name: string | null
    email: string | null
    image: string | null
    userTypeCode: string | null
    createdAt: string
    _count: { groupMemberships: number; ownedGroups: number }
}

const TYPE_META: Record<
    'normal' | 'admin' | 'super',
    { label: string; badge: string; icon: React.ReactNode; description: string }
> = {
    super: {
        label: 'Super',
        badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
        icon: <IconCrown className="h-3.5 w-3.5" />,
        description: 'Full access to all functionality',
    },
    admin: {
        label: 'Admin',
        badge: 'bg-primary/15 text-primary-deep dark:text-primary',
        icon: <IconShield className="h-3.5 w-3.5" />,
        description: 'Can create groups and send invitations',
    },
    normal: {
        label: 'Normal',
        badge: 'bg-surface-container text-muted-foreground',
        icon: <IconUser className="h-3.5 w-3.5" />,
        description: 'Standard user',
    },
}

export default function UsersPage() {
    const router = useRouter()
    const { data: session, status } = useSession()
    const { toast } = useToast()
    const queryClient = useQueryClient()
    const [search, setSearch] = useState('')

    useEffect(() => {
        if (status !== 'authenticated') return
        if (!canAccessConfiguration(session?.user?.userType)) {
            toast({
                title: 'Access denied',
                description: 'Only Super users can manage users.',
                variant: 'destructive',
            })
            router.replace('/')
        }
    }, [status, session?.user?.userType, router, toast])

    const authorized = status === 'authenticated' && canAccessConfiguration(session?.user?.userType)

    const { data: users, isLoading } = useQuery<ManagedUser[]>({
        queryKey: ['admin-users'],
        queryFn: async () => {
            const res = await fetch('/api/admin/users')
            const json = await res.json()
            if (!res.ok || !json.success) throw new Error(json.error || 'Failed to load users')
            return json.data as ManagedUser[]
        },
        enabled: authorized,
    })

    const updateType = useMutation({
        mutationFn: async ({ userId, userTypeCode }: { userId: string; userTypeCode: string }) => {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, userTypeCode }),
            })
            const json = await res.json()
            if (!res.ok || !json.success) throw new Error(json.error || 'Failed to update user')
            return json.data as ManagedUser
        },
        onSuccess: (updated) => {
            queryClient.setQueryData<ManagedUser[]>(['admin-users'], (prev) =>
                prev?.map((u) => (u.id === updated.id ? updated : u))
            )
            toast({
                title: `Updated ${updated.name || 'user'} to ${normalizeUserType(updated.userTypeCode)}`,
            })
        },
        onError: (err) => {
            toast({
                title: 'Update failed',
                description: err instanceof Error ? err.message : 'Try again',
                variant: 'destructive',
            })
        },
    })

    const filtered = useMemo(() => {
        if (!users) return []
        const q = search.trim().toLowerCase()
        if (!q) return users
        return users.filter(
            (u) =>
                (u.name || '').toLowerCase().includes(q) ||
                (u.email || '').toLowerCase().includes(q)
        )
    }, [users, search])

    if (!authorized) {
        return (
            <MobileLayout>
                <AppHeader title="User Manager" showBack backHref="/" />
            </MobileLayout>
        )
    }

    return (
        <MobileLayout>
            <AppHeader title="User Manager" showBack backHref="/" />

            <div className="space-y-4 px-5 pb-8 pt-4">
                <div className="relative">
                    <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search users by name or email..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {isLoading ? (
                    <div className="space-y-2">
                        {[...Array(4)].map((_, i) => (
                            <div
                                key={i}
                                className="h-16 animate-pulse rounded-xl border border-outline-variant/30 bg-card"
                            />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={IconUsers}
                        title={search ? 'No users found' : 'No users yet'}
                        description={
                            search
                                ? 'Try a different search term.'
                                : 'Once users sign up, they will appear here.'
                        }
                    />
                ) : (
                    <div className="overflow-hidden rounded-xl border border-outline-variant/30 bg-card">
                        {filtered.map((user, i) => {
                            const type = normalizeUserType(user.userTypeCode)
                            const meta = TYPE_META[type]
                            const isSelf = user.id === session?.user?.id
                            const isPending =
                                updateType.isPending && updateType.variables?.userId === user.id

                            return (
                                <motion.div
                                    key={user.id}
                                    initial={{ opacity: 0, x: -8 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.03 }}
                                    className={cn(
                                        'flex items-center gap-3 px-4 py-3.5',
                                        i < filtered.length - 1 &&
                                            'border-b border-outline-variant/20'
                                    )}
                                >
                                    <UserAvatar name={user.name} image={user.image} size="md" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <p className="truncate text-body-md font-semibold">
                                                {user.name || 'Unnamed'}
                                            </p>
                                            {isSelf && (
                                                <span className="text-label-sm text-muted-foreground">
                                                    (you)
                                                </span>
                                            )}
                                        </div>
                                        <p className="truncate text-label-md text-muted-foreground">
                                            {user.email || '—'}
                                        </p>
                                        <p className="text-label-md text-muted-foreground">
                                            {user._count.groupMemberships} groups · joined{' '}
                                            {formatRelativeTime(new Date(user.createdAt))}
                                        </p>
                                    </div>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                disabled={isPending}
                                                className={cn(
                                                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold transition-opacity',
                                                    meta.badge,
                                                    isPending && 'opacity-50'
                                                )}
                                            >
                                                {meta.icon}
                                                {meta.label}
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuLabel>Change user type</DropdownMenuLabel>
                                            <DropdownMenuSeparator />
                                            {(
                                                [
                                                    USER_TYPE.SUPER,
                                                    USER_TYPE.ADMIN,
                                                    USER_TYPE.NORMAL,
                                                ] as const
                                            ).map((code) => {
                                                const m = TYPE_META[code]
                                                const isCurrent = type === code
                                                const disabled =
                                                    isCurrent ||
                                                    (isSelf && code !== USER_TYPE.SUPER)
                                                return (
                                                    <DropdownMenuItem
                                                        key={code}
                                                        disabled={disabled}
                                                        onSelect={(e) => {
                                                            e.preventDefault()
                                                            if (disabled) return
                                                            updateType.mutate({
                                                                userId: user.id,
                                                                userTypeCode: code,
                                                            })
                                                        }}
                                                    >
                                                        {m.icon}
                                                        <span className="flex-1 text-sm">
                                                            {m.label}
                                                        </span>
                                                        {isCurrent && (
                                                            <span className="text-sm text-muted-foreground">
                                                                current
                                                            </span>
                                                        )}
                                                    </DropdownMenuItem>
                                                )
                                            })}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </motion.div>
                            )
                        })}
                    </div>
                )}
            </div>
        </MobileLayout>
    )
}
