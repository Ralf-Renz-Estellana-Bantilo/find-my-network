'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useCreateGroup } from '@/hooks/use-groups'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'
import { IconLoader2, IconUsers, IconLock } from '@tabler/icons-react'

const schema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(50),
    description: z.string().max(200).optional(),
    privacy: z.enum(['PRIVATE', 'INVITE_ONLY']),
})

type FormData = z.infer<typeof schema>

interface CreateGroupFormProps {
    onSuccess?: () => void
}

export function CreateGroupForm({ onSuccess }: CreateGroupFormProps) {
    const router = useRouter()
    const { toast } = useToast()
    const createGroup = useCreateGroup()

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { privacy: 'INVITE_ONLY' },
    })

    const onSubmit = async (data: FormData) => {
        try {
            const group = await createGroup.mutateAsync(data)
            toast({
                title: '✅ Group created!',
                description: `${data.name} is ready to use.`,
                variant: 'default',
            })
            onSuccess?.()
            router.push(`/groups/${group.id}`)
        } catch {
            toast({ title: 'Failed to create group', variant: 'destructive' })
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
                <Label htmlFor="name">Group Name</Label>
                <Input
                    id="name"
                    placeholder="e.g. Family Circle"
                    {...register('name')}
                    className={errors.name ? 'border-destructive' : ''}
                />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">
                    Description <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                    id="description"
                    placeholder="What is this group for?"
                    {...register('description')}
                />
            </div>

            <div className="space-y-1.5">
                <Label>Privacy</Label>
                <Select
                    onValueChange={(v) => setValue('privacy', v as 'PRIVATE' | 'INVITE_ONLY')}
                    defaultValue="INVITE_ONLY"
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="INVITE_ONLY">
                            <div className="flex items-center gap-2">
                                <IconUsers className="h-4 w-4 text-primary" />
                                <span>Invite Only</span>
                            </div>
                        </SelectItem>
                        <SelectItem value="PRIVATE">
                            <div className="flex items-center gap-2">
                                <IconLock className="h-4 w-4 text-muted-foreground" />
                                <span>Private</span>
                            </div>
                        </SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isSubmitting || createGroup.isPending}
            >
                {isSubmitting || createGroup.isPending ? (
                    <>
                        <IconLoader2 className="h-4 w-4 animate-spin" /> Creating...
                    </>
                ) : (
                    'Create Group'
                )}
            </Button>
        </form>
    )
}
