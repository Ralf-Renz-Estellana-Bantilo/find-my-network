'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNotificationsStore } from '@/store/notifications.store'
import { useEffect } from 'react'

async function fetchNotifications() {
    const res = await fetch('/api/notifications')
    if (!res.ok) throw new Error('Failed to fetch notifications')
    const data = await res.json()
    return data.data
}

async function markNotificationRead(id: string) {
    const res = await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
    if (!res.ok) throw new Error('Failed to mark notification as read')
    return res.json()
}

export function useNotifications() {
    const { setNotifications } = useNotificationsStore()

    const query = useQuery({
        queryKey: ['notifications'],
        queryFn: fetchNotifications,
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    })

    useEffect(() => {
        if (query.data) setNotifications(query.data)
    }, [query.data, setNotifications])

    return query
}

export function useMarkNotificationRead() {
    const queryClient = useQueryClient()
    const { markAsRead } = useNotificationsStore()

    return useMutation({
        mutationFn: markNotificationRead,
        onSuccess: (_, id) => {
            markAsRead(id)
            queryClient.invalidateQueries({ queryKey: ['notifications'] })
        },
    })
}
