'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSession } from 'next-auth/react'
import { useLocationStore } from '@/store/location.store'
import { useNotificationsStore } from '@/store/notifications.store'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types'

let socketInstance: Socket<ServerToClientEvents, ClientToServerEvents> | null = null

export function useSocket() {
    const { data: session } = useSession()
    const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)
    const { updateMemberLocation, removeMemberLocation } = useLocationStore()
    const { addNotification } = useNotificationsStore()

    useEffect(() => {
        if (!session?.user?.id) return

        // Reuse existing connection
        if (!socketInstance) {
            socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:8888', {
                auth: { userId: session.user.id },
                transports: ['websocket', 'polling'],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
            })
        }

        socketRef.current = socketInstance

        const socket = socketRef.current

        socket.on('location:update', (data) => {
            if (data.userId !== session.user?.id) {
                updateMemberLocation(data)
            }
        })

        socket.on('member:offline', ({ userId }) => {
            removeMemberLocation(userId)
        })

        socket.on('notification:new', (notification) => {
            addNotification(notification as Parameters<typeof addNotification>[0])
        })

        return () => {
            socket.off('location:update')
            socket.off('member:offline')
            socket.off('notification:new')
        }
    }, [session?.user?.id, updateMemberLocation, removeMemberLocation, addNotification])

    const joinGroup = useCallback((groupId: string) => {
        socketRef.current?.emit('group:join', groupId)
    }, [])

    const leaveGroup = useCallback((groupId: string) => {
        socketRef.current?.emit('group:leave', groupId)
    }, [])

    const sendLocation = useCallback(
        (data: Parameters<ClientToServerEvents['location:send']>[0]) => {
            socketRef.current?.emit('location:send', data)
        },
        []
    )

    const sendSOS = useCallback((data: { latitude: number; longitude: number }) => {
        socketRef.current?.emit('sos:send', data)
    }, [])

    return { socket: socketRef.current, joinGroup, leaveGroup, sendLocation, sendSOS }
}
