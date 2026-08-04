'use client'

import { OverlayView } from '@react-google-maps/api'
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
 * HTML-based map marker rendering a user's account picture.
 * Anchored at the tail tip so the geographic point sits at the bottom of the pin.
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
    const avatarSize = size === 'lg' ? 52 : 44
    const pulseSize = size === 'lg' ? 72 : 60

    return (
        <OverlayView
            position={position}
            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            getPixelPositionOffset={() => ({ x: 0, y: 0 })}
        >
            <div
                style={{
                    transform: 'translate(-50%, -100%)',
                    zIndex,
                }}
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
            </div>
        </OverlayView>
    )
}
