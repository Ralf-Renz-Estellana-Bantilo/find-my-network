import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { canSendInvitations } from '@/lib/permissions'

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

        const invitation = await prisma.invitation.findFirst({
            where: {
                groupId: id,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ success: true, data: invitation })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        if (!canSendInvitations(session.user.userType)) {
            return NextResponse.json(
                { success: false, error: 'Your account type cannot send invitations' },
                { status: 403 }
            )
        }

        const { id } = await params

        // Only owner/moderator can create invites
        const membership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        if (!membership || !['OWNER', 'MODERATOR'].includes(membership.role)) {
            return NextResponse.json(
                { success: false, error: 'Insufficient permissions' },
                { status: 403 }
            )
        }

        // Expire old invitations
        await prisma.invitation.updateMany({
            where: { groupId: id },
            data: { expiresAt: new Date() },
        })

        // Create new invitation
        const invitation = await prisma.invitation.create({
            data: {
                groupId: id,
                senderId: session.user.id,
                maxUses: 100,
                expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
            },
        })

        return NextResponse.json({ success: true, data: invitation }, { status: 201 })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
