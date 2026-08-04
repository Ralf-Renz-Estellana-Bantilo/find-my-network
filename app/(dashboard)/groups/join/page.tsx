'use client'

import { useState } from 'react'
import { MobileLayout } from '@/components/layout/mobile-layout'
import { AppHeader } from '@/components/layout/app-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { IconLink, IconQrcode, IconLoader2, IconCircleCheck } from '@tabler/icons-react'

export default function JoinGroupPage() {
    const router = useRouter()
    const { toast } = useToast()
    const [code, setCode] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [success, setSuccess] = useState(false)

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!code.trim()) return

        setIsLoading(true)
        try {
            const res = await fetch(`/api/invite/${encodeURIComponent(code.trim())}`, {
                method: 'POST',
            })
            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || 'Failed to join group')
            }

            setSuccess(true)
            toast({ title: '🎉 Joined successfully!', description: 'Redirecting to group...' })
            setTimeout(() => {
                router.push(`/groups/${data.data.groupId}`)
            }, 1500)
        } catch (error) {
            toast({
                title: 'Failed to join',
                description: error instanceof Error ? error.message : 'Invalid invite code',
                variant: 'destructive',
            })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <MobileLayout>
            <AppHeader title="Join Group" showBack backHref="/groups" />

            <div className="px-5 pb-8 pt-6">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    {success ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center gap-4 py-12"
                        >
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                                <IconCircleCheck className="h-10 w-10 text-primary-deep" />
                            </div>
                            <h2 className="text-headline-sm font-bold">Successfully Joined!</h2>
                            <p className="text-center text-body-md text-muted-foreground">
                                You are now a member of the group.
                            </p>
                        </motion.div>
                    ) : (
                        <>
                            <div>
                                <h1 className="text-headline-sm font-bold">Join a Group</h1>
                                <p className="mt-1 text-body-md text-muted-foreground">
                                    Enter an invite code or scan a QR code to join.
                                </p>
                            </div>

                            <form onSubmit={handleJoin} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="code">Invite Code</Label>
                                    <div className="relative">
                                        <IconLink className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            id="code"
                                            placeholder="Paste your invite code"
                                            className="pl-9"
                                            value={code}
                                            onChange={(e) => setCode(e.target.value)}
                                            autoCapitalize="off"
                                            autoCorrect="off"
                                            spellCheck={false}
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    size="lg"
                                    className="w-full"
                                    disabled={isLoading || !code.trim()}
                                >
                                    {isLoading ? (
                                        <>
                                            <IconLoader2 className="h-4 w-4 animate-spin" />{' '}
                                            Joining...
                                        </>
                                    ) : (
                                        'Join Group'
                                    )}
                                </Button>
                            </form>

                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-outline-variant/50" />
                                </div>
                                <div className="relative flex justify-center">
                                    <span className="bg-background px-3 text-label-lg text-muted-foreground">
                                        OR
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col items-center gap-3 rounded-xl bg-surface-container p-6">
                                <IconQrcode className="h-12 w-12 text-muted-foreground" />
                                <p className="text-center text-body-md text-muted-foreground">
                                    Scan a QR code to join a group instantly
                                </p>
                                <Button variant="outline" className="gap-2">
                                    <IconQrcode className="h-4 w-4" />
                                    Scan QR Code
                                </Button>
                            </div>
                        </>
                    )}
                </motion.div>
            </div>
        </MobileLayout>
    )
}
