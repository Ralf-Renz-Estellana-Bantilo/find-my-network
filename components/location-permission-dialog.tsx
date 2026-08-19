'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { IconMapPin, IconUsers, IconShieldLock } from '@tabler/icons-react'

export function LocationPermissionDialog() {
    const [open, setOpen] = useState(false)
    const [requesting, setRequesting] = useState(false)

    useEffect(() => {
        if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return

        const nav = navigator as Navigator & {
            // eslint-disable-next-line no-unused-vars
            permissions?: { query: (d: { name: PermissionName }) => Promise<PermissionStatus> }
        }
        if (!nav.permissions?.query) return

        let cancelled = false
        let status: PermissionStatus | null = null

        const handleChange = () => {
            if (!status) return
            setOpen(status.state === 'prompt')
        }

        nav.permissions
            .query({ name: 'geolocation' as PermissionName })
            .then((s) => {
                if (cancelled) return
                status = s
                setOpen(s.state === 'prompt')
                s.addEventListener('change', handleChange)
            })
            // eslint-disable-next-line no-empty-function
            .catch(() => {})

        return () => {
            cancelled = true
            status?.removeEventListener('change', handleChange)
        }
    }, [])

    const handleEnable = () => {
        setRequesting(true)
        navigator.geolocation.getCurrentPosition(
            () => {
                setRequesting(false)
                setOpen(false)
            },
            () => {
                setRequesting(false)
                setOpen(false)
            },
            { enableHighAccuracy: true, timeout: 10000 }
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-md">
                <div className="flex flex-col items-center text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                        <IconMapPin className="h-8 w-8 text-primary" />
                    </div>
                    <DialogTitle className="mb-2">Enable location access</DialogTitle>
                    <DialogDescription className="mb-6">
                        FindMyNetwork uses your location to show you on the map and share your
                        position with your groups in real time.
                    </DialogDescription>
                </div>

                <div className="mb-6 space-y-3">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <IconUsers className="h-4 w-4 text-primary" />
                        </div>
                        <div className="text-left">
                            <p className="text-sm font-medium">See your group</p>
                            <p className="text-xs text-muted-foreground">
                                Know where your family and friends are on the map.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <IconShieldLock className="h-4 w-4 text-primary" />
                        </div>
                        <div className="text-left">
                            <p className="text-sm font-medium">Only your groups can see you</p>
                            <p className="text-xs text-muted-foreground">
                                Your location is never shared outside your groups. Pause anytime.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-2">
                    <Button onClick={handleEnable} disabled={requesting} size="lg">
                        {requesting ? 'Requesting...' : 'Enable location'}
                    </Button>
                    <Button
                        variant="ghost"
                        onClick={() => setOpen(false)}
                        disabled={requesting}
                        size="lg"
                    >
                        Not now
                    </Button>
                </div>

                <p className="mt-4 text-center text-xs text-muted-foreground">
                    Your browser will ask for permission next.
                </p>
            </DialogContent>
        </Dialog>
    )
}
