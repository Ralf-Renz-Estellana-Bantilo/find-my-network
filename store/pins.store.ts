import { create } from 'zustand'
import type { LocationPinWithUser } from '@/types'

interface PinsStore {
    pins: LocationPinWithUser[]
    selectedPinId: string | null
    isLoading: boolean
    setPins: (pins: LocationPinWithUser[]) => void
    addPin: (pin: LocationPinWithUser) => void
    removePin: (id: string) => void
    setSelectedPin: (id: string | null) => void
    setLoading: (loading: boolean) => void
}

export const usePinsStore = create<PinsStore>((set) => ({
    pins: [],
    selectedPinId: null,
    isLoading: false,
    setPins: (pins) => set({ pins }),
    addPin: (pin) => set((state) => ({ pins: [pin, ...state.pins] })),
    removePin: (id) => set((state) => ({ pins: state.pins.filter((p) => p.id !== id) })),
    setSelectedPin: (id) => set({ selectedPinId: id }),
    setLoading: (loading) => set({ isLoading: loading }),
}))
