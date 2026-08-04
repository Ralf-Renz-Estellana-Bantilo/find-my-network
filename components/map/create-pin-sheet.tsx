'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { IconX, IconMapPin, IconLoader2 } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PIN_TAG_OPTIONS, cn, type PinTagValue } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import type { LocationPinWithUser } from '@/types'

export interface PendingPin {
    latitude: number
    longitude: number
    address?: string
    suggestedName?: string
}

interface CreatePinSheetProps {
    pending: PendingPin | null
    groupId?: string | null
    onClose: () => void
    // eslint-disable-next-line no-unused-vars
    onCreated: (pin: LocationPinWithUser) => void
}

export function CreatePinSheet({ pending, groupId, onClose, onCreated }: CreatePinSheetProps) {
    const { toast } = useToast()
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [tag, setTag] = useState<PinTagValue>('HOME')
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (pending) {
            setName(pending.suggestedName || '')
            setDescription('')
            setTag('HOME')
        }
    }, [pending])

    const handleSave = async () => {
        if (!pending) return
        if (!name.trim()) {
            toast({ title: 'Please give the pin a name', variant: 'destructive' })
            return
        }
        setIsSaving(true)
        try {
            const option = PIN_TAG_OPTIONS.find((o) => o.value === tag)
            const res = await fetch('/api/pins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim() || undefined,
                    category: tag,
                    color: option?.color,
                    latitude: pending.latitude,
                    longitude: pending.longitude,
                    address: pending.address,
                    groupId: groupId || undefined,
                }),
            })
            const json = await res.json()
            if (!res.ok || !json.success) {
                throw new Error(json.error || 'Failed to save pin')
            }
            toast({
                title: '📌 Pin dropped',
                description: `${name.trim()} saved as ${option?.label ?? 'Custom'}`,
            })
            onCreated(json.data)
            onClose()
        } catch (err) {
            toast({
                title: 'Could not save pin',
                description: err instanceof Error ? err.message : 'Try again',
                variant: 'destructive',
            })
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <AnimatePresence>
            {pending && (
                <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="glass absolute bottom-[49px] left-0 right-0 z-40 rounded-t-2xl border-t border-outline-variant/30 p-5"
                >
                    <div className="mx-auto mb-4 h-1 w-8 rounded-full bg-outline-variant" />

                    <div className="mb-4 flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <IconMapPin className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-title-lg font-semibold">Pin this location</h3>
                            <p className="truncate text-body-md text-muted-foreground">
                                {pending.address ||
                                    `${pending.latitude.toFixed(5)}, ${pending.longitude.toFixed(5)}`}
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

                    <div className="mb-3">
                        <label className="mb-1.5 block text-label-md font-medium text-muted-foreground">
                            Name
                        </label>
                        <Input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Grandma's house"
                            maxLength={100}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="mb-1.5 block text-label-md font-medium text-muted-foreground">
                            Note (optional)
                        </label>
                        <Input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. Meet by the fountain"
                            maxLength={500}
                        />
                    </div>

                    <div className="mb-4">
                        <label className="mb-1.5 block text-label-md font-medium text-muted-foreground">
                            Tag
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {PIN_TAG_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setTag(opt.value)}
                                    className={cn(
                                        'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-label-lg font-semibold transition-colors',
                                        tag === opt.value
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-outline-variant bg-background text-foreground hover:bg-hairline-cool'
                                    )}
                                >
                                    <span>{opt.emoji}</span>
                                    <span>{opt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={onClose}
                            disabled={isSaving}
                            type="button"
                        >
                            Cancel
                        </Button>
                        <Button
                            className="flex-1 gap-2"
                            onClick={handleSave}
                            disabled={isSaving}
                            type="button"
                        >
                            {isSaving ? (
                                <IconLoader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <IconMapPin className="h-4 w-4" />
                            )}
                            Save pin
                        </Button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
