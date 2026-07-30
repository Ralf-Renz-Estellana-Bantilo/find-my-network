'use client'

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { GoogleMap, useJsApiLoader, Marker, InfoWindow, TrafficLayer } from '@react-google-maps/api'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useLocationStore } from '@/store/location.store'
import { useMapStore } from '@/store/map.store'
import { useGroupsStore } from '@/store/groups.store'
import { useLocationSharing } from '@/hooks/use-location-sharing'
import { useSession } from 'next-auth/react'
import {
    IconCurrentLocation,
    IconStack2,
    IconNavigation,
    IconMapPin,
    IconX,
    IconBattery,
    IconGauge,
    IconAntennaBars5,
    IconClock,
    IconChevronUp,
    IconBroadcast,
    IconEyeOff,
} from '@tabler/icons-react'
import {
    cn,
    formatDistance,
    formatSpeed,
    formatBattery,
    formatRelativeTime,
    calculateDistance,
} from '@/lib/utils'
import { motion, AnimatePresence, useDragControls } from 'framer-motion'
import type { LiveLocation } from '@/types'

const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry']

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
        setCenter,
        setZoom,
        setMapType,
        toggleTraffic,
        setSelectedMember,
        isFollowingMe,
        setFollowingMe,
    } = useMapStore()
    const { groups } = useGroupsStore()
    const { isSharing, setSharing } = useLocationSharing()
    const [map, setMap] = useState<google.maps.Map | null>(null)
    const [sheetOpen, setSheetOpen] = useState(false)
    const [isDark, setIsDark] = useState(false)
    const [groupMemberIds, setGroupMemberIds] = useState<Set<string> | null>(null)
    const [groupRoster, setGroupRoster] = useState<
        Array<{ userId: string; userName: string | null; userImage: string | null }>
    >([])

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

    // Follow my location
    useEffect(() => {
        if (isFollowingMe && myLocation && map) {
            const newCenter = { lat: myLocation.latitude, lng: myLocation.longitude }
            map.panTo(newCenter)
            setCenter(newCenter)
        }
    }, [myLocation, isFollowingMe, map, setCenter])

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

    const handleMapLoad = useCallback((mapInstance: google.maps.Map) => {
        setMap(mapInstance)
    }, [])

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
        setFollowingMe(false)
    }

    const focusMember = useCallback(
        (member: LiveLocation) => {
            setSelectedMember(member.userId)
            setSheetOpen(true)
            setFollowingMe(false)
            if (map) {
                map.panTo({ lat: member.latitude, lng: member.longitude })
                map.setZoom(16)
            }
        },
        [map, setSelectedMember, setFollowingMe]
    )

    const selectedMember = selectedMemberId ? memberLocations.get(selectedMemberId) : null
    const visibleMembers = useMemo(() => {
        const all = Array.from(memberLocations.values())
        if (!groupMemberIds) return all
        return all.filter((m) => groupMemberIds.has(m.userId))
    }, [memberLocations, groupMemberIds])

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
        setFollowingMe(false)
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
            <div className="relative h-[calc(100vh-57px)] overflow-hidden">
                {/* Map */}
                <GoogleMap
                    mapContainerClassName="w-full h-[calc(100%-49px)]"
                    center={center}
                    zoom={zoom}
                    onLoad={handleMapLoad}
                    onDragStart={handleMapDrag}
                    onZoomChanged={() => map && setZoom(map.getZoom() || 14)}
                    options={{
                        mapTypeId: mapType,
                        disableDefaultUI: true,
                        zoomControl: false,
                        styles: isDark ? darkMapStyles : mapStyles,
                        clickableIcons: false,
                        gestureHandling: 'greedy',
                    }}
                >
                    {showTraffic && <TrafficLayer />}

                    {/* My location marker */}
                    {myLocation && (
                        <Marker
                            position={{ lat: myLocation.latitude, lng: myLocation.longitude }}
                            icon={{
                                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56">
                    <circle cx="24" cy="24" r="20" fill="${isSharing ? '#3ecf8e' : '#727785'}" stroke="white" stroke-width="3"/>
                    <circle cx="24" cy="24" r="6" fill="${isSharing ? '#171717' : 'white'}"/>
                    <path d="M24 44 L24 52" stroke="${isSharing ? '#3ecf8e' : '#727785'}" stroke-width="2"/>
                    ${isSharing ? '<circle cx="24" cy="24" r="28" fill="#3ecf8e" fill-opacity="0.18"/>' : ''}
                    </svg>
                `)}`,
                                scaledSize: new google.maps.Size(48, 56),
                                anchor: new google.maps.Point(24, 52),
                            }}
                            zIndex={100}
                        />
                    )}

                    {/* Member markers */}
                    {visibleMembers.map((member) => (
                        <Marker
                            key={member.userId}
                            position={{ lat: member.latitude, lng: member.longitude }}
                            onClick={() => focusMember(member)}
                            icon={{
                                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52">
                    <circle cx="22" cy="22" r="19" fill="${member.isOnline ? '#3ecf8e' : '#727785'}" stroke="white" stroke-width="2.5"/>
                    <text x="22" y="27" text-anchor="middle" font-size="16" font-weight="600" fill="${member.isOnline ? '#171717' : 'white'}">${member.userName?.[0]?.toUpperCase() || '?'}</text>
                    <path d="M22 41 L22 50" stroke="${member.isOnline ? '#3ecf8e' : '#727785'}" stroke-width="2"/>
                    </svg>
                `)}`,
                                scaledSize: new google.maps.Size(44, 52),
                                anchor: new google.maps.Point(22, 50),
                            }}
                            label={{
                                text: member.userName || '',
                                color: '#1b1b1c',
                                fontSize: '11px',
                                fontWeight: '600',
                            }}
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
                </div>

                {/* Group selector */}
                {groups.length >= 1 && (
                    <div className="no-scrollbar absolute left-4 right-16 top-4 z-20 flex gap-2 overflow-x-auto pb-1">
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
                                    router.push(
                                        groupId === g.id ? '/map' : `/map?groupId=${g.id}`
                                    )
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
                <div className="absolute bottom-0 left-0 right-0 z-30">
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
                                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground ring-2 ring-white"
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

                {/* Bottom nav */}
                {/* <div className="glass absolute bottom-0 left-0 right-0 z-40 border-t border-outline-variant/30">
                    <nav className="flex h-[72px] items-center justify-around px-2">
                        {[
                            { href: '/', label: 'Home', icon: '🏠' },
                            { href: '/groups', label: 'Groups', icon: '👥' },
                            { href: '/map', label: 'Map', icon: '🗺️', active: true },
                            { href: '/profile', label: 'Profile', icon: '👤' },
                        ].map(({ href, label, icon, active }) => (
                            <a
                                key={href}
                                href={href}
                                className={cn(
                                    'flex flex-col items-center gap-1 rounded-xl px-4 py-1.5',
                                    active && 'bg-primary/10'
                                )}
                            >
                                <span className="text-xl">{icon}</span>
                                <span
                                    className={cn(
                                        'text-label-md',
                                        active ? 'font-semibold text-primary' : 'text-muted-foreground'
                                    )}
                                >
                                    {label}
                                </span>
                            </a>
                        ))}
                    </nav>
                </div> */}

                {/* Members list sheet */}
                <AnimatePresence>
                    {sheetOpen && !selectedMember && (
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className="z-35 glass absolute bottom-[49px] left-0 right-0 max-h-[60vh] overflow-hidden rounded-t-2xl border-t border-outline-variant/30"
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
                            className="z-35 glass absolute bottom-[72px] left-0 right-0 rounded-t-2xl border-t border-outline-variant/30 p-5"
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

                            <Button
                                className="w-full gap-2"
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
                                Navigate to {selectedMember.userName}
                            </Button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MobileLayout>
    )
}
