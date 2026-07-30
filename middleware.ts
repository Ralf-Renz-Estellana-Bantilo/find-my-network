import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export default auth((req) => {
    const { pathname } = req.nextUrl
    const isAuthenticated = !!req.auth

    // Public routes
    const publicRoutes = ['/login', '/invite', '/api/auth']
    const isPublic = publicRoutes.some((route) => pathname.startsWith(route))

    if (!isAuthenticated && !isPublic) {
        const loginUrl = new URL('/login', req.url)
        loginUrl.searchParams.set('callbackUrl', pathname)
        return NextResponse.redirect(loginUrl)
    }

    if (isAuthenticated && pathname === '/login') {
        return NextResponse.redirect(new URL('/', req.url))
    }

    return NextResponse.next()
})

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|sw.js|manifest.json).*)'],
}
