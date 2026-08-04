import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'
import { canRemoveGroupMember } from '@/lib/permissions'

const updateMemberSchema = z.object({
    userId: z.string(),
    role: z.enum(['MEMBER', 'MODERATOR']),
})

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const membership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        if (!membership) {
            return NextResponse.json({ success: false, error: 'Not a member' }, { status: 403 })
        }

        const members = await prisma.groupMember.findMany({
            where: { groupId: id },
            include: {
                user: { select: { id: true, name: true, email: true, image: true } },
            },
            orderBy: { joinedAt: 'asc' },
        })

        return NextResponse.json({ success: true, data: members })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()
        const parsed = updateMemberSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        // Only owner can change roles
        const group = await prisma.group.findUnique({ where: { id } })
        if (!group || group.ownerId !== session.user.id) {
            return NextResponse.json(
                { success: false, error: 'Insufficient permissions' },
                { status: 403 }
            )
        }

        const member = await prisma.groupMember.update({
            where: { groupId_userId: { groupId: id, userId: parsed.data.userId } },
            data: { role: parsed.data.role },
            include: { user: { select: { id: true, name: true, email: true, image: true } } },
        })

        return NextResponse.json({ success: true, data: member })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const { searchParams } = new URL(request.url)
        const targetUserId = searchParams.get('userId') || session.user.id

        // Check permissions: owner can remove anyone, members can only remove themselves
        const group = await prisma.group.findUnique({ where: { id } })
        const isSelf = targetUserId === session.user.id
        const isOwner = group?.ownerId === session.user.id

        const callerMembership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        const isModerator = callerMembership?.role === 'MODERATOR'

        if (!isSelf && !isOwner && !isModerator) {
            return NextResponse.json(
                { success: false, error: 'Insufficient permissions' },
                { status: 403 }
            )
        }

        // Normal-typed users can only remove themselves, never other members.
        if (!isSelf && !canRemoveGroupMember(session.user.userType)) {
            return NextResponse.json(
                { success: false, error: 'Your account type cannot remove other members' },
                { status: 403 }
            )
        }

        // Cannot remove the owner
        if (targetUserId === group?.ownerId && !isSelf) {
            return NextResponse.json(
                { success: false, error: 'Cannot remove group owner' },
                { status: 400 }
            )
        }

        await prisma.groupMember.delete({
            where: { groupId_userId: { groupId: id, userId: targetUserId } },
        })

        // Notify other members
        await prisma.notification.createMany({
            data: await getGroupMemberIds(id, targetUserId).then((ids) =>
                ids.map((uid) => ({
                    userId: uid,
                    type: 'MEMBER_LEFT' as const,
                    title: 'Member left',
                    body: `A member has left ${group?.name || 'the group'}`,
                }))
            ),
        })

        return NextResponse.json({ success: true, message: 'Member removed' })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

async function getGroupMemberIds(groupId: string, excludeUserId: string): Promise<string[]> {
    const members = await prisma.groupMember.findMany({
        where: { groupId, NOT: { userId: excludeUserId } },
        select: { userId: true },
    })
    return members.map((m) => m.userId)
}
