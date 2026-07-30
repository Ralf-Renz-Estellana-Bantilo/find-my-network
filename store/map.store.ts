import { create } from 'zustand'
import type { MapCenter } from '@/types'

type MapType = 'roadmap' | 'satellite' | 'hybrid' | 'terrain'

interface MapStore {
    center: MapCenter
    zoom: number
    mapType: MapType
    showTraffic: boolean
    selectedMemberId: string | null
    isFollowingMe: boolean
    setCenter: (center: MapCenter) => void
    setZoom: (zoom: number) => void
    setMapType: (type: MapType) => void
    toggleTraffic: () => void
    setSelectedMember: (id: string | null) => void
    setFollowingMe: (following: boolean) => void
}

export const useMapStore = create<MapStore>((set) => ({
    center: { lat: 40.7128, lng: -74.006 },
    zoom: 14,
    mapType: 'roadmap',
    showTraffic: false,
    selectedMemberId: null,
    isFollowingMe: true,
    setCenter: (center) => set({ center }),
    setZoom: (zoom) => set({ zoom }),
    setMapType: (mapType) => set({ mapType }),
    toggleTraffic: () => set((state) => ({ showTraffic: !state.showTraffic })),
    setSelectedMember: (id) => set({ selectedMemberId: id }),
    setFollowingMe: (following) => set({ isFollowingMe: following }),
}))
