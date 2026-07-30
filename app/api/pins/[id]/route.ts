import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const pin = await prisma.locationPin.findUnique({ where: { id } })
        if (!pin || pin.userId !== session.user.id) {
            return NextResponse.json(
                { success: false, error: 'Not found or unauthorized' },
                { status: 404 }
            )
        }

        await prisma.locationPin.delete({ where: { id } })
        return NextResponse.json({ success: true, message: 'Pin deleted' })
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
