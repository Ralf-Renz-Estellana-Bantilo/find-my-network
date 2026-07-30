import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserSettingsData } from '@/types'

interface SettingsStore {
    settings: UserSettingsData | null
    theme: 'light' | 'dark' | 'system'
    setSettings: (settings: UserSettingsData) => void
    setTheme: (theme: 'light' | 'dark' | 'system') => void
    updateSettings: (updates: Partial<UserSettingsData>) => void
}

export const useSettingsStore = create<SettingsStore>()(
    persist(
        (set) => ({
            settings: null,
            theme: 'system',
            setSettings: (settings) =>
                set({ settings, theme: settings.theme as 'light' | 'dark' | 'system' }),
            setTheme: (theme) => set({ theme }),
            updateSettings: (updates) =>
                set((state) => ({
                    settings: state.settings ? { ...state.settings, ...updates } : null,
                })),
        }),
        { name: 'settings-store' }
    )
)
