'use client'

import { useCallback } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useLocationStore } from '@/store/location.store'
import { useSettingsStore } from '@/store/settings.store'
import { useToast } from '@/hooks/use-toast'

async function checkGeolocationPermission(): Promise<PermissionState | null> {
    if (typeof navigator === 'undefined' || !('permissions' in navigator)) return null
    try {
        const perm = await navigator.permissions.query({
            name: 'geolocation' as PermissionName,
        })
        return perm.state
    } catch {
        return null
    }
}

export function useLocationSharing() {
    const { isSharing, setIsSharing } = useLocationStore()
    const { updateSettings } = useSettingsStore()
    const { toast } = useToast()

    const mutation = useMutation({
        mutationFn: async (value: boolean) => {
            const res = await fetch('/api/user/settings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ locationSharing: value }),
            })
            return res.json()
        },
        onSuccess: (data) => {
            if (data?.data) updateSettings(data.data)
        },
    })

    const setSharing = useCallback(
        async (value: boolean) => {
            if (value) {
                const state = await checkGeolocationPermission()
                if (state === 'denied') {
                    toast({
                        title: 'Location permission blocked',
                        description:
                            'Enable location access for this site in your browser settings.',
                        variant: 'destructive',
                    })
                    return false
                }
            }
            setIsSharing(value)
            mutation.mutate(value)
            toast({
                title: value ? 'Sharing your location' : 'Location sharing paused',
                description: value
                    ? 'Your groups can now see you on the map.'
                    : 'You are hidden from your groups.',
                variant: value ? 'success' : 'default',
            })
            return true
        },
        [setIsSharing, mutation, toast]
    )

    const toggleSharing = useCallback(() => setSharing(!isSharing), [isSharing, setSharing])

    return { isSharing, setSharing, toggleSharing, isUpdating: mutation.isPending }
}
