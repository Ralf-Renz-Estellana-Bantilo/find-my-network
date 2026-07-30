'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useSocket } from '@/hooks/use-socket'
import { useGeolocation } from '@/hooks/use-geolocation'
import { useGroups } from '@/hooks/use-groups'
import { useNotifications } from '@/hooks/use-notifications'
import { useUserSettings } from '@/hooks/use-user-settings'
import { useLocationStore } from '@/store/location.store'
import { useGroupsStore } from '@/store/groups.store'
import { redirect } from 'next/navigation'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { data: session, status } = useSession()
    const { joinGroup } = useSocket()
    const { groups } = useGroupsStore()

    // Initialize data fetching
    useGroups()
    useNotifications()
    useUserSettings()
    useGeolocation()

    // Join socket rooms for all groups
    useEffect(() => {
        groups.forEach((g) => joinGroup(g.id))
    }, [groups, joinGroup])

    if (status === 'loading') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-12 w-12 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <p className="text-body-md text-muted-foreground">Loading...</p>
                </div>
            </div>
        )
    }

    return <>{children}</>
}
