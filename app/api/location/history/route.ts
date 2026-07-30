import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200)
        const userId = searchParams.get('userId') || session.user.id

        // If requesting another user's history, verify they share a group
        if (userId !== session.user.id) {
            const sharedGroup = await prisma.groupMember.findFirst({
                where: {
                    userId: session.user.id,
                    group: { members: { some: { userId } } },
                },
            })
            if (!sharedGroup) {
                return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
            }
        }

        const history = await prisma.locationHistory.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: limit,
        })

        return NextResponse.json({ success: true, data: history })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
