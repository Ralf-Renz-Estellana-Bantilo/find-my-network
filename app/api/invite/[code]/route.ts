import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
    try {
        const { code } = await params

        const invitation = await prisma.invitation.findUnique({
            where: { code },
            include: {
                group: {
                    include: {
                        owner: { select: { id: true, name: true, image: true } },
                        _count: { select: { members: true } },
                    },
                },
            },
        })

        if (!invitation) {
            return NextResponse.json(
                { success: false, error: 'Invitation not found' },
                { status: 404 }
            )
        }

        if (invitation.expiresAt && invitation.expiresAt < new Date()) {
            return NextResponse.json(
                { success: false, error: 'Invitation expired' },
                { status: 410 }
            )
        }

        if (invitation.maxUses && invitation.usedCount >= invitation.maxUses) {
            return NextResponse.json(
                { success: false, error: 'Invitation limit reached' },
                { status: 410 }
            )
        }

        return NextResponse.json({ success: true, data: invitation })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ code: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { code } = await params

        const invitation = await prisma.invitation.findUnique({
            where: { code },
            include: { group: true },
        })

        if (!invitation) {
            return NextResponse.json(
                { success: false, error: 'Invitation not found' },
                { status: 404 }
            )
        }

        if (invitation.expiresAt && invitation.expiresAt < new Date()) {
            return NextResponse.json(
                { success: false, error: 'Invitation expired' },
                { status: 410 }
            )
        }

        if (invitation.maxUses && invitation.usedCount >= invitation.maxUses) {
            return NextResponse.json(
                { success: false, error: 'Invitation limit reached' },
                { status: 410 }
            )
        }

        // Check if already a member
        const existing = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: invitation.groupId, userId: session.user.id } },
        })
        if (existing) {
            return NextResponse.json({
                success: true,
                data: { groupId: invitation.groupId, alreadyMember: true },
            })
        }

        // Join the group
        await prisma.$transaction([
            prisma.groupMember.create({
                data: { groupId: invitation.groupId, userId: session.user.id, role: 'MEMBER' },
            }),
            prisma.invitation.update({
                where: { code },
                data: { usedCount: { increment: 1 } },
            }),
        ])

        // Notify group members
        const memberIds = await prisma.groupMember.findMany({
            where: { groupId: invitation.groupId, NOT: { userId: session.user.id } },
            select: { userId: true },
        })

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { name: true },
        })

        await prisma.notification.createMany({
            data: memberIds.map(({ userId }) => ({
                userId,
                type: 'MEMBER_JOINED' as const,
                title: `${user?.name || 'Someone'} joined ${invitation.group.name}`,
                body: `${user?.name || 'A new member'} has joined your group via invite link`,
                data: { groupId: invitation.groupId, userId: session.user.id },
            })),
        })

        return NextResponse.json(
            {
                success: true,
                data: { groupId: invitation.groupId, alreadyMember: false },
            },
            { status: 201 }
        )
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
