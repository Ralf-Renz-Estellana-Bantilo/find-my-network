'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useMutation } from '@tanstack/react-query'
import { IconMapPin, IconBattery1, IconRefresh, IconMap, IconRoute } from '@tabler/icons-react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { useSettingsStore } from '@/store/settings.store'
import { useMapStore } from '@/store/map.store'
import { useLocationSharing } from '@/hooks/use-location-sharing'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { canAccessConfiguration } from '@/lib/permissions'

const UPDATE_INTERVALS: { value: number; label: string }[] = [
    { value: 5, label: '5s' },
    { value: 10, label: '10s' },
    { value: 15, label: '15s' },
    { value: 30, label: '30s' },
    { value: 60, label: '1m' },
]

export default function ConfigurationPage() {
    const router = useRouter()
    const { data: session, status } = useSession()
    const { settings, updateSettings } = useSettingsStore()
    const { showTraffic, toggleTraffic, mapType, setMapType } = useMapStore()
    const { isSharing, setSharing } = useLocationSharing()
    const { toast } = useToast()

    useEffect(() => {
        if (status !== 'authenticated') return
        if (!canAccessConfiguration(session?.user?.userType)) {
            toast({
                title: 'Access denied',
                description: 'Only Super users can access Configuration.',
                variant: 'destructive',
            })
            router.replace('/settings')
        }
    }, [status, session?.user?.userType, router, toast])

    if (status !== 'authenticated' || !canAccessConfiguration(session?.user?.userType)) {
        return (
            <MobileLayout>
                <AppHeader title="Configuration" showBack backHref="/" />
            </MobileLayout>
        )
    }

    const updateSettingsMutation = useMutation({
        mutationFn: async (updates: Record<string, unknown>) => {
            const res = await fetch('/api/user/settings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates),
            })
            return res.json()
        },
        onSuccess: (data) => {
            if (data.data) updateSettings(data.data)
        },
    })

    const handleToggle = (key: string, value: boolean) => {
        updateSettingsMutation.mutate({ [key]: value })
    }

    const handleIntervalChange = (value: number) => {
        updateSettingsMutation.mutate({ updateIntervalSeconds: value })
        toast({ title: `Update interval set to ${value}s` })
    }

    const currentInterval = settings?.updateIntervalSeconds ?? 10

    return (
        <MobileLayout>
            <AppHeader title="Configuration" showBack backHref="/" />

            <div className="space-y-6 px-5 pb-8 pt-4">
                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Location
                    </h3>
                    <div className="overflow-hidden rounded-xl border border-outline-variant/30 bg-card">
                        <SettingRow
                            icon={<IconMapPin className="h-5 w-5 text-primary" />}
                            label="Location Sharing"
                            description="Share your live location with groups"
                            control={
                                <Switch
                                    checked={isSharing}
                                    onCheckedChange={(v) => setSharing(v)}
                                />
                            }
                        />
                        <Separator />
                        <SettingRow
                            icon={<IconBattery1 className="h-5 w-5 text-amber-500" />}
                            label="Battery Optimization"
                            description="Reduce update frequency to save battery"
                            control={
                                <Switch
                                    checked={settings?.batteryOptimization || false}
                                    onCheckedChange={(v) => handleToggle('batteryOptimization', v)}
                                />
                            }
                        />
                    </div>
                </motion.section>

                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Update Frequency
                    </h3>
                    <div className="rounded-xl border border-outline-variant/30 bg-card p-4">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container">
                                <IconRefresh className="h-5 w-5 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-body-md font-medium">Location Update Interval</p>
                                <p className="text-label-md text-muted-foreground">
                                    How often your location is broadcast
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {UPDATE_INTERVALS.map(({ value, label }) => {
                                const isActive = currentInterval === value
                                return (
                                    <button
                                        key={value}
                                        onClick={() => handleIntervalChange(value)}
                                        aria-pressed={isActive}
                                        className={cn(
                                            'flex-1 rounded-sm border py-2 text-label-md font-medium transition-colors',
                                            isActive
                                                ? 'border-primary bg-primary/10 text-primary-deep'
                                                : 'border-outline-variant/30 text-muted-foreground hover:bg-hairline-cool'
                                        )}
                                    >
                                        {label}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </motion.section>

                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Map
                    </h3>
                    <div className="rounded-xl border border-outline-variant/30 bg-card p-4">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container">
                                <IconMap className="h-5 w-5 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-body-md font-medium">Map Style</p>
                                <p className="text-label-md text-muted-foreground">
                                    Default view when opening the map
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {(['roadmap', 'satellite', 'hybrid'] as const).map((type) => {
                                const isActive = mapType === type
                                return (
                                    <button
                                        key={type}
                                        onClick={() => setMapType(type)}
                                        aria-pressed={isActive}
                                        className={cn(
                                            'flex-1 rounded-sm border py-2 text-label-md font-medium capitalize transition-colors',
                                            isActive
                                                ? 'border-primary bg-primary/10 text-primary-deep'
                                                : 'border-outline-variant/30 text-muted-foreground hover:bg-hairline-cool'
                                        )}
                                    >
                                        {type}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                    <div className="mt-3 overflow-hidden rounded-xl border border-outline-variant/30 bg-card">
                        <SettingRow
                            icon={<IconRoute className="h-5 w-5 text-primary" />}
                            label="Traffic Layer"
                            description="Show live traffic on the map"
                            control={
                                <Switch
                                    checked={showTraffic}
                                    onCheckedChange={() => toggleTraffic()}
                                />
                            }
                        />
                    </div>
                </motion.section>
            </div>
        </MobileLayout>
    )
}

function SettingRow({
    icon,
    label,
    description,
    control,
}: {
    icon: React.ReactNode
    label: string
    description?: string
    control: React.ReactNode
}) {
    return (
        <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container">
                {icon}
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-body-md font-medium">{label}</p>
                {description && (
                    <p className="text-label-md text-muted-foreground">{description}</p>
                )}
            </div>
            {control}
        </div>
    )
}
