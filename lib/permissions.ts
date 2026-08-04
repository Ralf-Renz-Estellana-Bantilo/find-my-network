export type UserTypeCode = 'normal' | 'admin' | 'super'

export const USER_TYPE = {
    NORMAL: 'normal' as const,
    ADMIN: 'admin' as const,
    SUPER: 'super' as const,
}

export function normalizeUserType(code: string | null | undefined): UserTypeCode {
    const lower = (code ?? '').toLowerCase()
    if (lower === 'admin' || lower === 'super') return lower
    return 'normal'
}

export function canCreateGroup(code: string | null | undefined): boolean {
    return normalizeUserType(code) !== 'normal'
}

export function canSendInvitations(code: string | null | undefined): boolean {
    return normalizeUserType(code) !== 'normal'
}

export function canRemoveGroupMember(code: string | null | undefined): boolean {
    return normalizeUserType(code) !== 'normal'
}

export function canAccessConfiguration(code: string | null | undefined): boolean {
    return normalizeUserType(code) === 'super'
}
