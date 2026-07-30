import { create } from 'zustand'
import type { GroupWithDetails } from '@/types'

interface GroupsStore {
    groups: GroupWithDetails[]
    activeGroupId: string | null
    setGroups: (groups: GroupWithDetails[]) => void
    addGroup: (group: GroupWithDetails) => void
    updateGroup: (id: string, updates: Partial<GroupWithDetails>) => void
    removeGroup: (id: string) => void
    setActiveGroup: (id: string | null) => void
}

export const useGroupsStore = create<GroupsStore>((set) => ({
    groups: [],
    activeGroupId: null,
    setGroups: (groups) => set({ groups }),
    addGroup: (group) => set((state) => ({ groups: [...state.groups, group] })),
    updateGroup: (id, updates) =>
        set((state) => ({
            groups: state.groups.map((g) => (g.id === id ? { ...g, ...updates } : g)),
        })),
    removeGroup: (id) => set((state) => ({ groups: state.groups.filter((g) => g.id !== id) })),
    setActiveGroup: (id) => set({ activeGroupId: id }),
}))
