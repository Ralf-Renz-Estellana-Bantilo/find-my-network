'use client'

import { useSession } from 'next-auth/react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { BackgroundPattern } from '@/components/shared/background-pattern'
import { GroupCard } from '@/components/groups/group-card'
import { QuickActions } from '@/components/home/quick-actions'
import { ActivityFeed } from '@/components/home/activity-feed'
import { GroupCardSkeleton, ActivityItemSkeleton } from '@/components/shared/skeleton-loader'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { useGroups } from '@/hooks/use-groups'
import { useGroupsStore } from '@/store/groups.store'
import { IconUsers, IconPlus } from '@tabler/icons-react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { ActivityItem } from '@/types'
import { useNotificationsStore } from '@/store/notifications.store'
import { useMemo } from 'react'
import { canCreateGroup } from '@/lib/permissions'

export default function HomePage() {
    const { data: session } = useSession()
    const { isLoading } = useGroups()
    const { groups } = useGroupsStore()
    const { notifications } = useNotificationsStore()

    const firstName = session?.user?.name?.split(' ')[0] || 'there'

    const greeting = useMemo(() => {
        const hour = new Date().getHours()
        if (hour < 12) return 'Good Morning'
        if (hour < 18) return 'Good Afternoon'
        return 'Good Evening'
    }, [])

    const activities: ActivityItem[] = useMemo(
        () =>
            notifications.slice(0, 6).map((n) => ({
                id: n.id,
                type:
                    n.type === 'MEMBER_JOINED'
                        ? 'joined'
                        : n.type === 'MEMBER_LEFT'
                          ? 'left'
                          : n.type === 'PIN_ADDED'
                            ? 'pinned'
                            : n.type === 'LOCATION_ARRIVED'
                              ? 'arrived'
                              : 'departed',
                userId: (n.data as Record<string, string>)?.userId || '',
                userName: n.title.split(' ')[0] || 'Someone',
                userImage: null,
                groupName: (n.data as Record<string, string>)?.groupName,
                groupId: (n.data as Record<string, string>)?.groupId,
                createdAt: n.createdAt,
            })),
        [notifications]
    )

    return (
        <MobileLayout>
            <BackgroundPattern />
            <AppHeader />

            <div className="relative z-10 px-5 pb-2 pt-4">
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                    <h1 className="text-headline-md font-bold">
                        {greeting}, {firstName}
                    </h1>
                    <p className="mt-0.5 text-body-md text-muted-foreground">
                        {groups.length > 0
                            ? 'Your network is active and everyone is safe.'
                            : 'Create or join a group to start tracking.'}
                    </p>
                </motion.div>
            </div>

            <div className="relative z-10 space-y-6 px-5 pb-6">
                {/* Active Groups */}
                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-title-lg font-semibold">Active Groups</h2>
                        <Link href="/groups">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-sm font-semibold text-primary"
                            >
                                VIEW ALL
                            </Button>
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="space-y-3">
                            <GroupCardSkeleton />
                            <GroupCardSkeleton />
                        </div>
                    ) : groups.length === 0 ? (
                        <EmptyState
                            icon={IconUsers}
                            title="No groups yet"
                            description="Create a group to start sharing locations with friends and family."
                            // eslint-disable-next-line no-empty-function
                            action={{ label: 'Create Group', disabled: true, onClick: () => {} }}
                            className="py-8"
                        />
                    ) : (
                        <div className="space-y-3">
                            {groups.slice(0, 3).map((group, i) => (
                                <GroupCard key={group.id} group={group} index={i} />
                            ))}
                        </div>
                    )}
                </section>

                {/* Quick Actions */}
                <section>
                    <h2 className="mb-3 text-title-lg font-semibold">Quick Actions</h2>
                    <QuickActions />
                </section>

                {/* Recent Activity */}
                <section>
                    <h2 className="mb-1 text-title-lg font-semibold">Recent Activity</h2>
                    {isLoading ? (
                        <div className="space-y-0">
                            {[...Array(4)].map((_, i) => (
                                <ActivityItemSkeleton key={i} />
                            ))}
                        </div>
                    ) : (
                        <ActivityFeed activities={activities} />
                    )}
                </section>
            </div>

            {/* FAB */}
            {canCreateGroup(session?.user?.userType) && (
                <Link href="/groups/create" className="fab">
                    <IconPlus className="h-6 w-6" />
                </Link>
            )}
        </MobileLayout>
    )
}
