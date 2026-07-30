'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGroupsStore } from '@/store/groups.store'
import { useEffect } from 'react'
import type { GroupWithDetails, CreateGroupForm } from '@/types'

async function fetchGroups(): Promise<GroupWithDetails[]> {
    const res = await fetch('/api/groups')
    if (!res.ok) throw new Error('Failed to fetch groups')
    const data = await res.json()
    return data.data
}

async function createGroup(form: CreateGroupForm): Promise<GroupWithDetails> {
    const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
    })
    if (!res.ok) throw new Error('Failed to create group')
    const data = await res.json()
    return data.data
}

async function deleteGroup(id: string): Promise<void> {
    const res = await fetch(`/api/groups/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete group')
}

export function useGroups() {
    const { setGroups } = useGroupsStore()

    const query = useQuery({
        queryKey: ['groups'],
        queryFn: fetchGroups,
        staleTime: 1000 * 60,
    })

    useEffect(() => {
        if (query.data) setGroups(query.data)
    }, [query.data, setGroups])

    return query
}

export function useCreateGroup() {
    const queryClient = useQueryClient()
    const { addGroup } = useGroupsStore()

    return useMutation({
        mutationFn: createGroup,
        onSuccess: (group) => {
            addGroup(group)
            queryClient.invalidateQueries({ queryKey: ['groups'] })
        },
    })
}

export function useDeleteGroup() {
    const queryClient = useQueryClient()
    const { removeGroup } = useGroupsStore()

    return useMutation({
        mutationFn: deleteGroup,
        onSuccess: (_, id) => {
            removeGroup(id)
            queryClient.invalidateQueries({ queryKey: ['groups'] })
        },
    })
}
