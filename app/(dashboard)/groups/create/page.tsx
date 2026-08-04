'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { CreateGroupForm } from '@/components/groups/create-group-form'
import { motion } from 'framer-motion'
import { canCreateGroup } from '@/lib/permissions'
import { useToast } from '@/hooks/use-toast'

export default function CreateGroupPage() {
    const router = useRouter()
    const { data: session, status } = useSession()
    const { toast } = useToast()

    useEffect(() => {
        if (status !== 'authenticated') return
        if (!canCreateGroup(session?.user?.userType)) {
            toast({
                title: 'Access denied',
                description: 'Your account type cannot create groups.',
                variant: 'destructive',
            })
            router.replace('/groups')
        }
    }, [status, session?.user?.userType, router, toast])

    if (status !== 'authenticated' || !canCreateGroup(session?.user?.userType)) {
        return (
            <MobileLayout>
                <AppHeader title="Create Group" showBack backHref="/groups" />
            </MobileLayout>
        )
    }

    return (
        <MobileLayout>
            <AppHeader title="Create Group" showBack backHref="/groups" />

            <div className="px-5 pb-8 pt-6">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    <div>
                        <h1 className="text-headline-sm font-bold">New Group</h1>
                        <p className="mt-1 text-body-md text-muted-foreground">
                            Create a group to start sharing locations with others.
                        </p>
                    </div>

                    <CreateGroupForm />
                </motion.div>
            </div>
        </MobileLayout>
    )
}
