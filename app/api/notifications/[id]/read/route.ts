import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const notification = await prisma.notification.findUnique({ where: { id } })
        if (!notification || notification.userId !== session.user.id) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 })
        }

        await prisma.notification.update({ where: { id }, data: { read: true } })
        return NextResponse.json({ success: true })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
