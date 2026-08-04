import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { PrismaAdapter } from '@auth/prisma-adapter'
import prisma from '@/lib/prisma'

export const { handlers, signIn, signOut, auth } = NextAuth({
    adapter: PrismaAdapter(prisma),
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            profile(profile) {
                return {
                    id: profile.sub,
                    name: profile.name,
                    email: profile.email,
                    image: profile.picture,
                    googleId: profile.sub,
                }
            },
        }),
    ],
    session: { strategy: 'jwt' },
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
    pages: {
        signIn: '/login',
        error: '/login',
    },
    events: {
        async createUser({ user }) {
            // Default new users to the normal user type and create their settings row.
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
