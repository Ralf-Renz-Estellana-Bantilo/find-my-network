'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { useMutation } from '@tanstack/react-query'
import {
    IconSun,
    IconMoon,
    IconDeviceDesktop,
    IconBell,
    IconBolt,
    IconLogout,
    IconShield,
    IconChevronRight,
} from '@tabler/icons-react'
import { signOut } from 'next-auth/react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { useSettingsStore } from '@/store/settings.store'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'

type Theme = 'light' | 'dark' | 'system'

export default function SettingsPage() {
    const { settings, updateSettings } = useSettingsStore()
    const { theme, setTheme } = useTheme()
    const { toast } = useToast()
    const [mounted, setMounted] = useState(false)

    useEffect(() => setMounted(true), [])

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

    const handleThemeChange = (newTheme: Theme) => {
        setTheme(newTheme)
        updateSettingsMutation.mutate({ theme: newTheme })
        toast({ title: `${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)} theme applied` })
    }

    const handleToggle = (key: string, value: boolean) => {
        updateSettingsMutation.mutate({ [key]: value })
    }

    const themes: { value: Theme; label: string; icon: React.ReactNode }[] = [
        { value: 'light', label: 'Light', icon: <IconSun className="h-4 w-4" /> },
        { value: 'dark', label: 'Dark', icon: <IconMoon className="h-4 w-4" /> },
        { value: 'system', label: 'System', icon: <IconDeviceDesktop className="h-4 w-4" /> },
    ]

    return (
        <MobileLayout>
            <AppHeader title="Settings" showBack backHref="/" />

            <div className="space-y-6 px-5 pb-8 pt-4">
                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Appearance
                    </h3>
                    <div className="rounded-xl border border-outline-variant/30 bg-card p-4">
                        <p className="mb-3 text-body-md font-medium">Theme</p>
                        <div className="flex gap-2">
                            {themes.map(({ value, label, icon }) => {
                                const isActive = mounted && theme === value
                                return (
                                    <button
                                        key={value}
                                        onClick={() => handleThemeChange(value)}
                                        aria-pressed={isActive}
                                        className={cn(
                                            'flex flex-1 flex-col items-center gap-1.5 rounded-sm border py-2.5 transition-colors',
                                            isActive
                                                ? 'border-primary bg-primary/10 text-primary-deep'
                                                : 'border-outline-variant/30 text-muted-foreground hover:bg-hairline-cool'
                                        )}
                                    >
                                        {icon}
                                        <span className="text-label-md font-medium">{label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </motion.section>

                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Notifications
                    </h3>
                    <div className="overflow-hidden rounded-xl border border-outline-variant/30 bg-card">
                        <SettingRow
                            icon={<IconBell className="h-5 w-5 text-primary" />}
                            label="Push Notifications"
                            description="Get notified about group activity"
                            control={
                                <Switch
                                    checked={settings?.notificationsEnabled ?? true}
                                    onCheckedChange={(v) => handleToggle('notificationsEnabled', v)}
                                />
                            }
                        />
                        <Separator />
                        <SettingRow
                            icon={<IconBolt className="h-5 w-5 text-primary-deep" />}
                            label="Arrival Alerts"
                            description="When members arrive at pinned locations"
                            control={
                                <Switch
                                    checked={settings?.arrivalNotifications ?? true}
                                    onCheckedChange={(v) => handleToggle('arrivalNotifications', v)}
                                />
                            }
                        />
                        <Separator />
                        <SettingRow
                            icon={<IconBolt className="h-5 w-5 text-muted-foreground" />}
                            label="Departure Alerts"
                            description="When members leave pinned locations"
                            control={
                                <Switch
                                    checked={settings?.departureNotifications ?? false}
                                    onCheckedChange={(v) =>
                                        handleToggle('departureNotifications', v)
                                    }
                                />
                            }
                        />
                    </div>
                </motion.section>

                <motion.section
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                >
                    <h3 className="mb-3 text-label-lg font-semibold uppercase text-muted-foreground">
                        Account
                    </h3>
                    <div className="overflow-hidden rounded-xl border border-outline-variant/30 bg-card">
                        <SettingRow
                            icon={<IconShield className="h-5 w-5 text-muted-foreground" />}
                            label="Privacy"
                            description="Manage your data & permissions"
                            control={<IconChevronRight className="h-5 w-5 text-muted-foreground" />}
                        />
                    </div>
                </motion.section>

                <Button
                    variant="outline"
                    size="lg"
                    className="w-full gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                    onClick={() => signOut({ callbackUrl: '/login' })}
                >
                    <IconLogout className="h-4 w-4" />
                    Sign Out
                </Button>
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
