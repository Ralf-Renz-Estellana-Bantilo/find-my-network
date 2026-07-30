import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn, getInitials } from '@/lib/utils'

interface UserAvatarProps {
    name?: string | null
    image?: string | null
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
    showPulse?: boolean
    isOnline?: boolean
    className?: string
}

const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
}

export function UserAvatar({
    name,
    image,
    size = 'md',
    showPulse = false,
    isOnline,
    className,
}: UserAvatarProps) {
    return (
        <div className="relative inline-flex">
            {showPulse && (
                <div className="absolute inset-0 animate-pulse-ring rounded-full bg-secondary/40" />
            )}
            <Avatar
                className={cn(sizeClasses[size], 'ring-2 ring-white dark:ring-gray-800', className)}
            >
                <AvatarImage src={image || ''} alt={name || ''} />
                <AvatarFallback className="bg-primary font-semibold text-white">
                    {getInitials(name)}
                </AvatarFallback>
            </Avatar>
            {isOnline !== undefined && (
                <span
                    className={cn(
                        'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-gray-800',
                        isOnline ? 'bg-secondary' : 'bg-outline'
                    )}
                />
            )}
        </div>
    )
}
