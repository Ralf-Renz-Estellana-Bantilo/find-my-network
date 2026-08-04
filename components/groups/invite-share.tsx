'use client'

import { useState } from 'react'
import QRCode from 'react-qr-code'
import { IconCopy, IconShare2, IconRefresh, IconCheck } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { motion, AnimatePresence } from 'framer-motion'

interface InviteShareProps {
    inviteCode: string
    groupId: string
    onRegenerate?: () => void
}

export function InviteShare({ inviteCode, groupId, onRegenerate }: InviteShareProps) {
    const { toast } = useToast()
    const [copied, setCopied] = useState(false)
    const [codeCopied, setCodeCopied] = useState(false)
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://tracker.app'}/invite/${inviteCode}`

    const handleCopy = async () => {
        await navigator.clipboard.writeText(inviteUrl)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
        toast({ title: 'Link copied!' })
    }

    const handleCopyCode = async () => {
        await navigator.clipboard.writeText(inviteCode)
        setCodeCopied(true)
        setTimeout(() => setCodeCopied(false), 2000)
        toast({ title: 'Code copied!' })
    }

    const handleShare = async () => {
        if (navigator.share) {
            await navigator.share({ title: 'Join my tracking group', url: inviteUrl })
        } else {
            handleCopy()
        }
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-col items-center gap-4 rounded-xl bg-surface-container-low p-5">
                <div className="rounded-xl bg-white p-3 shadow-level-1 ring-1 ring-black/5">
                    <QRCode value={inviteUrl} size={160} />
                </div>

                <div className="flex w-full items-center gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-lg border border-outline-variant bg-background px-3 py-2">
                        <span className="text-label-md text-muted-foreground">Code</span>
                        <span className="flex-1 truncate text-title-md font-semibold tracking-wider">
                            {inviteCode}
                        </span>
                    </div>
                    <Button
                        onClick={handleCopyCode}
                        size="sm"
                        variant="outline"
                        className="h-10 shrink-0 gap-1.5 rounded-lg px-3"
                        aria-label="Copy invite code"
                    >
                        <AnimatePresence mode="wait">
                            {codeCopied ? (
                                <motion.span
                                    key="check"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0 }}
                                    className="flex items-center gap-1.5"
                                >
                                    <IconCheck className="h-4 w-4" /> Copied
                                </motion.span>
                            ) : (
                                <motion.span key="copy" className="flex items-center gap-1.5">
                                    <IconCopy className="h-4 w-4" /> Copy Code
                                </motion.span>
                            )}
                        </AnimatePresence>
                    </Button>
                </div>

                <div className="flex w-full items-center gap-2">
                    <div className="flex-1 truncate rounded-lg border border-outline-variant bg-background px-3 py-2.5 text-body-md text-muted-foreground">
                        {inviteUrl}
                    </div>
                    <Button
                        onClick={handleCopy}
                        size="sm"
                        className="h-10 shrink-0 gap-1.5 rounded-sm bg-primary/10 px-3 text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                        <AnimatePresence mode="wait">
                            {copied ? (
                                <motion.span
                                    key="check"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0 }}
                                    className="flex items-center gap-1.5"
                                >
                                    <IconCheck className="h-4 w-4" /> Copied
                                </motion.span>
                            ) : (
                                <motion.span key="copy" className="flex items-center gap-1.5">
                                    <IconCopy className="h-4 w-4" /> Copy Link
                                </motion.span>
                            )}
                        </AnimatePresence>
                    </Button>
                </div>

                <div className="flex w-full gap-2">
                    <Button onClick={handleShare} variant="outline" className="flex-1 gap-2">
                        <IconShare2 className="h-4 w-4" /> Share Invite
                    </Button>
                    {onRegenerate && (
                        <Button
                            onClick={onRegenerate}
                            variant="outline"
                            size="icon"
                            className="shrink-0"
                        >
                            <IconRefresh className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 p-3.5">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20">
                    <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#0058bd"
                        strokeWidth="2.5"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4M12 8h.01" />
                    </svg>
                </div>
                <p className="text-body-md text-primary/80">
                    This link will expire in 24 hours. You can refresh the code in Group Settings
                    anytime.
                </p>
            </div>
        </div>
    )
}
