import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthUser {
    id: string
    name: string | null
    email: string | null
    image: string | null
}

interface AuthStore {
    user: AuthUser | null
    isAuthenticated: boolean
    setUser: (user: AuthUser | null) => void
    clearUser: () => void
}

export const useAuthStore = create<AuthStore>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,
            setUser: (user) => set({ user, isAuthenticated: !!user }),
            clearUser: () => set({ user: null, isAuthenticated: false }),
        }),
        { name: 'auth-store' }
    )
)
