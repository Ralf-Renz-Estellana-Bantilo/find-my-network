'use client'

import { motion } from 'framer-motion'
import { UserAvatar } from '@/components/shared/user-avatar'
import { formatRelativeTime } from '@/lib/utils'
import Link from 'next/link'
import type { ActivityItem } from '@/types'

const activityColors = {
    joined: '#006e2c',
    left: '#b51b15',
    pinned: '#0058bd',
    arrived: '#006e2c',
    departed: '#f59e0b',
    sos: '#b51b15',
}

interface ActivityFeedProps {
    activities: ActivityItem[]
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
    if (activities.length === 0) {
        return (
            <p className="py-6 text-center text-body-md text-muted-foreground">
                No recent activity
            </p>
        )
    }

    return (
        <div className="space-y-0">
            {activities.map((activity, i) => (
                <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 border-b border-outline-variant/20 py-3 last:border-0"
                >
                    <div className="relative shrink-0">
                        <UserAvatar name={activity.userName} image={activity.userImage} size="sm" />
                        <span
                            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-gray-800"
                            style={{ backgroundColor: activityColors[activity.type] }}
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-body-md">
                            <span className="font-semibold">{activity.userName}</span>{' '}
                            <span className="text-muted-foreground">
                                {getActivityText(activity)}
                            </span>
                            {activity.groupName && (
                                <Link
                                    href={`/groups/${activity.groupId}`}
                                    className="ml-1 font-medium text-primary"
                                >
                                    {activity.groupName}
                                </Link>
                            )}
                        </p>
                        <p className="text-label-md text-muted-foreground">
                            {formatRelativeTime(activity.createdAt)}
                        </p>
                    </div>
                </motion.div>
            ))}
        </div>
    )
}

function getActivityText(activity: ActivityItem): string {
    switch (activity.type) {
        case 'joined':
            return 'joined'
        case 'left':
            return 'left'
        case 'pinned':
            return `pinned ${activity.locationName || 'a location'}`
        case 'arrived':
            return `arrived at ${activity.locationName || 'a location'}`
        case 'departed':
            return `left ${activity.locationName || 'a location'}`
        case 'sos':
            return 'sent an SOS alert!'
        default:
            return 'did something'
    }
}
