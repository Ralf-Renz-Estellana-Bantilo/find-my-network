'use client'

import { motion } from 'framer-motion'
import { IconUserPlus, IconUsers, IconMapPin, IconShare2 } from '@tabler/icons-react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { canCreateGroup } from '@/lib/permissions'

const actions = [
    {
        label: 'Create\nGroup',
        icon: IconUserPlus,
        href: '/groups/create',
        bg: 'bg-primary/10 backdrop-blur-sm',
        color: 'text-primary',
        requiresCreateGroup: true,
    },
    {
        label: 'Join\nGroup',
        icon: IconUsers,
        href: '/groups/join',
        bg: 'bg-primary/10 backdrop-blur-sm',
        color: 'text-primary-deep',
    },
    {
        label: 'Pin\nLocation',
        icon: IconMapPin,
        href: '/map?action=pin',
        bg: 'bg-surface-container',
        color: 'text-foreground',
    },
    {
        label: 'Share My\nLocation',
        icon: IconShare2,
        href: '/map?action=share',
        bg: 'bg-surface-container',
        color: 'text-muted-foreground',
    },
]

export function QuickActions() {
    const { data: session } = useSession()
    const mayCreateGroup = canCreateGroup(session?.user?.userType)
    const visible = actions.filter((a) => !a.requiresCreateGroup || mayCreateGroup)
    return (
        <div className="grid grid-cols-2 gap-3">
            {visible.map((action, i) => (
                <motion.div
                    key={action.label}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                    whileTap={{ scale: 0.96 }}
                >
                    <Link href={action.href}>
                        <div
                            className={cn(
                                'flex flex-col items-center justify-center gap-3 rounded-xl p-5',
                                action.bg,
                                'transition-opacity hover:opacity-80'
                            )}
                        >
                            <action.icon
                                className={cn('h-7 w-7', action.color)}
                                strokeWidth={1.75}
                            />
                            <span
                                className={cn(
                                    'text-center text-label-lg leading-tight',
                                    action.color
                                )}
                            >
                                {action.label}
                            </span>
                        </div>
                    </Link>
                </motion.div>
            ))}
        </div>
    )
}
