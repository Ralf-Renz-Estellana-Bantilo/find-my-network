'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useLocationStore } from '@/store/location.store'
import { useSocket } from '@/hooks/use-socket'
import { useGroupsStore } from '@/store/groups.store'

interface GeolocationState {
    latitude: number | null
    longitude: number | null
    accuracy: number | null
    heading: number | null
    speed: number | null
    altitude: number | null
    error: string | null
    isLoading: boolean
}

interface UseGeolocationOptions {
    enableHighAccuracy?: boolean
    maximumAge?: number
    timeout?: number
    updateInterval?: number
}

export function useGeolocation(options: UseGeolocationOptions = {}) {
    const {
        enableHighAccuracy = true,
        maximumAge = 10000,
        timeout = 10000,
        updateInterval = 5000,
    } = options

    const [state, setState] = useState<GeolocationState>({
        latitude: null,
        longitude: null,
        accuracy: null,
        heading: null,
        speed: null,
        altitude: null,
        error: null,
        isLoading: false,
    })

    const { setMyLocation, setWatchId, isSharing } = useLocationStore()
    const { sendLocation } = useSocket()
    const { groups } = useGroupsStore()
    const lastSentRef = useRef<number>(0)
    const watchIdRef = useRef<number | null>(null)
    const isSharingRef = useRef(isSharing)
    const groupsRef = useRef(groups)
    useEffect(() => {
        isSharingRef.current = isSharing
    }, [isSharing])
    useEffect(() => {
        groupsRef.current = groups
    }, [groups])

    const getBattery = useCallback(async (): Promise<number | undefined> => {
        try {
            const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }
            if ('getBattery' in nav && nav.getBattery) {
                const battery = await nav.getBattery()
                return battery.level
            }
        } catch {}
        return undefined
    }, [])

    const onSuccess = useCallback(
        async (position: GeolocationPosition) => {
            const { latitude, longitude, accuracy, heading, speed, altitude } = position.coords
            setState({
                latitude,
                longitude,
                accuracy,
                heading,
                speed,
                altitude,
                error: null,
                isLoading: false,
            })
            setMyLocation(position.coords)

            if (!isSharingRef.current) return

            const now = Date.now()
            if (now - lastSentRef.current < updateInterval) return
            lastSentRef.current = now

            const battery = await getBattery()
            const groupIds = groupsRef.current.map((g) => g.id)

            if (groupIds.length > 0) {
                sendLocation({
                    latitude,
                    longitude,
                    accuracy: accuracy ?? undefined,
                    altitude: altitude ?? undefined,
                    speed: speed ?? undefined,
                    heading: heading ?? undefined,
                    battery,
                    groupIds,
                })
            }
        },
        [sendLocation, getBattery, setMyLocation, updateInterval]
    )

    const onError = useCallback((error: GeolocationPositionError) => {
        setState((prev) => ({
            ...prev,
            error: error.message,
            isLoading: false,
        }))
    }, [])

    const startWatching = useCallback(() => {
        if (!('geolocation' in navigator)) {
            setState((prev) => ({ ...prev, error: 'Geolocation not supported' }))
            return
        }

        setState((prev) => ({ ...prev, isLoading: true }))

        const id = navigator.geolocation.watchPosition(onSuccess, onError, {
            enableHighAccuracy,
            maximumAge,
            timeout,
        })

        watchIdRef.current = id
        setWatchId(id)
    }, [onSuccess, onError, enableHighAccuracy, maximumAge, timeout, setWatchId])

    const stopWatching = useCallback(() => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current)
            watchIdRef.current = null
            setWatchId(null)
        }
    }, [setWatchId])

    const getCurrentPosition = useCallback(() => {
        if (!('geolocation' in navigator)) return
        setState((prev) => ({ ...prev, isLoading: true }))
        navigator.geolocation.getCurrentPosition(onSuccess, onError, {
            enableHighAccuracy,
            maximumAge: 0,
            timeout,
        })
    }, [onSuccess, onError, enableHighAccuracy, timeout])

    useEffect(() => {
        if (!('geolocation' in navigator)) return

        const nav = navigator as Navigator & {
            permissions?: { query: (d: { name: PermissionName }) => Promise<PermissionStatus> }
        }
        if (!nav.permissions?.query) {
            startWatching()
            return () => stopWatching()
        }

        let permissionStatus: PermissionStatus | null = null
        let cancelled = false

        const handleChange = () => {
            if (!permissionStatus) return
            if (permissionStatus.state === 'granted') startWatching()
            else stopWatching()
        }

        nav.permissions
            .query({ name: 'geolocation' as PermissionName })
            .then((status) => {
                if (cancelled) return
                permissionStatus = status
                if (status.state === 'granted') startWatching()
                status.addEventListener('change', handleChange)
            })
            .catch(() => {
                if (!cancelled) startWatching()
            })

        return () => {
            cancelled = true
            permissionStatus?.removeEventListener('change', handleChange)
            stopWatching()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    return { ...state, startWatching, stopWatching, getCurrentPosition }
}
