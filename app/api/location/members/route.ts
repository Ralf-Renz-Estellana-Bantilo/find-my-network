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
        const groupId = searchParams.get('groupId')

        if (!groupId) {
            return NextResponse.json({ success: false, error: 'groupId required' }, { status: 400 })
        }

        // Verify membership
        const membership = await prisma.groupMember.findUnique({
            where: { groupId_userId: { groupId, userId: session.user.id } },
        })
        if (!membership) {
            return NextResponse.json({ success: false, error: 'Not a member' }, { status: 403 })
        }

        // Get all members with their latest location
        const members = await prisma.groupMember.findMany({
            where: { groupId },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                        locationHistory: {
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                        },
                    },
                },
            },
        })

        const memberLocations = members.map((m) => ({
            userId: m.user.id,
            userName: m.user.name,
            userImage: m.user.image,
            role: m.role,
            location: m.user.locationHistory[0] || null,
        }))

        return NextResponse.json({ success: true, data: memberLocations })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
