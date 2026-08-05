import NextAuth from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import prisma from '@/lib/prisma'
import authConfig from '@/lib/auth.config'

export const { handlers, signIn, signOut, auth } = NextAuth({
    ...authConfig,
    adapter: PrismaAdapter(prisma),
    callbacks: {
        async jwt({ token, user, trigger }) {
            if (user) {
                token.id = user.id
                token.googleId = (user as { googleId?: string }).googleId
            }
            if (token.id && (!token.userType || trigger === 'update')) {
                const record = await prisma.user.findUnique({
                    where: { id: token.id as string },
                    select: { userTypeCode: true },
                })
                token.userType = record?.userTypeCode ?? 'normal'
            }
            return token
        },
        async session({ session, token }) {
            if (session.user && token) {
                session.user.id = token.id as string
                ;(session.user as { googleId?: string }).googleId = token.googleId as string
                session.user.userType = (token.userType as string | undefined) ?? 'normal'
            }
            return session
        },
    },
    events: {
        async createUser({ user }) {
            await prisma.user.update({
                where: { id: user.id! },
                data: { userTypeCode: 'normal' },
            })
            await prisma.userSettings.create({
                data: {
                    userId: user.id!,
                    theme: 'system',
                    locationSharing: true,
                    notificationsEnabled: true,
                },
            })
        },
    },
})
