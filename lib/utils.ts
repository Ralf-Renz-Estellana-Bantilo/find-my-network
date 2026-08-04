import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { formatDistanceToNow, format } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function formatRelativeTime(date: Date | string): string {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
}

export function formatTime(date: Date | string): string {
    return format(new Date(date), 'h:mm a')
}

export function formatDate(date: Date | string): string {
    return format(new Date(date), 'MMM d, yyyy')
}

export function formatDateTime(date: Date | string): string {
    return format(new Date(date), 'MMM d, h:mm a')
}

export function formatDistance(meters: number): string {
    if (meters < 1000) {
        return `${Math.round(meters)}m`
    }
    return `${(meters / 1000).toFixed(1)}km`
}

export function formatSpeed(mps: number): string {
    const kmh = mps * 3.6
    return `${Math.round(kmh)} km/h`
}

export function formatBattery(level: number): string {
    return `${Math.round(level * 100)}%`
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3 // Earth radius in meters
    const φ1 = (lat1 * Math.PI) / 180
    const φ2 = (lat2 * Math.PI) / 180
    const Δφ = ((lat2 - lat1) * Math.PI) / 180
    const Δλ = ((lon2 - lon1) * Math.PI) / 180

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

    return R * c
}

export function getInitials(name: string | null | undefined): string {
    if (!name) return '?'
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
}

export function generateInviteCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export function getBatteryColor(level: number): string {
    if (level > 0.5) return '#006e2c'
    if (level > 0.2) return '#f59e0b'
    return '#b51b15'
}

export function getStatusColor(isOnline: boolean): string {
    return isOnline ? '#006e2c' : '#727785'
}

export function truncate(str: string, length: number): string {
    if (str.length <= length) return str
    return str.slice(0, length) + '...'
}

// eslint-disable-next-line no-unused-vars
export function debounce<T extends (...args: unknown[]) => unknown>(
    fn: T,
    delay: number
    // eslint-disable-next-line no-unused-vars
): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout>
    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(() => fn(...args), delay)
    }
}

export const PIN_CATEGORY_CONFIG = {
    HOME: { label: 'Home', icon: 'home', color: '#0058bd' },
    OFFICE: { label: 'Office', icon: 'building-2', color: '#424753' },
    MEETING_POINT: { label: 'Meeting Point', icon: 'users', color: '#006e2c' },
    RESTAURANT: { label: 'Restaurant', icon: 'utensils', color: '#f59e0b' },
    HOTEL: { label: 'Hotel', icon: 'hotel', color: '#8b5cf6' },
    EMERGENCY: { label: 'Emergency', icon: 'alert-triangle', color: '#b51b15' },
    PARKING: { label: 'Parking', icon: 'car', color: '#6b7280' },
    CUSTOM: { label: 'Custom', icon: 'map-pin', color: '#0058bd' },
}

// UI-facing tag options for saving pins on the map. Each maps to a Prisma
// PinCategory value so we can persist without a schema migration.
export const PIN_TAG_OPTIONS = [
    { value: 'HOME', label: 'Go-to place', emoji: '📍', color: '#0058bd' },
    { value: 'CUSTOM', label: 'Favorite', emoji: '⭐', color: '#f59e0b' },
    { value: 'HOTEL', label: 'Travel', emoji: '✈️', color: '#8b5cf6' },
    { value: 'MEETING_POINT', label: 'Meet-up point', emoji: '🤝', color: '#006e2c' },
    { value: 'RESTAURANT', label: 'Food', emoji: '🍽️', color: '#f59e0b' },
    { value: 'OFFICE', label: 'Work', emoji: '💼', color: '#424753' },
] as const

export type PinTagValue = (typeof PIN_TAG_OPTIONS)[number]['value']

export function getPinTagOption(category: string) {
    return (
        PIN_TAG_OPTIONS.find((o) => o.value === category) ?? {
            value: 'CUSTOM',
            label: 'Custom',
            emoji: '📌',
            color: '#0058bd',
        }
    )
}
