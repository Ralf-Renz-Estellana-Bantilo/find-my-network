'use client'

import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { formatDateTime, formatRelativeTime, getPinTagOption } from '@/lib/utils'
import type { LocationPinWithUser } from '@/types'
import {
    IconClock,
    IconLoader2,
    IconMapPin,
    IconRoute,
    IconTrash,
    IconX,
} from '@tabler/icons-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'

interface PinInfoSheetProps {
    pin: LocationPinWithUser | null
    currentUserId: string | undefined
    onClose: () => void
    // eslint-disable-next-line no-unused-vars
    onDeleted: (pinId: string) => void
    // eslint-disable-next-line no-unused-vars
    onShowRoute?: (pin: LocationPinWithUser) => void
    canShowRoute?: boolean
    isRouteLoading?: boolean
}

export function PinInfoSheet({
    pin,
    currentUserId,
    onClose,
    onDeleted,
    onShowRoute,
    canShowRoute = false,
    isRouteLoading = false,
}: PinInfoSheetProps) {
    const { toast } = useToast()
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = async () => {
        if (!pin) return
        setIsDeleting(true)
        try {
            const res = await fetch(`/api/pins/${pin.id}`, { method: 'DELETE' })
            const json = await res.json()
            if (!res.ok || !json.success) {
                throw new Error(json.error || 'Failed to delete pin')
            }
            toast({ title: 'Pin removed' })
            onDeleted(pin.id)
            onClose()
        } catch (err) {
            toast({
                title: 'Could not delete pin',
                description: err instanceof Error ? err.message : 'Try again',
                variant: 'destructive',
            })
        } finally {
            setIsDeleting(false)
        }
    }

    const tag = pin ? getPinTagOption(pin.category) : null
    const canDelete = pin && currentUserId && pin.userId === currentUserId

    return (
        <AnimatePresence>
            {pin && (
                <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="glass absolute bottom-0 left-0 right-0 z-50 rounded-t-2xl border-t border-outline-variant/30 p-5"
                >
                    <div className="mx-auto mb-4 h-1 w-8 rounded-full bg-outline-variant" />

                    <div className="mb-4 flex items-start gap-3">
                        <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
                            style={{ backgroundColor: `${tag?.color}22`, color: tag?.color }}
                        >
                            <span>{tag?.emoji}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 className="truncate text-title-lg font-semibold">{pin.name}</h3>
                            <p className="truncate text-body-md text-muted-foreground">
                                {pin.address ||
                                    `${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)}`}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-muted-foreground"
                            aria-label="Close"
                            type="button"
                        >
                            <IconX className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="mb-4 flex items-center gap-2">
                        <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-label-md font-semibold"
                            style={{ backgroundColor: `${tag?.color}22`, color: tag?.color }}
                        >
                            {tag?.emoji} {tag?.label}
                        </span>
                    </div>

                    {pin.description && (
                        <p className="mb-4 rounded-lg bg-surface-container p-3 text-body-md">
                            {pin.description}
                        </p>
                    )}

                    <div className="mb-4 grid grid-cols-1 gap-2">
                        <div className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                            <UserAvatar name={pin.user.name} image={pin.user.image} size="sm" />
                            <div className="min-w-0">
                                <p className="text-label-md text-muted-foreground">Pinned by</p>
                                <p className="truncate text-label-lg font-semibold">
                                    {pin.user.name || 'Unknown'}
                                    {pin.userId === currentUserId && (
                                        <span className="ml-1 text-muted-foreground">(you)</span>
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                            <span className="text-primary">
                                <IconClock className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-label-md text-muted-foreground">Pinned</p>
                                <p className="text-label-lg font-semibold">
                                    {formatRelativeTime(pin.createdAt)}
                                </p>
                                <p className="text-label-md text-muted-foreground">
                                    {formatDateTime(pin.createdAt)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                            <span className="text-primary">
                                <IconMapPin className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-label-md text-muted-foreground">Coordinates</p>
                                <p className="text-label-lg font-semibold">
                                    {pin.latitude.toFixed(5)}, {pin.longitude.toFixed(5)}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {onShowRoute && (
                            <Button
                                className="flex-1 gap-2"
                                onClick={() => onShowRoute(pin)}
                                disabled={!canShowRoute || isRouteLoading}
                                type="button"
                                title={
                                    canShowRoute
                                        ? 'Show driving route from your location'
                                        : 'Enable location sharing to see the route'
                                }
                            >
                                {isRouteLoading ? (
                                    <IconLoader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <IconRoute className="h-4 w-4" />
                                )}
                                Show route
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                variant="destructive"
                                className="flex-1 gap-2"
                                onClick={handleDelete}
                                disabled={isDeleting}
                                type="button"
                            >
                                {isDeleting ? (
                                    <IconLoader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <IconTrash className="h-4 w-4" />
                                )}
                                Delete
                            </Button>
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
