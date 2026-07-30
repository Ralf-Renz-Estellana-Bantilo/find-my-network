'use client'

import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { CreateGroupForm } from '@/components/groups/create-group-form'
import { motion } from 'framer-motion'

export default function CreateGroupPage() {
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
