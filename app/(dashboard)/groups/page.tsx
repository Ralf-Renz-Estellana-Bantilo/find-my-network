'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { BackgroundPattern } from '@/components/shared/background-pattern'
import { GroupCard } from '@/components/groups/group-card'
import { GroupCardSkeleton } from '@/components/shared/skeleton-loader'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useGroups } from '@/hooks/use-groups'
import { useGroupsStore } from '@/store/groups.store'
import { IconUsers, IconPlus, IconSearch, IconQrcode } from '@tabler/icons-react'
import Link from 'next/link'
import { canCreateGroup } from '@/lib/permissions'

export default function GroupsPage() {
    const { data: session } = useSession()
    const { isLoading } = useGroups()
    const { groups } = useGroupsStore()
    const [search, setSearch] = useState('')
    const mayCreateGroup = canCreateGroup(session?.user?.userType)

    const filtered = groups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()))

    return (
        <MobileLayout>
            <BackgroundPattern />
            <AppHeader title="Groups" />

            <div className="relative z-10 space-y-4 px-5 pb-6 pt-4">
                {/* Search */}
                <div className="relative">
                    <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search groups..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {/* Action buttons */}
                <div
                    className={mayCreateGroup ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}
                >
                    <Button asChild variant="outline" className="gap-2">
                        <Link href="/groups/join">
                            <IconQrcode className="h-4 w-4" />
                            Join Group
                        </Link>
                    </Button>
                    {mayCreateGroup && (
                        <Button asChild className="gap-2">
                            <Link href="/groups/create">
                                <IconPlus className="h-4 w-4" />
                                Create Group
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Groups list */}
                {isLoading ? (
                    <div className="space-y-3">
                        {[...Array(3)].map((_, i) => (
                            <GroupCardSkeleton key={i} />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={IconUsers}
                        title={search ? 'No groups found' : 'No groups yet'}
                        description={
                            search
                                ? 'Try a different search term.'
                                : 'Create your first group or join one with an invite link.'
                        }
                    />
                ) : (
                    <div className="space-y-3">
                        {filtered.map((group, i) => (
                            <GroupCard key={group.id} group={group} index={i} />
                        ))}
                    </div>
                )}
            </div>

            {mayCreateGroup && (
                <Link href="/groups/create" className="fab">
                    <IconPlus className="h-6 w-6" />
                </Link>
            )}
        </MobileLayout>
    )
}
