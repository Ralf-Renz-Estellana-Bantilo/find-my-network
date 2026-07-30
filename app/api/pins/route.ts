import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'

const createPinSchema = z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    category: z
        .enum([
            'HOME',
            'OFFICE',
            'MEETING_POINT',
            'RESTAURANT',
            'HOTEL',
            'EMERGENCY',
            'PARKING',
            'CUSTOM',
        ])
        .default('CUSTOM'),
    color: z.string().default('#0058bd'),
    icon: z.string().default('map-pin'),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.string().optional(),
    groupId: z.string().optional(),
    isPublic: z.boolean().default(false),
})

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const groupId = searchParams.get('groupId')

        let pins
        if (groupId) {
            // Verify membership
            const membership = await prisma.groupMember.findUnique({
                where: { groupId_userId: { groupId, userId: session.user.id } },
            })
            if (!membership) {
                return NextResponse.json({ success: false, error: 'Not a member' }, { status: 403 })
            }

            pins = await prisma.locationPin.findMany({
                where: { groupId },
                include: { user: { select: { id: true, name: true, image: true } } },
                orderBy: { createdAt: 'desc' },
            })
        } else {
            pins = await prisma.locationPin.findMany({
                where: { userId: session.user.id },
                include: { user: { select: { id: true, name: true, image: true } } },
                orderBy: { createdAt: 'desc' },
            })
        }

        return NextResponse.json({ success: true, data: pins })
    } catch (error) {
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

        const body = await request.json()
        const parsed = createPinSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        const { groupId, ...pinData } = parsed.data

        // If groupId provided, verify membership
        if (groupId) {
            const membership = await prisma.groupMember.findUnique({
                where: { groupId_userId: { groupId, userId: session.user.id } },
            })
            if (!membership) {
                return NextResponse.json(
                    { success: false, error: 'Not a member of this group' },
                    { status: 403 }
                )
            }
        }

        const pin = await prisma.locationPin.create({
            data: { ...pinData, userId: session.user.id, groupId },
            include: { user: { select: { id: true, name: true, image: true } } },
        })

        return NextResponse.json({ success: true, data: pin }, { status: 201 })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
