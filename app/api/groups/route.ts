import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'
import { canCreateGroup } from '@/lib/permissions'

const createGroupSchema = z.object({
    name: z.string().min(2).max(50),
    description: z.string().max(200).optional(),
    privacy: z.enum(['PRIVATE', 'INVITE_ONLY']).default('INVITE_ONLY'),
})

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const groups = await prisma.group.findMany({
            where: {
                members: { some: { userId: session.user.id } },
            },
            include: {
                owner: { select: { id: true, name: true, email: true, image: true } },
                members: {
                    include: {
                        user: { select: { id: true, name: true, email: true, image: true } },
                    },
                    orderBy: { joinedAt: 'asc' },
                },
                _count: { select: { members: true, pins: true } },
            },
            orderBy: { updatedAt: 'desc' },
        })

        return NextResponse.json({ success: true, data: groups })
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('GET /api/groups error:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        if (!canCreateGroup(session.user.userType)) {
            return NextResponse.json(
                { success: false, error: 'Your account type cannot create groups' },
                { status: 403 }
            )
        }

        const body = await request.json()
        const parsed = createGroupSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        const { name, description, privacy } = parsed.data
        const userId = session.user.id

        // Create group with owner as first member
        const group = await prisma.group.create({
            data: {
                name,
                description,
                privacy,
                ownerId: userId,
                members: {
                    create: [{ userId, role: 'OWNER' }],
                },
            },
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

        // Auto-create an invitation link
        await prisma.invitation.create({
            data: {
                groupId: group.id,
                senderId: userId,
                maxUses: 100,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
        })

        return NextResponse.json({ success: true, data: group }, { status: 201 })
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('POST /api/groups error:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
