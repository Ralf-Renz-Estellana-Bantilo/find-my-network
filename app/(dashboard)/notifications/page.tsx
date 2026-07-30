'use client'

import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { Button } from '@/components/ui/button'
import { useNotificationsStore } from '@/store/notifications.store'
import { useMarkNotificationRead } from '@/hooks/use-notifications'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { IconBell, IconBellOff } from '@tabler/icons-react'
import { formatRelativeTime } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { NotificationSkeleton } from '@/components/shared/skeleton-loader'

const notificationIcons: Record<string, string> = {
    MEMBER_JOINED: '👤',
    MEMBER_LEFT: '🚶',
    LOCATION_ARRIVED: '📍',
    LOCATION_DEPARTED: '🚗',
    MEMBER_OFFLINE: '💤',
    PIN_ADDED: '📌',
    GROUP_INVITE: '💌',
    SOS_ALERT: '🆘',
}

export default function NotificationsPage() {
    const { notifications, markAllAsRead, clearNotifications } = useNotificationsStore()
    const markRead = useMarkNotificationRead()
    const queryClient = useQueryClient()

    const markAllReadMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch('/api/notifications/read-all', { method: 'PATCH' })
            return res.json()
        },
        onSuccess: () => {
            markAllAsRead()
            queryClient.invalidateQueries({ queryKey: ['notifications'] })
        },
    })

    return (
        <MobileLayout>
            <AppHeader
                title="Notifications"
                showBack
                backHref="/"
                actions={
                    notifications.some((n) => !n.read) ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-sm text-primary"
                            onClick={() => markAllReadMutation.mutate()}
                        >
                            Mark all read
                        </Button>
                    ) : undefined
                }
            />

            <div className="pb-6">
                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-20">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                            <IconBellOff className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-title-lg font-semibold">No notifications</h3>
                        <p className="px-6 text-center text-body-md text-muted-foreground">
                            You're all caught up! Notifications will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-outline-variant/20">
                        {notifications.map((notification, i) => (
                            <motion.button
                                key={notification.id}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.04 }}
                                onClick={() =>
                                    !notification.read && markRead.mutate(notification.id)
                                }
                                className={cn(
                                    'flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-accent/50',
                                    !notification.read && 'bg-primary/3'
                                )}
                            >
                                <div
                                    className={cn(
                                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base',
                                        !notification.read ? 'bg-primary/10' : 'bg-muted'
                                    )}
                                >
                                    {notificationIcons[notification.type] || (
                                        <IconBell className="h-4 w-4" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p
                                        className={cn(
                                            'text-body-md',
                                            !notification.read && 'font-semibold'
                                        )}
                                    >
                                        {notification.title}
                                    </p>
                                    <p className="mt-0.5 text-label-md text-muted-foreground">
                                        {notification.body}
                                    </p>
                                    <p className="mt-1 text-label-md text-muted-foreground">
                                        {formatRelativeTime(notification.createdAt)}
                                    </p>
                                </div>
                                {!notification.read && (
                                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                                )}
                            </motion.button>
                        ))}
                    </div>
                )}
            </div>
        </MobileLayout>
    )
}
