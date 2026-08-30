'use client'

import { InviteShare } from '@/components/groups/invite-share'
import { AppHeader } from '@/components/layout/app-header'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { MemberListSkeleton } from '@/components/shared/skeleton-loader'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDeleteGroup } from '@/hooks/use-groups'
import { useToast } from '@/hooks/use-toast'
import { canRemoveGroupMember } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import type { GroupWithDetails } from '@/types'
import {
    IconCrown,
    IconMap,
    IconSettings,
    IconShield,
    IconTrash,
    IconUserMinus,
} from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

async function fetchGroup(id: string) {
    const res = await fetch(`/api/groups/${id}`)
    if (!res.ok) throw new Error('Failed to load group')
    const data = await res.json()
    return data.data as GroupWithDetails & { invitations: Array<{ code: string }> }
}

async function fetchInvite(groupId: string) {
    const res = await fetch(`/api/groups/${groupId}/invite`)
    if (!res.ok) return null
    const data = await res.json()
    return data.data as { code: string } | null
}

export default function GroupDetailPage() {
    const { id } = useParams<{ id: string }>()
    const { data: session } = useSession()
    const router = useRouter()
    const { toast } = useToast()
    const deleteGroup = useDeleteGroup()

    const { data: group, isLoading } = useQuery({
        queryKey: ['group', id],
        queryFn: () => fetchGroup(id),
        enabled: !!id,
    })

    const { data: invitation, refetch: refetchInvite } = useQuery({
        queryKey: ['group-invite', id],
        queryFn: () => fetchInvite(id),
        enabled: !!id,
    })

    const isOwner = group?.ownerId === session?.user?.id
    const mayRemoveMembers = canRemoveGroupMember(session?.user?.userType)

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this group? This cannot be undone.')) return
        try {
            await deleteGroup.mutateAsync(id)
            toast({ title: 'Group deleted' })
            router.push('/groups')
        } catch {
            toast({ title: 'Failed to delete group', variant: 'destructive' })
        }
    }

    const handleRegenerateInvite = async () => {
        try {
            const res = await fetch(`/api/groups/${id}/invite`, { method: 'POST' })
            if (!res.ok) throw new Error()
            await refetchInvite()
            toast({ title: 'Invite link regenerated' })
        } catch {
            toast({ title: 'Failed to regenerate invite', variant: 'destructive' })
        }
    }

    const handleRemoveMember = async (userId: string) => {
        try {
            const res = await fetch(`/api/groups/${id}/members?userId=${userId}`, {
                method: 'DELETE',
            })
            if (!res.ok) throw new Error()
            toast({ title: 'Member removed' })
        } catch {
            toast({ title: 'Failed to remove member', variant: 'destructive' })
        }
    }

    if (isLoading) {
        return (
            <MobileLayout>
                <AppHeader showBack backHref="/groups" />
                <div className="px-5 pt-4">
                    <MemberListSkeleton />
                </div>
            </MobileLayout>
        )
    }

    if (!group) {
        return (
            <MobileLayout>
                <AppHeader showBack backHref="/groups" />
                <div className="flex h-64 flex-col items-center justify-center gap-3">
                    <p className="text-body-md text-muted-foreground">Group not found</p>
                    <Button asChild variant="outline">
                        <Link href="/groups">Back to Groups</Link>
                    </Button>
                </div>
            </MobileLayout>
        )
    }

    return (
        <MobileLayout>
            <AppHeader
                title={group.name}
                showBack
                backHref="/groups"
                actions={
                    isOwner ? (
                        <Button variant="ghost" size="icon" className="rounded-xl">
                            <IconSettings className="h-5 w-5" />
                        </Button>
                    ) : undefined
                }
            />

            <div className="space-y-6 px-5 pb-8 pt-4">
                {/* Group header */}
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                >
                    <div className="flex items-center gap-3">
                        <div
                            className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl text-white"
                            style={{ backgroundColor: group.color }}
                        >
                            👥
                        </div>
                        <div>
                            <h1 className="text-headline-sm font-bold">{group.name}</h1>
                            {group.description && (
                                <p className="text-body-md text-muted-foreground">
                                    {group.description}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Badge variant="outline">
                            {group.privacy === 'PRIVATE' ? '🔒 Private' : '🔗 Invite Only'}
                        </Badge>
                        <Badge variant="success">
                            {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                        </Badge>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                        <Button asChild size="sm" className="flex-1 gap-2">
                            <Link href={`/map?groupId=${group.id}`}>
                                <IconMap className="h-4 w-4" />
                                View on Map
                            </Link>
                        </Button>
                    </div>
                </motion.div>

                {/* Invite Share */}
                {invitation ? (
                    <section>
                        <h2 className="mb-3 text-title-lg font-semibold">Share Access</h2>
                        <InviteShare
                            inviteCode={invitation.code}
                            groupId={group.id}
                            onRegenerate={isOwner ? handleRegenerateInvite : undefined}
                        />
                    </section>
                ) : (
                    isOwner && (
                        <section>
                            <h2 className="mb-3 text-title-lg font-semibold">Share Access</h2>
                            <div className="flex flex-col items-start gap-3 rounded-xl bg-surface-container-low p-5">
                                <p className="text-body-md text-muted-foreground">
                                    The invite link for this group has expired. Generate a new one
                                    to share with others.
                                </p>
                                <Button onClick={handleRegenerateInvite} className="w-full gap-2">
                                    Generate new invite link
                                </Button>
                            </div>
                        </section>
                    )
                )}

                {/* Members */}
                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-title-lg font-semibold">
                            Members ({group.members.length})
                        </h2>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-outline-variant/30 bg-card">
                        {group.members.map((member, i) => (
                            <motion.div
                                key={member.userId}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className={cn(
                                    'flex items-center gap-3 px-4 py-3.5',
                                    i < group.members.length - 1 &&
                                        'border-b border-outline-variant/20'
                                )}
                            >
                                <UserAvatar
                                    name={member.user.name}
                                    image={member.user.image}
                                    size="md"
                                    isOnline={true}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <p className="truncate text-body-md font-semibold">
                                            {member.user.name}
                                        </p>
                                        {member.role === 'OWNER' && (
                                            <IconCrown className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                        )}
                                        {member.role === 'MODERATOR' && (
                                            <IconShield className="h-3.5 w-3.5 shrink-0 text-primary" />
                                        )}
                                    </div>
                                    <p className="truncate text-label-md text-muted-foreground">
                                        {member.user.email}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-label-md text-muted-foreground">
                                        Active
                                    </span>
                                    {isOwner &&
                                        mayRemoveMembers &&
                                        member.userId !== session?.user?.id && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                                                onClick={() => handleRemoveMember(member.userId)}
                                            >
                                                <IconUserMinus className="h-4 w-4" />
                                            </Button>
                                        )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* Danger zone */}
                {isOwner && (
                    <section className="space-y-3 rounded-lg border border-destructive/20 p-4">
                        <h3 className="text-label-lg font-semibold uppercase text-destructive">
                            Danger Zone
                        </h3>
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                            onClick={handleDelete}
                            disabled={deleteGroup.isPending}
                        >
                            <IconTrash className="h-4 w-4" />
                            Delete Group
                        </Button>
                    </section>
                )}
            </div>
        </MobileLayout>
    )
}
