import { DefaultSession, DefaultUser } from 'next-auth'
import { JWT as DefaultJWT } from 'next-auth/jwt'

declare module 'next-auth' {
    interface Session {
        user: {
            id: string
            googleId?: string
            userType?: string | null
        } & DefaultSession['user']
    }

    interface User extends DefaultUser {
        googleId?: string
        userType?: string | null
    }
}

declare module 'next-auth/jwt' {
    interface JWT extends DefaultJWT {
        id?: string
        googleId?: string
        userType?: string | null
    }
}
