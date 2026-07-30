import {
    PrismaClient,
    GroupPrivacy,
    MemberRole,
    PinCategory,
    NotificationType,
} from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding database...')

    // Create demo users
    const alex = await prisma.user.upsert({
        where: { email: 'alex@demo.com' },
        update: {},
        create: {
            name: 'Alex Johnson',
            email: 'alex@demo.com',
            image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
            settings: {
                create: {
                    theme: 'system',
                    locationSharing: true,
                    notificationsEnabled: true,
                },
            },
        },
    })

    const sarah = await prisma.user.upsert({
        where: { email: 'sarah@demo.com' },
        update: {},
        create: {
            name: 'Sarah Martinez',
            email: 'sarah@demo.com',
            image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
            settings: {
                create: { theme: 'light', locationSharing: true, notificationsEnabled: true },
            },
        },
    })

    const marcus = await prisma.user.upsert({
        where: { email: 'marcus@demo.com' },
        update: {},
        create: {
            name: 'Marcus Chen',
            email: 'marcus@demo.com',
            image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=marcus',
            settings: {
                create: { theme: 'dark', locationSharing: true, notificationsEnabled: false },
            },
        },
    })

    const lily = await prisma.user.upsert({
        where: { email: 'lily@demo.com' },
        update: {},
        create: {
            name: 'Lily Wang',
            email: 'lily@demo.com',
            image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=lily',
            settings: {
                create: { theme: 'system', locationSharing: true, notificationsEnabled: true },
            },
        },
    })

    // Create Family Circle group
    const familyGroup = await prisma.group.create({
        data: {
            name: 'Family Circle',
            description: 'Keep track of the whole family',
            privacy: GroupPrivacy.INVITE_ONLY,
            color: '#0058bd',
            icon: 'home',
            ownerId: alex.id,
            members: {
                create: [
                    { userId: alex.id, role: MemberRole.OWNER },
                    { userId: sarah.id, role: MemberRole.MEMBER },
                    { userId: marcus.id, role: MemberRole.MEMBER },
                    { userId: lily.id, role: MemberRole.MEMBER },
                ],
            },
        },
    })

    // Create Hiking Buddies group
    const hikingGroup = await prisma.group.create({
        data: {
            name: 'Hiking Buddies',
            description: 'Weekend hiking adventures',
            privacy: GroupPrivacy.INVITE_ONLY,
            color: '#006e2c',
            icon: 'mountain',
            ownerId: sarah.id,
            members: {
                create: [
                    { userId: sarah.id, role: MemberRole.OWNER },
                    { userId: alex.id, role: MemberRole.MEMBER },
                    { userId: marcus.id, role: MemberRole.MEMBER },
                ],
            },
        },
    })

    // Add location pins
    await prisma.locationPin.createMany({
        data: [
            {
                userId: alex.id,
                groupId: familyGroup.id,
                name: 'Home',
                category: PinCategory.HOME,
                color: '#0058bd',
                icon: 'home',
                latitude: 40.7128,
                longitude: -74.006,
                address: '123 Main St, New York, NY',
            },
            {
                userId: alex.id,
                groupId: familyGroup.id,
                name: 'Office',
                category: PinCategory.OFFICE,
                color: '#424753',
                icon: 'building-2',
                latitude: 40.7589,
                longitude: -73.9851,
                address: '456 Broadway, New York, NY',
            },
        ],
    })

    // Add location history
    await prisma.locationHistory.createMany({
        data: [
            { userId: alex.id, latitude: 40.7128, longitude: -74.006, accuracy: 10, speed: 0 },
            { userId: sarah.id, latitude: 40.7589, longitude: -73.9851, accuracy: 15, speed: 1.2 },
            {
                userId: marcus.id,
                latitude: 40.748817,
                longitude: -73.985428,
                accuracy: 20,
                speed: 0,
            },
            { userId: lily.id, latitude: 40.7282, longitude: -73.7949, accuracy: 12, speed: 0 },
        ],
    })

    // Add notifications
    await prisma.notification.createMany({
        data: [
            {
                userId: alex.id,
                type: NotificationType.MEMBER_JOINED,
                title: 'John joined Family Circle',
                body: 'John has joined your Family Circle group',
                read: false,
            },
            {
                userId: alex.id,
                type: NotificationType.LOCATION_ARRIVED,
                title: 'Sarah arrived at Home',
                body: 'Sarah has arrived at the Home location',
                read: false,
            },
        ],
    })

    // Create invitations
    await prisma.invitation.create({
        data: {
            groupId: familyGroup.id,
            senderId: alex.id,
            code: 'FAMILY01',
            maxUses: 10,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
    })

    console.log('Database seeded successfully!')
    console.log(`  Created 4 users`)
    console.log(`  Created Family Circle group (ID: ${familyGroup.id})`)
    console.log(`  Created Hiking Buddies group (ID: ${hikingGroup.id})`)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
