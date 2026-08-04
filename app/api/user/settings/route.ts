import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'

const updateSettingsSchema = z.object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    locationSharing: z.boolean().optional(),
    notificationsEnabled: z.boolean().optional(),
    arrivalNotifications: z.boolean().optional(),
    departureNotifications: z.boolean().optional(),
    batteryOptimization: z.boolean().optional(),
    updateIntervalSeconds: z.number().min(3).max(60).optional(),
})

// eslint-disable-next-line no-unused-vars
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const settings = await prisma.userSettings.findUnique({
            where: { userId: session.user.id },
        })

        return NextResponse.json({ success: true, data: settings })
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

        const body = await request.json()
        const parsed = updateSettingsSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten() },
                { status: 400 }
            )
        }

        const settings = await prisma.userSettings.upsert({
            where: { userId: session.user.id },
            create: { userId: session.user.id, ...parsed.data },
            update: parsed.data,
        })

        return NextResponse.json({ success: true, data: settings })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
