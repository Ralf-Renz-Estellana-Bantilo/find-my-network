import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import prisma from '@/lib/prisma'

async function acceptInvite(formData: FormData) {
    'use server'
    const code = String(formData.get('code') || '')
    const groupId = String(formData.get('groupId') || '')
    const groupName = String(formData.get('groupName') || '')

    if (!code || !groupId) {
        redirect('/')
    }

    const session = await auth()
    if (!session?.user?.id) {
        redirect(`/login?callbackUrl=/invite/${code}`)
    }

    const userId = session.user.id

    const alreadyMember = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
    })

    if (!alreadyMember) {
        await prisma.$transaction([
            prisma.groupMember.create({
                data: { groupId, userId, role: 'MEMBER' },
            }),
            prisma.invitation.update({
                where: { code },
                data: { usedCount: { increment: 1 } },
            }),
        ])

        const otherMembers = await prisma.groupMember.findMany({
            where: { groupId, NOT: { userId } },
            select: { userId: true },
        })

        if (otherMembers.length > 0) {
            const userName = session.user.name || 'Someone'
            await prisma.notification.createMany({
                data: otherMembers.map(({ userId: memberId }) => ({
                    userId: memberId,
                    type: 'MEMBER_JOINED' as const,
                    title: `${userName} joined ${groupName}`,
                    body: `${userName} has joined your group via invite link`,
                    data: { groupId, userId },
                })),
            })
        }
    }

    redirect(`/groups/${groupId}`)
}

export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
    const { code } = await params
    const session = await auth()

    if (!session) {
        redirect(`/login?callbackUrl=/invite/${code}`)
    }

    // Get invite details
    const invitation = await prisma.invitation.findUnique({
        where: { code },
        include: {
            group: {
                include: {
                    owner: { select: { name: true, image: true } },
                    _count: { select: { members: true } },
                },
            },
        },
    })

    if (!invitation) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                    <span className="text-3xl">❌</span>
                </div>
                <h1 className="text-headline-sm font-bold">Invite Not Found</h1>
                <p className="text-center text-body-md text-muted-foreground">
                    This invite link is invalid or has expired.
                </p>
                <Button asChild>
                    <Link href="/">Go Home</Link>
                </Button>
            </div>
        )
    }

    const isExpired = invitation.expiresAt && invitation.expiresAt < new Date()
    const isAtLimit = invitation.maxUses && invitation.usedCount >= invitation.maxUses

    if (isExpired || isAtLimit) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
                    <span className="text-3xl">⏰</span>
                </div>
                <h1 className="text-headline-sm font-bold">Invite Expired</h1>
                <p className="text-center text-body-md text-muted-foreground">
                    This invite link has expired or reached its usage limit.
                </p>
                <Button asChild>
                    <Link href="/">Go Home</Link>
                </Button>
            </div>
        )
    }

    // Check if already a member
    const existing = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId: invitation.groupId, userId: session.user.id } },
    })

    if (existing) {
        redirect(`/groups/${invitation.groupId}`)
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-surface-container-low to-background px-6">
            <div className="w-full max-w-sm space-y-6">
                <div className="text-center">
                    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary shadow-fab">
                        <span className="text-4xl">👥</span>
                    </div>
                    <h1 className="text-headline-sm font-bold">You`re Invited!</h1>
                    <p className="mt-1 text-body-md text-muted-foreground">
                        {invitation.group.owner.name} invited you to join
                    </p>
                </div>

                <div className="space-y-2 rounded-xl border border-outline-variant/30 bg-card p-5 text-center">
                    <h2 className="text-title-lg font-bold">{invitation.group.name}</h2>
                    {invitation.group.description && (
                        <p className="text-body-md text-muted-foreground">
                            {invitation.group.description}
                        </p>
                    )}
                    <p className="text-label-lg text-muted-foreground">
                        {invitation.group._count.members} member
                        {invitation.group._count.members !== 1 ? 's' : ''}
                    </p>
                </div>

                <form action={acceptInvite}>
                    <input type="hidden" name="code" value={code} />
                    <input type="hidden" name="groupId" value={invitation.groupId} />
                    <input type="hidden" name="groupName" value={invitation.group.name} />
                    <Button type="submit" size="xl" className="w-full">
                        Join {invitation.group.name}
                    </Button>
                </form>

                <p className="text-center text-label-md text-muted-foreground">
                    Joining as <strong>{session.user.name}</strong>
                </p>
            </div>
        </div>
    )
}
