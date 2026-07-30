'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSettingsStore } from '@/store/settings.store'
import { useLocationStore } from '@/store/location.store'
import type { UserSettingsData } from '@/types'

export function useUserSettings() {
    const { setSettings } = useSettingsStore()
    const { setIsSharing } = useLocationStore()

    const query = useQuery<UserSettingsData | null>({
        queryKey: ['user-settings'],
        queryFn: async () => {
            const res = await fetch('/api/user/settings')
            const json = await res.json()
            return json.success ? (json.data as UserSettingsData) : null
        },
        staleTime: 60_000,
    })

    useEffect(() => {
        if (!query.data) return
        setSettings(query.data)
        setIsSharing(Boolean(query.data.locationSharing))
    }, [query.data, setSettings, setIsSharing])

    return query
}
