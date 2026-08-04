import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'
import { canAccessConfiguration, normalizeUserType } from '@/lib/permissions'

const patchSchema = z.object({
    userId: z.string(),
    userTypeCode: z.enum(['normal', 'admin', 'super']),
})

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        if (!canAccessConfiguration(session.user.userType)) {
            return NextResponse.json(
                { success: false, error: 'Only super users can access user management' },
                { status: 403 }
            )
        }

        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                image: true,
                userTypeCode: true,
                createdAt: true,
                _count: { select: { groupMemberships: true, ownedGroups: true } },
            },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ success: true, data: users })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        if (!canAccessConfiguration(session.user.userType)) {
            return NextResponse.json(
                { success: false, error: 'Only super users can change user types' },
                { status: 403 }
            )
        }

        const body = await request.json()
        const parsed = patchSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        // Prevent a super user from demoting themselves — avoids being locked out.
        if (
            parsed.data.userId === session.user.id &&
            normalizeUserType(parsed.data.userTypeCode) !== 'super'
        ) {
            return NextResponse.json(
                { success: false, error: 'You cannot change your own type away from super' },
                { status: 400 }
            )
        }

        const updated = await prisma.user.update({
            where: { id: parsed.data.userId },
            data: { userTypeCode: parsed.data.userTypeCode },
            select: {
                id: true,
                name: true,
                email: true,
                image: true,
                userTypeCode: true,
                createdAt: true,
                _count: { select: { groupMemberships: true, ownedGroups: true } },
            },
        })

        return NextResponse.json({ success: true, data: updated })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
