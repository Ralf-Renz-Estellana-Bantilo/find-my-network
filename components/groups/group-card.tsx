'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { IconUsers, IconLock, IconWorld } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { cn, formatRelativeTime } from '@/lib/utils'
import type { GroupWithDetails } from '@/types'

interface GroupCardProps {
    group: GroupWithDetails
    index?: number
}

export function GroupCard({ group, index = 0 }: GroupCardProps) {
    const visibleMembers = group.members.slice(0, 3)
    const remainingCount = Math.max(0, group.members.length - 3)

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06, duration: 0.3 }}
        >
            <div className="rounded-lg border border-outline-variant/30 bg-card p-4 shadow-level-1">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="mb-0.5 flex items-center gap-2">
                            {group.privacy === 'PRIVATE' ? (
                                <IconLock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            ) : (
                                <IconWorld className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            )}
                            <h3 className="truncate text-title-lg font-semibold">{group.name}</h3>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-secondary" />
                            <p className="text-body-md text-muted-foreground">Updated just now</p>
                        </div>
                    </div>

                    <div className="flex items-center">
                        {visibleMembers.map((member, i) => (
                            <div
                                key={member.userId}
                                className={cn(
                                    'rounded-full ring-2 ring-white dark:ring-gray-800',
                                    i > 0 && '-ml-2'
                                )}
                            >
                                <UserAvatar
                                    name={member.user.name}
                                    image={member.user.image}
                                    size="sm"
                                />
                            </div>
                        ))}
                        {remainingCount > 0 && (
                            <div className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container ring-2 ring-white dark:ring-gray-800">
                                <span className="text-label-md font-semibold text-muted-foreground">
                                    +{remainingCount}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-outline-variant/20 pt-3">
                    <div className="flex items-center gap-1.5 text-body-md text-muted-foreground">
                        <IconUsers className="h-4 w-4" />
                        <span>{group.members.length} Active Members</span>
                    </div>
                    <Button asChild size="sm" className="h-9 rounded-lg">
                        <Link href={`/groups/${group.id}`}>Open</Link>
                    </Button>
                </div>
            </div>
        </motion.div>
    )
}
