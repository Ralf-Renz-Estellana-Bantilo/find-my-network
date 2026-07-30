import { create } from 'zustand'
import type { LiveLocation } from '@/types'

interface LocationStore {
    myLocation: GeolocationCoordinates | null
    memberLocations: Map<string, LiveLocation>
    isSharing: boolean
    watchId: number | null
    setMyLocation: (location: GeolocationCoordinates) => void
    updateMemberLocation: (location: LiveLocation) => void
    removeMemberLocation: (userId: string) => void
    setIsSharing: (sharing: boolean) => void
    setWatchId: (id: number | null) => void
}

export const useLocationStore = create<LocationStore>((set) => ({
    myLocation: null,
    memberLocations: new Map(),
    isSharing: false,
    watchId: null,
    setMyLocation: (location) => set({ myLocation: location }),
    updateMemberLocation: (location) =>
        set((state) => {
            const newMap = new Map(state.memberLocations)
            newMap.set(location.userId, location)
            return { memberLocations: newMap }
        }),
    removeMemberLocation: (userId) =>
        set((state) => {
            const newMap = new Map(state.memberLocations)
            newMap.delete(userId)
            return { memberLocations: newMap }
        }),
    setIsSharing: (sharing) => set({ isSharing: sharing }),
    setWatchId: (id) => set({ watchId: id }),
}))
