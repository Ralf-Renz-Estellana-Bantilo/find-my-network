'use client'

import { MobileLayout } from '@/components/layout/mobile-layout'
import { CreatePinSheet, type PendingPin } from '@/components/map/create-pin-sheet'
import { LocationSearch } from '@/components/map/location-search'
import { PinInfoSheet } from '@/components/map/pin-info-sheet'
import { UserMapMarker } from '@/components/map/user-marker'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import { useLocationSharing } from '@/hooks/use-location-sharing'
import { useToast } from '@/hooks/use-toast'
import {
    calculateDistance,
    cn,
    formatBattery,
    formatDistance,
    formatRelativeTime,
    formatSpeed,
    getPinTagOption,
} from '@/lib/utils'
import { useGroupsStore } from '@/store/groups.store'
import { useLocationStore } from '@/store/location.store'
import { useMapStore } from '@/store/map.store'
import { usePinsStore } from '@/store/pins.store'
import type { LiveLocation, LocationPinWithUser } from '@/types'
import {
    DirectionsRenderer,
    GoogleMap,
    Marker,
    TrafficLayer,
    useJsApiLoader,
} from '@react-google-maps/api'
import {
    IconBattery,
    IconBroadcast,
    IconCar,
    IconChevronUp,
    IconClock,
    IconCurrentLocation,
    IconEyeOff,
    IconGauge,
    IconLoader2,
    IconMapPin,
    IconMapPinPlus,
    IconNavigation,
    IconRoute,
    IconStack2,
    IconWalk,
    IconX,
} from '@tabler/icons-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry']

// Directions renderer options — hoisted to module scope so the reference is stable.
// @react-google-maps/api's DirectionsRenderer re-runs setOptions whenever options
// changes reference, and setOptions with preserveViewport !== true refits map bounds.
// A fresh object literal on every render would refit the map on every re-render.
const directionsOptions: google.maps.DirectionsRendererOptions = {
    suppressMarkers: true,
    preserveViewport: true,
    polylineOptions: {
        strokeColor: '#3ecf8e',
        strokeWeight: 5,
        strokeOpacity: 0.9,
    },
}

const mapStyles = [
    {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }],
    },
]

