import { create } from 'zustand'
import type { NotificationWithData } from '@/types'

interface NotificationsStore {
    notifications: NotificationWithData[]
    unreadCount: number
    setNotifications: (notifications: NotificationWithData[]) => void
    addNotification: (notification: NotificationWithData) => void
    markAsRead: (id: string) => void
    markAllAsRead: () => void
    clearNotifications: () => void
}

export const useNotificationsStore = create<NotificationsStore>((set) => ({
    notifications: [],
    unreadCount: 0,
    setNotifications: (notifications) =>
        set({ notifications, unreadCount: notifications.filter((n) => !n.read).length }),
    addNotification: (notification) =>
        set((state) => ({
            notifications: [notification, ...state.notifications],
            unreadCount: state.unreadCount + (notification.read ? 0 : 1),
        })),
    markAsRead: (id) =>
        set((state) => ({
            notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
            unreadCount: Math.max(0, state.unreadCount - 1),
        })),
    markAllAsRead: () =>
        set((state) => ({
            notifications: state.notifications.map((n) => ({ ...n, read: true })),
            unreadCount: 0,
        })),
    clearNotifications: () => set({ notifications: [], unreadCount: 0 }),
}))
