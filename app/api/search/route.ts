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
        const q = searchParams.get('q')?.trim()

        if (!q || q.length < 2) {
            return NextResponse.json({ success: true, data: { groups: [], members: [], pins: [] } })
        }

        // Search in user's groups
        const groups = await prisma.group.findMany({
            where: {
                members: { some: { userId: session.user.id } },
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { description: { contains: q, mode: 'insensitive' } },
                ],
            },
            include: { _count: { select: { members: true } } },
            take: 5,
        })

        // Search members in same groups
        const userGroupIds = await prisma.groupMember.findMany({
            where: { userId: session.user.id },
            select: { groupId: true },
        })
        const groupIds = userGroupIds.map((g) => g.groupId)

        const members = await prisma.user.findMany({
            where: {
                groupMemberships: { some: { groupId: { in: groupIds } } },
                NOT: { id: session.user.id },
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { email: { contains: q, mode: 'insensitive' } },
                ],
            },
            select: { id: true, name: true, image: true, email: true },
            take: 5,
        })

        // Search pins
        const pins = await prisma.locationPin.findMany({
            where: {
                userId: session.user.id,
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { description: { contains: q, mode: 'insensitive' } },
                    { address: { contains: q, mode: 'insensitive' } },
                ],
            },
            take: 5,
        })

        return NextResponse.json({ success: true, data: { groups, members, pins } })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
