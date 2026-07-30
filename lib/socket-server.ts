import { Server as IOServer } from 'socket.io'
import { Server as HTTPServer } from 'http'
import prisma from '@/lib/prisma'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types'

let io: IOServer<ClientToServerEvents, ServerToClientEvents> | null = null

export function initSocketServer(httpServer: HTTPServer) {
    if (io) return io

    io = new IOServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
        cors: {
            origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:2026',
            methods: ['GET', 'POST'],
            credentials: true,
        },
        transports: ['websocket', 'polling'],
    })

    io.on('connection', (socket) => {
        console.log(`Socket connected: ${socket.id}`)
        const userId = socket.handshake.auth.userId as string

        if (!userId) {
            socket.disconnect()
            return
        }

        // Join user's personal room
        socket.join(`user:${userId}`)

        // Broadcast online status to all groups
        broadcastUserStatus(userId, true)

        // Handle group join
        socket.on('group:join', (groupId) => {
            socket.join(`group:${groupId}`)
        })

        // Handle group leave
        socket.on('group:leave', (groupId) => {
            socket.leave(`group:${groupId}`)
        })

        // Handle location update
        socket.on('location:send', async (data) => {
            const { groupIds, ...locationData } = data

            try {
                // Save to DB
                const location = await prisma.locationHistory.create({
                    data: {
                        userId,
                        ...locationData,
                    },
                })

                // Get user info
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: { id: true, name: true, image: true },
                })

                if (!user) return

                const liveLocation = {
                    userId,
                    userName: user.name || 'Unknown',
                    userImage: user.image,
                    ...locationData,
                    lastUpdated: location.createdAt,
                    isOnline: true,
                }

                // Broadcast to all groups
                for (const groupId of groupIds) {
                    io?.to(`group:${groupId}`).emit('location:update', liveLocation)
                }
            } catch (error) {
                console.error('Error saving location:', error)
            }
        })

        // Handle SOS
        socket.on('sos:send', async (data) => {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { id: true, name: true, image: true },
            })
            if (!user) return

            // Get all groups this user is in
            const memberships = await prisma.groupMember.findMany({
                where: { userId },
                select: { groupId: true },
            })

            for (const { groupId } of memberships) {
                io?.to(`group:${groupId}`).emit('sos:alert', {
                    userId,
                    location: {
                        userId,
                        userName: user.name || 'Unknown',
                        userImage: user.image,
                        ...data,
                        lastUpdated: new Date(),
                        isOnline: true,
                    },
                })
            }
        })

        // Handle disconnect
        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${socket.id}`)
            broadcastUserStatus(userId, false)
        })
    })

    return io
}

async function broadcastUserStatus(userId: string, isOnline: boolean) {
    if (!io) return

    const memberships = await prisma.groupMember.findMany({
        where: { userId },
        select: { groupId: true },
    })

    for (const { groupId } of memberships) {
        if (isOnline) {
            io.to(`group:${groupId}`).emit('member:online', { userId, groupId })
        } else {
            io.to(`group:${groupId}`).emit('member:offline', { userId, groupId })
        }
    }
}

export function getSocketServer() {
    return io
}
