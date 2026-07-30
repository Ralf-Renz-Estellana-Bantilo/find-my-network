import {
    User,
    Group,
    GroupMember,
    LocationHistory,
    LocationPin,
    Notification,
    MemberRole,
    PinCategory,
    GroupPrivacy,
    NotificationType,
} from '@prisma/client'

// Extended types with relations
export type UserWithSettings = User & {
    settings?: UserSettingsData | null
}

export type UserSettingsData = {
    id: string
    userId: string
    theme: string
    locationSharing: boolean
    notificationsEnabled: boolean
    arrivalNotifications: boolean
    departureNotifications: boolean
    batteryOptimization: boolean
    updateIntervalSeconds: number
}

export type GroupWithDetails = Group & {
    owner: Pick<User, 'id' | 'name' | 'email' | 'image'>
    members: GroupMemberWithUser[]
    _count?: { members: number; pins: number }
}

export type GroupMemberWithUser = GroupMember & {
    user: Pick<User, 'id' | 'name' | 'email' | 'image'>
}

export type LocationPinWithUser = LocationPin & {
    user: Pick<User, 'id' | 'name' | 'image'>
}

export type NotificationWithData = Notification & {
    data?: Record<string, unknown> | null
}

// Real-time location data
export interface LiveLocation {
    userId: string
    userName: string
    userImage: string | null
    latitude: number
    longitude: number
    accuracy?: number
    altitude?: number
    speed?: number
    heading?: number
    battery?: number
    address?: string
    lastUpdated: Date
    isOnline: boolean
}

// Socket events
export interface ServerToClientEvents {
    'location:update': (data: LiveLocation) => void
    'member:joined': (data: { groupId: string; user: Partial<User> }) => void
    'member:left': (data: { groupId: string; userId: string }) => void
    'member:online': (data: { userId: string; groupId: string }) => void
    'member:offline': (data: { userId: string; groupId: string }) => void
    'pin:added': (data: LocationPin) => void
    'pin:removed': (data: { pinId: string; groupId: string }) => void
    'notification:new': (data: NotificationWithData) => void
    'sos:alert': (data: { userId: string; location: LiveLocation }) => void
}

export interface ClientToServerEvents {
    'location:send': (data: {
        latitude: number
        longitude: number
        accuracy?: number
        altitude?: number
        speed?: number
        heading?: number
        battery?: number
        groupIds: string[]
    }) => void
    'group:join': (groupId: string) => void
    'group:leave': (groupId: string) => void
    'sos:send': (data: { latitude: number; longitude: number }) => void
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean
    data?: T
    error?: string
    message?: string
}

export interface PaginatedResponse<T> {
    data: T[]
    total: number
    page: number
    limit: number
    hasMore: boolean
}

// Form types
export interface CreateGroupForm {
    name: string
    description?: string
    privacy: GroupPrivacy
}

export interface CreatePinForm {
    name: string
    description?: string
    category: PinCategory
    color: string
    icon: string
    latitude: number
    longitude: number
    groupId?: string
}

export interface UpdateLocationForm {
    latitude: number
    longitude: number
    accuracy?: number
    altitude?: number
    speed?: number
    heading?: number
    battery?: number
    groupIds: string[]
}

// Map types
export interface MapCenter {
    lat: number
    lng: number
}

export interface MapBounds {
    north: number
    south: number
    east: number
    west: number
}

// Activity types
export interface ActivityItem {
    id: string
    type: 'joined' | 'left' | 'pinned' | 'arrived' | 'departed' | 'sos'
    userId: string
    userName: string
    userImage: string | null
    groupId?: string
    groupName?: string
    locationName?: string
    createdAt: Date
}

// Re-export Prisma enums
export { MemberRole, PinCategory, GroupPrivacy, NotificationType }