const darkMapStyles = [
    { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
]

export default function MapPage() {
    const { data: session } = useSession()
    const { toast } = useToast()
    const router = useRouter()
    const searchParams = useSearchParams()
    const groupId = searchParams.get('groupId')
    const action = searchParams.get('action')

    const { myLocation, memberLocations, updateMemberLocation } = useLocationStore()
    const {
        center,
        zoom,
        mapType,
        showTraffic,
        selectedMemberId,
        toggleTraffic,
        setSelectedMember,
        isFollowingMe,
        setFollowingMe,
    } = useMapStore()
    const { groups } = useGroupsStore()
    const { isSharing, setSharing } = useLocationSharing()
    const { pins, setPins, addPin, removePin, selectedPinId, setSelectedPin } = usePinsStore()
    const [map, setMap] = useState<google.maps.Map | null>(null)
    const [sheetOpen, setSheetOpen] = useState(false)
    const [isDark, setIsDark] = useState(false)
    const [groupMemberIds, setGroupMemberIds] = useState<Set<string> | null>(null)
    const [groupRoster, setGroupRoster] = useState<
        Array<{ userId: string; userName: string | null; userImage: string | null }>
    >([])
    const [pendingPin, setPendingPin] = useState<PendingPin | null>(null)
    const [routeTarget, setRouteTarget] = useState<
        { type: 'pin'; id: string } | { type: 'member'; id: string } | null
    >(null)
    const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null)
    const [isRouteLoading, setIsRouteLoading] = useState(false)
    const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING')

    const { isLoaded } = useJsApiLoader({
        googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        libraries: LIBRARIES,
    })

    // Check dark mode
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        setIsDark(mediaQuery.matches)
        const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
        mediaQuery.addEventListener('change', handler)
        return () => mediaQuery.removeEventListener('change', handler)
    }, [])

    // Ref mirrors isFollowingMe so any caller can turn following off synchronously,
    // preventing a myLocation update that lands between setState and re-render from
    // panning the map back to the user.
    const followingMeRef = useRef(isFollowingMe)
    useEffect(() => {
        followingMeRef.current = isFollowingMe
    }, [isFollowingMe])

    const stopFollowing = useCallback(() => {
        followingMeRef.current = false
        setFollowingMe(false)
    }, [setFollowingMe])

    // Ref tracks the route target we last fit bounds for, so we only fit once per
    // target change instead of re-fitting on every direction recompute (which happens
    // on every myLocation/memberLocations tick and would yank the map around).
    const fitBoundsForRouteTargetRef = useRef<string | null>(null)

    // Tracks the last position we followed to. myLocation gets a fresh coords object
    // on every GPS tick even when values are unchanged, so we compare lat/lng to skip
    // no-op updates that would otherwise keep restarting panTo animations.
    const lastFollowPosRef = useRef<{ lat: number; lng: number } | null>(null)

    // Follow my location. Uses setCenter (instant) instead of panTo (animated) —
    // watchPosition fires frequently with small GPS jitter, and stacking ~200ms
    // panTo animations produces a visibly glitchy, jittery map. Instant snaps at
    // typical follow zoom are sub-pixel for micro-updates and imperceptible.
    useEffect(() => {
        if (!followingMeRef.current || !myLocation || !map) return
        const target = { lat: myLocation.latitude, lng: myLocation.longitude }
        const last = lastFollowPosRef.current
        if (last && last.lat === target.lat && last.lng === target.lng) return
        map.setCenter(target)
        lastFollowPosRef.current = target
    }, [myLocation, map])

    // Fetch group members when groupId is present in URL
    useEffect(() => {
        if (!groupId) {
            setGroupMemberIds(null)
            setGroupRoster([])
            return
        }
        let cancelled = false
        const load = async () => {
            try {
                const res = await fetch(`/api/location/members?groupId=${groupId}`)
                const json = await res.json()
                if (!json.success || cancelled) return
                const ids = new Set<string>()
                const roster: Array<{
                    userId: string
                    userName: string | null
                    userImage: string | null
                }> = []
                const freshnessMs = 5 * 60 * 1000
                const now = Date.now()
                for (const m of json.data as Array<{
                    userId: string
                    userName: string | null
                    userImage: string | null
                    location: {
                        latitude: number
                        longitude: number
                        accuracy?: number
                        speed?: number
                        heading?: number
                        battery?: number
                        address?: string | null
                        createdAt: string
                    } | null
                }>) {
                    if (m.userId === session?.user?.id) continue
                    ids.add(m.userId)
                    roster.push({
                        userId: m.userId,
                        userName: m.userName,
                        userImage: m.userImage,
                    })
                    if (m.location) {
                        const lastUpdated = new Date(m.location.createdAt)
                        updateMemberLocation({
                            userId: m.userId,
                            userName: m.userName || '',
                            userImage: m.userImage,
                            latitude: m.location.latitude,
                            longitude: m.location.longitude,
                            accuracy: m.location.accuracy,
                            speed: m.location.speed,
                            heading: m.location.heading,
                            battery: m.location.battery,
                            address: m.location.address || undefined,
                            lastUpdated,
                            isOnline: now - lastUpdated.getTime() < freshnessMs,
                        })
                    }
                }
                if (!cancelled) {
                    setGroupMemberIds(ids)
                    setGroupRoster(roster)
                }
            } catch {
                // ignore
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [groupId, session?.user?.id, updateMemberLocation])

    // Fetch pins only when viewing a group; pins are group-scoped.
    useEffect(() => {
        if (!groupId) {
            setPins([])
            return
        }
        let cancelled = false
        const load = async () => {
            try {
                const res = await fetch(`/api/pins?groupId=${groupId}`)
                const json = await res.json()
                if (!cancelled && json.success) setPins(json.data)
            } catch {
                // ignore
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [groupId, setPins])

    // Compute driving directions whenever a route target is set
    useEffect(() => {
        if (!routeTarget || !myLocation) {
            setDirections(null)
            setIsRouteLoading(false)
            return
        }
        const destination =
            routeTarget.type === 'pin'
                ? pins.find((p) => p.id === routeTarget.id)
                : memberLocations.get(routeTarget.id)
        if (!destination) {
            setDirections(null)
            setIsRouteLoading(false)
            return
        }
        if (!window.google?.maps?.DirectionsService) return
        let cancelled = false
        setIsRouteLoading(true)
        const service = new window.google.maps.DirectionsService()
        service.route(
            {
                origin: { lat: myLocation.latitude, lng: myLocation.longitude },
                destination: { lat: destination.latitude, lng: destination.longitude },
                travelMode:
                    travelMode === 'WALKING'
                        ? window.google.maps.TravelMode.WALKING
                        : window.google.maps.TravelMode.DRIVING,
            },
            (result, status) => {
                if (cancelled) return
                setIsRouteLoading(false)
                if (status === 'OK' && result) {
                    setDirections(result)
                    const bounds = result.routes[0]?.bounds
                    const targetKey = `${routeTarget.type}:${routeTarget.id}`
                    if (map && bounds && fitBoundsForRouteTargetRef.current !== targetKey) {
                        map.fitBounds(bounds, 80)
                        fitBoundsForRouteTargetRef.current = targetKey
                    }
                } else {
                    setDirections(null)
                    toast({
                        title: 'Could not get directions',
                        description: 'Try again or check your location.',
                        variant: 'destructive',
                    })
                }
            }
        )
        return () => {
            cancelled = true
        }
    }, [routeTarget, myLocation, pins, memberLocations, travelMode, toast, map])

    const handleShowRoute = useCallback(
        (targetPin: LocationPinWithUser) => {
            if (!myLocation) {
                toast({
                    title: 'Location not available',
                    description: 'Enable location sharing to see the route from where you are.',
                    variant: 'destructive',
                })
                return
            }
            setRouteTarget({ type: 'pin', id: targetPin.id })
            setSelectedPin(null)
            stopFollowing()
        },
        [myLocation, toast, stopFollowing, setSelectedPin]
    )

    const handleShowRouteToMember = useCallback(
        (member: LiveLocation) => {
            if (!myLocation) {
                toast({
                    title: 'Location not available',
                    description: 'Enable location sharing to see the route from where you are.',
                    variant: 'destructive',
                })
                return
            }
            setRouteTarget({ type: 'member', id: member.userId })
            setSelectedMember(null)
            setSheetOpen(false)
            stopFollowing()
        },
        [myLocation, toast, stopFollowing, setSelectedMember]
    )

    const handleClearRoute = useCallback(() => {
        setRouteTarget(null)
        setDirections(null)
        fitBoundsForRouteTargetRef.current = null
    }, [])

    const reverseGeocode = useCallback((lat: number, lng: number): Promise<string | undefined> => {
        if (!window.google?.maps?.Geocoder) return Promise.resolve(undefined)
        const geocoder = new window.google.maps.Geocoder()
        return new Promise((resolve) => {
            geocoder.geocode({ location: { lat, lng } }, (results, status) => {
                if (status === 'OK' && results?.[0]) {
                    resolve(results[0].formatted_address)
                } else {
                    resolve(undefined)
                }
            })
        })
    }, [])

    const handleMapLoad = useCallback((mapInstance: google.maps.Map) => {
        setMap(mapInstance)
    }, [])

    const notifyPinNeedsGroup = useCallback(() => {
        toast({
            title: 'Select a group first',
            description:
                'Pins are shared with a group. Pick one from the top bar to pin locations.',
        })
    }, [toast])

    const handleMapClick = useCallback(
        async (e: google.maps.MapMouseEvent) => {
            if (!e.latLng) return
            if (!groupId) return
            const lat = e.latLng.lat()
            const lng = e.latLng.lng()
            const address = await reverseGeocode(lat, lng)
            setPendingPin({ latitude: lat, longitude: lng, address })
            stopFollowing()
        },
        [groupId, reverseGeocode, stopFollowing]
    )

    const handlePlaceSelected = useCallback(
        (place: { latitude: number; longitude: number; address: string; name: string }) => {
            if (map) {
                map.panTo({ lat: place.latitude, lng: place.longitude })
                map.setZoom(16)
            }
            stopFollowing()
            if (!groupId) {
                notifyPinNeedsGroup()
                return
            }
            setPendingPin({
                latitude: place.latitude,
                longitude: place.longitude,
                address: place.address,
                suggestedName: place.name,
            })
        },
        [map, groupId, notifyPinNeedsGroup, stopFollowing]
    )

    const handleDropHereClick = useCallback(async () => {
        if (!map) return
        if (!groupId) {
            notifyPinNeedsGroup()
            return
        }
        const c = map.getCenter()
        if (!c) return
        const lat = c.lat()
        const lng = c.lng()
        const address = await reverseGeocode(lat, lng)
        setPendingPin({ latitude: lat, longitude: lng, address })
        stopFollowing()
    }, [map, groupId, notifyPinNeedsGroup, reverseGeocode, stopFollowing])

    // Deep-link: /map?action=share auto-enables sharing (from home quick action)
    useEffect(() => {
        if (action !== 'share' || isSharing) return
        setSharing(true)
        router.replace(groupId ? `/map?groupId=${groupId}` : '/map')
        // Only trigger once per navigation
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [action])

    const handleCenterOnMe = () => {
        if (myLocation && map) {
            const newCenter = { lat: myLocation.latitude, lng: myLocation.longitude }
            map.panTo(newCenter)
            map.setZoom(16)
            setFollowingMe(true)
        }
    }

    const handleMapDrag = () => {
        stopFollowing()
    }

    const focusMember = useCallback(
        (member: LiveLocation) => {
            setSelectedMember(member.userId)
            setSheetOpen(true)
            stopFollowing()
            if (map) {
                map.panTo({ lat: member.latitude, lng: member.longitude })
                map.setZoom(16)
            }
        },
        [map, setSelectedMember, stopFollowing]
    )

    // GoogleMap options — memoized because @react-google-maps/api calls
    // map.setOptions on every parent re-render when the options prop reference
    // changes. A fresh object literal on every render can fight with in-progress
    // gestures and repeatedly re-apply styles.
    const mapOptions = useMemo<google.maps.MapOptions>(
        () => ({
            mapTypeId: mapType,
            disableDefaultUI: true,
            zoomControl: false,
            styles: isDark ? darkMapStyles : mapStyles,
            clickableIcons: false,
            gestureHandling: 'greedy',
        }),
        [mapType, isDark]
    )

    const selectedMember = selectedMemberId ? memberLocations.get(selectedMemberId) : null
    const selectedPin = selectedPinId ? pins.find((p) => p.id === selectedPinId) || null : null
    const visibleMembers = useMemo(() => {
        if (!groupId || !groupMemberIds) return []
        return Array.from(memberLocations.values()).filter((m) => groupMemberIds.has(m.userId))
    }, [groupId, memberLocations, groupMemberIds])

    // Full roster for the list — includes members without location data
    const displayMembers = useMemo(() => {
        if (!groupId) {
            return visibleMembers.map((m) => ({
                userId: m.userId,
                userName: m.userName,
                userImage: m.userImage,
                location: m as LiveLocation | null,
            }))
        }
        return groupRoster.map((r) => ({
            userId: r.userId,
            userName: r.userName,
            userImage: r.userImage,
            location: memberLocations.get(r.userId) || null,
        }))
    }, [groupId, groupRoster, memberLocations, visibleMembers])

    // Fit map bounds to the group's members (plus me) after loading
    useEffect(() => {
        if (!map || !groupId || visibleMembers.length === 0) return
        const bounds = new google.maps.LatLngBounds()
        visibleMembers.forEach((m) => bounds.extend({ lat: m.latitude, lng: m.longitude }))
        if (myLocation) {
            bounds.extend({ lat: myLocation.latitude, lng: myLocation.longitude })
        }
        map.fitBounds(bounds, 80)
        stopFollowing()
        // Only fit on initial load per groupId
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, groupId, groupMemberIds])

    const getDistanceToMe = (location: LiveLocation) => {
        if (!myLocation) return null
        return calculateDistance(
            myLocation.latitude,
            myLocation.longitude,
            location.latitude,
            location.longitude
        )
    }

    if (!isLoaded) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <p className="text-body-md text-muted-foreground">Loading map...</p>
                </div>
            </div>
        )
    }

    return (
        <MobileLayout>
            <div className="relative h-[calc(100dvh-64px-env(safe-area-inset-bottom,12px))] overflow-hidden">
                {/* Map */}
                <GoogleMap
                    mapContainerClassName="w-full h-[calc(100%-62px)]"
                    // Effectively uncontrolled: store values are stable (never written
                    // after mount) so the library only reads them once. Programmatic
                    // navigation uses map.panTo/setZoom to avoid snap-back on re-renders.
                    center={center}
                    zoom={zoom}
                    onLoad={handleMapLoad}
                    onDragStart={handleMapDrag}
                    onClick={handleMapClick}
                    options={mapOptions}
                >
                    {showTraffic && <TrafficLayer />}

                    {/* Route from my location to a pinned location.
                        preserveViewport keeps the renderer from re-fitting bounds on
                        every setOptions call — the library re-runs setOptions on every
                        parent re-render because the options prop is a fresh reference,
                        which would yank the map back on every GPS tick.
                        We already fit bounds ourselves once per route via the
                        fitBoundsForRouteTargetRef guard. */}
                    {directions && (
                        <DirectionsRenderer
                            directions={directions}
                            options={directionsOptions}
                        />
                    )}

                    {/* My location marker (account picture) */}
                    {myLocation && (
                        <UserMapMarker
                            position={{ lat: myLocation.latitude, lng: myLocation.longitude }}
                            name={session?.user?.name || 'Me'}
                            image={session?.user?.image}
                            isOnline={isSharing}
                            size="lg"
                            zIndex={100}
                        />
                    )}

                    {/* Pin markers */}
                    {pins.map((p) => {
                        const opt = getPinTagOption(p.category)
                        return (
                            <Marker
                                key={p.id}
                                position={{ lat: p.latitude, lng: p.longitude }}
                                onClick={() => {
                                    setSelectedPin(p.id)
                                    setSelectedMember(null)
                                    setSheetOpen(false)
                                    setPendingPin(null)
                                    if (map) {
                                        map.panTo({ lat: p.latitude, lng: p.longitude })
                                    }
                                }}
                                icon={{
                                    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                                        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="52" viewBox="0 0 40 52">
                                            <path d="M20 2 C10 2 3 10 3 20 C3 32 20 50 20 50 C20 50 37 32 37 20 C37 10 30 2 20 2 Z" fill="${opt.color}" stroke="white" stroke-width="2.5"/>
                                            <circle cx="20" cy="20" r="8" fill="white"/>
                                        </svg>
                                    `)}`,
                                    scaledSize: new google.maps.Size(40, 52),
                                    anchor: new google.maps.Point(20, 50),
                                }}
                                zIndex={40}
                            />
                        )
                    })}

                    {/* Pending pin (before saving) */}
                    {pendingPin && (
                        <Marker
                            position={{
                                lat: pendingPin.latitude,
                                lng: pendingPin.longitude,
                            }}
                            icon={{
                                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="52" viewBox="0 0 40 52">
                                        <path d="M20 2 C10 2 3 10 3 20 C3 32 20 50 20 50 C20 50 37 32 37 20 C37 10 30 2 20 2 Z" fill="#0058bd" stroke="white" stroke-width="2.5" stroke-dasharray="3 3"/>
                                        <circle cx="20" cy="20" r="6" fill="white"/>
                                    </svg>
                                `)}`,
                                scaledSize: new google.maps.Size(40, 52),
                                anchor: new google.maps.Point(20, 50),
                            }}
                            zIndex={60}
                        />
                    )}

                    {/* Member markers (account pictures) */}
                    {visibleMembers.map((member) => (
                        <UserMapMarker
                            key={member.userId}
                            position={{ lat: member.latitude, lng: member.longitude }}
                            name={member.userName}
                            image={member.userImage}
                            isOnline={member.isOnline}
                            onClick={() => focusMember(member)}
                            showLabel
                            zIndex={50}
                        />
                    ))}
                </GoogleMap>

                {/* Map controls */}
                <div className="absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
                    <button
                        onClick={() => setSharing(!isSharing)}
                        aria-pressed={isSharing}
                        title={isSharing ? 'Stop sharing my location' : 'Share my location'}
                        className={cn(
                            'glass relative flex h-11 w-11 items-center justify-center rounded-xl shadow-level-2 transition-colors',
                            isSharing
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground'
                        )}
                    >
                        {isSharing ? (
                            <>
                                <IconBroadcast className="h-5 w-5" />
                                <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                                </span>
                            </>
                        ) : (
                            <IconEyeOff className="h-5 w-5" />
                        )}
                    </button>
                    <button
                        onClick={handleCenterOnMe}
                        className={cn(
                            'glass flex h-11 w-11 items-center justify-center rounded-xl shadow-level-2 transition-colors',
                            isFollowingMe ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
                        )}
                    >
                        <IconCurrentLocation className="h-5 w-5" />
                    </button>
                    <button
                        onClick={toggleTraffic}
                        className={cn(
                            'glass flex h-11 w-11 items-center justify-center rounded-xl shadow-level-2 transition-colors',
                            showTraffic ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
                        )}
                    >
                        <IconStack2 className="h-5 w-5" />
                    </button>
                    {groupId && (
                        <button
                            onClick={handleDropHereClick}
                            title="Drop a pin at map center"
                            className="glass flex h-11 w-11 items-center justify-center rounded-xl text-primary shadow-level-2 transition-colors hover:bg-primary/10"
                            type="button"
                        >
                            <IconMapPinPlus className="h-5 w-5" />
                        </button>
                    )}
                </div>

                {/* Location search bar */}
                <div className="absolute left-4 right-4 top-4 z-30">
                    <LocationSearch onPlaceSelected={handlePlaceSelected} />
                </div>

                {/* Route summary banner with travel-mode toggle */}
                {routeTarget && (
                    <div className="absolute bottom-[70px] left-1/2 z-30 -translate-x-1/2">
                        <div className="glass flex items-center gap-1 rounded-full px-1.5 py-1 shadow-level-2">
                            <div className="flex items-center gap-0.5 rounded-full bg-surface-container p-0.5">
                                <button
                                    onClick={() => setTravelMode('DRIVING')}
                                    aria-pressed={travelMode === 'DRIVING'}
                                    aria-label="Driving directions"
                                    type="button"
                                    className={cn(
                                        'flex h-7 w-7 items-center justify-center rounded-full transition-colors',
                                        travelMode === 'DRIVING'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-hairline-cool'
                                    )}
                                >
                                    <IconCar className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => setTravelMode('WALKING')}
                                    aria-pressed={travelMode === 'WALKING'}
                                    aria-label="Walking directions"
                                    type="button"
                                    className={cn(
                                        'flex h-7 w-7 items-center justify-center rounded-full transition-colors',
                                        travelMode === 'WALKING'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-hairline-cool'
                                    )}
                                >
                                    <IconWalk className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="flex items-center gap-1 px-2">
                                {isRouteLoading || !directions?.routes?.[0]?.legs?.[0] ? (
                                    <span className="text-label-md text-muted-foreground">
                                        Calculating…
                                    </span>
                                ) : (
                                    <>
                                        <span className="text-label-lg font-semibold text-foreground">
                                            {directions.routes[0].legs[0].duration?.text ?? '—'}
                                        </span>
                                        <span className="text-label-md text-muted-foreground">
                                            · {directions.routes[0].legs[0].distance?.text ?? ''}
                                        </span>
                                    </>
                                )}
                            </div>

                            <button
                                onClick={handleClearRoute}
                                className="rounded-full p-1 text-muted-foreground hover:bg-hairline-cool"
                                aria-label="Clear route"
                                type="button"
                            >
                                <IconX className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Group selector */}
                {groups.length >= 1 && (
                    <div className="no-scrollbar absolute left-4 right-16 top-[68px] z-20 flex gap-2 overflow-x-auto pb-1">
                        {groupId && (
                            <button
                                onClick={() => router.push('/map')}
                                className="glass flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-label-lg font-semibold text-foreground shadow-level-1"
                            >
                                <IconX className="h-3.5 w-3.5" /> All
                            </button>
                        )}
                        {groups.map((g) => (
                            <button
                                key={g.id}
                                onClick={() =>
                                    router.push(groupId === g.id ? '/map' : `/map?groupId=${g.id}`)
                                }
                                className={cn(
                                    'glass flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-label-lg font-semibold shadow-level-1',
                                    groupId === g.id
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-foreground'
                                )}
                            >
                                👥 {g.name}
                            </button>
                        ))}
                    </div>
                )}

                {/* Bottom navigation */}
                <div className="absolute bottom-[13px] left-0 right-0 z-50">
                    {/* Members summary bar */}
                    <button
                        onClick={() => setSheetOpen(!sheetOpen)}
                        className="glass flex w-full items-center justify-between border-t border-outline-variant/30 px-5 py-3"
                    >
                        <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                                {displayMembers.slice(0, 3).map((m) => (
                                    <div
                                        key={m.userId}
                                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground ring-2 ring-surface"
                                    >
                                        {m.userName?.[0]?.toUpperCase()}
                                    </div>
                                ))}
                            </div>
                            <span className="text-body-md font-medium">
                                {displayMembers.length} member
                                {displayMembers.length !== 1 ? 's' : ''}
                                {groupId ? '' : ' visible'}
                            </span>
                        </div>
                        <IconChevronUp
                            className={cn(
                                'h-5 w-5 text-muted-foreground transition-transform',
                                sheetOpen && 'rotate-180'
                            )}
                        />
                    </button>
                </div>

                {/* Members list sheet */}
                <AnimatePresence>
                    {sheetOpen && !selectedMember && (
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className="glass absolute bottom-[62px] left-0 right-0 z-40 max-h-[60vh] overflow-hidden rounded-t-2xl border-t border-outline-variant/30"
                        >
                            <div className="mx-auto my-3 h-1 w-8 rounded-full bg-outline-variant" />
                            <div className="flex items-center justify-between px-5 pb-2">
                                <h3 className="text-title-md font-semibold">
                                    {displayMembers.length} member
                                    {displayMembers.length !== 1 ? 's' : ''}
                                </h3>
                                <button
                                    onClick={() => setSheetOpen(false)}
                                    className="text-muted-foreground"
                                    aria-label="Close"
                                >
                                    <IconX className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="max-h-[50vh] overflow-y-auto px-2 pb-4">
                                {displayMembers.length === 0 ? (
                                    <p className="px-4 py-8 text-center text-body-md text-muted-foreground">
                                        No members in this group.
                                    </p>
                                ) : (
                                    <ul className="flex flex-col">
                                        {displayMembers.map((m) => {
                                            const loc = m.location
                                            const distance = loc ? getDistanceToMe(loc) : null
                                            const disabled = !loc
                                            return (
                                                <li key={m.userId}>
                                                    <button
                                                        onClick={() => loc && focusMember(loc)}
                                                        disabled={disabled}
                                                        className={cn(
                                                            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                                                            disabled
                                                                ? 'cursor-not-allowed opacity-60'
                                                                : 'hover:bg-hairline-cool'
                                                        )}
                                                    >
                                                        <UserAvatar
                                                            name={m.userName}
                                                            image={m.userImage}
                                                            size="md"
                                                            isOnline={loc?.isOnline}
                                                            showPulse={loc?.isOnline}
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-body-md font-medium">
                                                                {m.userName || 'Unknown'}
                                                            </p>
                                                            <p className="truncate text-label-md text-muted-foreground">
                                                                {loc
                                                                    ? loc.address ||
                                                                      formatRelativeTime(
                                                                          loc.lastUpdated
                                                                      )
                                                                    : 'Location not shared'}
                                                            </p>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-0.5">
                                                            {distance != null && (
                                                                <span className="text-label-md font-semibold text-ink">
                                                                    {formatDistance(distance)}
                                                                </span>
                                                            )}
                                                            {loc && (
                                                                <IconNavigation className="h-4 w-4 text-primary" />
                                                            )}
                                                        </div>
                                                    </button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Member detail sheet */}
                <AnimatePresence>
                    {selectedMember && sheetOpen && (
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className="z-35 glass absolute bottom-[65px] left-0 right-0 z-20 rounded-t-2xl border-t border-outline-variant/30 p-5"
                        >
                            <div className="mx-auto mb-4 h-1 w-8 rounded-full bg-outline-variant" />

                            <div className="mb-4 flex items-start gap-3">
                                <UserAvatar
                                    name={selectedMember.userName}
                                    image={selectedMember.userImage}
                                    size="lg"
                                    isOnline={selectedMember.isOnline}
                                    showPulse={selectedMember.isOnline}
                                />
                                <div className="flex-1">
                                    <h3 className="text-title-lg font-semibold">
                                        {selectedMember.userName}
                                    </h3>
                                    <p className="text-body-md text-muted-foreground">
                                        {selectedMember.address ||
                                            `${selectedMember.latitude.toFixed(5)}, ${selectedMember.longitude.toFixed(5)}`}
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setSelectedMember(null)
                                        setSheetOpen(false)
                                    }}
                                >
                                    <IconX className="h-5 w-5 text-muted-foreground" />
                                </button>
                            </div>

                            <div className="mb-4 grid grid-cols-2 gap-2">
                                {[
                                    {
                                        icon: <IconClock className="h-4 w-4" />,
                                        label: 'Last seen',
                                        value: formatRelativeTime(selectedMember.lastUpdated),
                                    },
                                    {
                                        icon: <IconMapPin className="h-4 w-4" />,
                                        label: 'Distance',
                                        value: myLocation
                                            ? formatDistance(getDistanceToMe(selectedMember) || 0)
                                            : '—',
                                    },
                                    {
                                        icon: <IconBattery className="h-4 w-4" />,
                                        label: 'Battery',
                                        value: selectedMember.battery
                                            ? formatBattery(selectedMember.battery)
                                            : '—',
                                    },
                                    {
                                        icon: <IconGauge className="h-4 w-4" />,
                                        label: 'Speed',
                                        value: selectedMember.speed
                                            ? formatSpeed(selectedMember.speed)
                                            : 'Stationary',
                                    },
                                ].map(({ icon, label, value }) => (
                                    <div
                                        key={label}
                                        className="flex items-center gap-2.5 rounded-lg bg-surface-container p-3"
                                    >
                                        <span className="text-primary">{icon}</span>
                                        <div>
                                            <p className="text-label-md text-muted-foreground">
                                                {label}
                                            </p>
                                            <p className="text-label-lg font-semibold">{value}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    className="w-full gap-2"
                                    variant="outline"
                                    onClick={() => {
                                        if (map) {
                                            map.panTo({
                                                lat: selectedMember.latitude,
                                                lng: selectedMember.longitude,
                                            })
                                            map.setZoom(16)
                                        }
                                    }}
                                >
                                    <IconNavigation className="h-4 w-4" />
                                    Pan to {selectedMember.userName}
                                </Button>
                                <Button
                                    className="w-full gap-2"
                                    onClick={() => handleShowRouteToMember(selectedMember)}
                                    disabled={
                                        !myLocation ||
                                        (isRouteLoading &&
                                            routeTarget?.type === 'member' &&
                                            routeTarget.id === selectedMember.userId)
                                    }
                                    title={
                                        myLocation
                                            ? 'Show route from your location'
                                            : 'Enable location sharing to see the route'
                                    }
                                >
                                    {isRouteLoading &&
                                    routeTarget?.type === 'member' &&
                                    routeTarget.id === selectedMember.userId ? (
                                        <IconLoader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <IconRoute className="h-4 w-4" />
                                    )}
                                    Show route to {selectedMember.userName}
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Pin creation sheet */}
                <CreatePinSheet
                    pending={pendingPin}
                    groupId={groupId}
                    onClose={() => setPendingPin(null)}
                    onCreated={(pin) => addPin(pin)}
                />

                {/* Pin info sheet */}
                <PinInfoSheet
                    pin={selectedPin}
                    currentUserId={session?.user?.id}
                    onClose={() => setSelectedPin(null)}
                    onDeleted={(pinId) => {
                        removePin(pinId)
                        if (routeTarget?.type === 'pin' && routeTarget.id === pinId) {
                            handleClearRoute()
                        }
                    }}
                    onShowRoute={handleShowRoute}
                    canShowRoute={!!myLocation}
                    isRouteLoading={
                        isRouteLoading &&
                        routeTarget?.type === 'pin' &&
                        routeTarget.id === selectedPin?.id
                    }
                />
            </div>
        </MobileLayout>
    )
}
