import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Check if already a member
        const existing = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId: id, userId: session.user.id } },
        })
        if (existing) {
            return NextResponse.json({ success: false, error: 'Already a member' }, { status: 400 })
        }

        const member = await prisma.groupMember.create({
            data: { groupId: id, userId: session.user.id, role: 'MEMBER' },
            include: {
                user: { select: { id: true, name: true, email: true, image: true } },
            },
        })

        return NextResponse.json({ success: true, data: member }, { status: 201 })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
