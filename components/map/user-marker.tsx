'use client'

import { useGoogleMap } from '@react-google-maps/api'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn, getInitials } from '@/lib/utils'

interface UserMapMarkerProps {
    position: { lat: number; lng: number }
    name?: string | null
    image?: string | null
    isOnline?: boolean
    onClick?: () => void
    /** Show a name label chip below the marker */
    showLabel?: boolean
    /** Larger size for the current user's marker */
    size?: 'md' | 'lg'
    /** zIndex to control layering vs other overlays */
    zIndex?: number
}

/**
 * Custom google.maps.OverlayView that writes DOM styles synchronously in draw().
 *
 * Why not @react-google-maps/api's OverlayView: that class routes position updates
 * through React setState. Google Maps calls draw() on every frame of a drag, and
 * React commits state on the next frame — so at the end of a drag there is a
 * one-frame gap where the map's pane has already reset but the marker DOM still
 * has stale top/left. The marker briefly snaps to its pre-drag screen position
 * before catching up. Writing styles directly to the DOM in draw() closes that gap.
 */
export function UserMapMarker({
    position,
    name,
    image,
    isOnline = false,
    onClick,
    showLabel = false,
    size = 'md',
    zIndex = 50,
}: UserMapMarkerProps) {
    const map = useGoogleMap()
    const containerRef = useRef<HTMLDivElement | null>(null)
    const positionRef = useRef(position)
    const overlayRef = useRef<google.maps.OverlayView | null>(null)
    const [container, setContainer] = useState<HTMLDivElement | null>(null)

    // Keep the latest position accessible to draw() without recreating the overlay.
    positionRef.current = position

    useEffect(() => {
        if (!map || typeof google === 'undefined') return

        const div = document.createElement('div')
        div.style.position = 'absolute'
        div.style.willChange = 'transform'
        containerRef.current = div
        setContainer(div)

        const overlay = new google.maps.OverlayView()
        overlay.onAdd = () => {
            const panes = overlay.getPanes()
            panes?.overlayMouseTarget.appendChild(div)
        }
        overlay.draw = () => {
            const projection = overlay.getProjection()
            if (!projection) return
            const point = projection.fromLatLngToDivPixel(
                new google.maps.LatLng(
                    positionRef.current.lat,
                    positionRef.current.lng
                )
            )
            if (point) {
                div.style.transform = `translate(${point.x}px, ${point.y}px)`
            }
        }
        overlay.onRemove = () => {
            div.parentNode?.removeChild(div)
        }
        overlay.setMap(map)
        overlayRef.current = overlay

        return () => {
            overlay.setMap(null)
            overlayRef.current = null
            containerRef.current = null
            setContainer(null)
        }
    }, [map])

    // On lat/lng change, re-project synchronously. draw() reads positionRef.
    useEffect(() => {
        overlayRef.current?.draw()
    }, [position.lat, position.lng])

    useEffect(() => {
        if (containerRef.current) containerRef.current.style.zIndex = String(zIndex)
    }, [zIndex])

    const avatarSize = size === 'lg' ? 52 : 44
    const pulseSize = size === 'lg' ? 72 : 60

    if (!container) return null

    return createPortal(
        <div
            style={{ transform: 'translate(-50%, -100%)' }}
            className="relative flex flex-col items-center"
        >
            <div
                className="relative flex items-center justify-center"
                style={{ width: avatarSize, height: avatarSize }}
            >
                {/* Pulse rings (only when online). Positioned with left/top
                    instead of translate so the animation's `transform: scale()`
                    doesn't clobber the centering. */}
                {isOnline && (
                    <>
                        <span
                            className="pointer-events-none absolute animate-pulse-ring rounded-full bg-primary/40"
                            style={{
                                width: pulseSize,
                                height: pulseSize,
                                left: (avatarSize - pulseSize) / 2,
                                top: (avatarSize - pulseSize) / 2,
                            }}
                        />
                        <span
                            className="pointer-events-none absolute animate-pulse-ring rounded-full bg-primary/25"
                            style={{
                                width: pulseSize - 12,
                                height: pulseSize - 12,
                                left: (avatarSize - (pulseSize - 12)) / 2,
                                top: (avatarSize - (pulseSize - 12)) / 2,
                                animationDelay: '0.6s',
                            }}
                        />
                    </>
                )}

                {/* Avatar */}
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation()
                        onClick?.()
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    aria-label={name || 'User'}
                    className={cn(
                        'relative flex items-center justify-center overflow-hidden rounded-full border-[3px] shadow-marker transition-transform',
                        onClick && 'cursor-pointer hover:scale-110',
                        isOnline ? 'border-primary' : 'border-outline'
                    )}
                    style={{ width: avatarSize, height: avatarSize }}
                >
                    {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={image}
                            alt={name || 'User'}
                            referrerPolicy="no-referrer"
                            className="h-full w-full rounded-full object-cover"
                        />
                    ) : (
                        <div
                            className={cn(
                                'flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-white',
                                isOnline ? 'bg-primary' : 'bg-outline'
                            )}
                        >
                            {getInitials(name)}
                        </div>
                    )}
                </button>
            </div>

            {/* Tail / drop */}
            <div
                className={cn(
                    '-mt-px h-2.5 w-[3px] rounded-b-sm',
                    isOnline ? 'bg-primary' : 'bg-outline'
                )}
            />

            {/* Name label */}
            {showLabel && name && (
                <span className="mt-1 max-w-[140px] truncate rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-level-1 dark:bg-surface-container/90 dark:text-foreground">
                    {name}
                </span>
            )}
        </div>,
        container
    )
}
