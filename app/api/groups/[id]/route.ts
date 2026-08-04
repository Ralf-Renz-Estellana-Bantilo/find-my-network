import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'

const updateGroupSchema = z.object({
    name: z.string().min(2).max(50).optional(),
    description: z.string().max(200).optional(),
    privacy: z.enum(['PRIVATE', 'INVITE_ONLY']).optional(),
})

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify membership
        const membership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        if (!membership) {
            return NextResponse.json({ success: false, error: 'Not a member' }, { status: 403 })
        }

        const group = await prisma.group.findUnique({
            where: { id },
            include: {
                owner: { select: { id: true, name: true, email: true, image: true } },
                members: {
                    include: {
                        user: { select: { id: true, name: true, email: true, image: true } },
                    },
                    orderBy: { joinedAt: 'asc' },
                },
                pins: {
                    include: {
                        user: { select: { id: true, name: true, image: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                },
                invitations: {
                    where: {
                        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
                _count: { select: { members: true, pins: true } },
            },
        })

        if (!group) {
            return NextResponse.json({ success: false, error: 'Group not found' }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: group })
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('GET /api/groups/[id] error:', error)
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

        // Only owner/moderator can update
        const membership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        if (!membership || !['OWNER', 'MODERATOR'].includes(membership.role)) {
            return NextResponse.json(
                { success: false, error: 'Insufficient permissions' },
                { status: 403 }
            )
        }

        const body = await request.json()
        const parsed = updateGroupSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        const group = await prisma.group.update({
            where: { id },
            data: parsed.data,
            include: {
                owner: { select: { id: true, name: true, email: true, image: true } },
                members: {
                    include: {
                        user: { select: { id: true, name: true, email: true, image: true } },
                    },
                },
                _count: { select: { members: true, pins: true } },
            },
        })

        return NextResponse.json({ success: true, data: group })
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('PATCH /api/groups/[id] error:', error)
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

        // Only owner can delete
        const group = await prisma.group.findUnique({ where: { id } })
        if (!group || group.ownerId !== session.user.id) {
            return NextResponse.json(
                { success: false, error: 'Insufficient permissions' },
                { status: 403 }
            )
        }

        await prisma.group.delete({ where: { id } })
        return NextResponse.json({ success: true, message: 'Group deleted' })
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('DELETE /api/groups/[id] error:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
